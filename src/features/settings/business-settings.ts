'use server';

import 'server-only';

import { getOrganizationMemberships } from '@/features/auth/server/organization-memberships';
import { assertCurrentRequestSessionSecurity } from '@/features/security/server';
import { DEFAULT_PPP_PRICES } from '@/features/settings/ppp-defaults';
import { canActivatePaymentMethod, PAYMENT_METHOD_IDS } from '@/features/settings/payment-methods';
import type { RecoverySettings } from '@/features/settings/recovery-settings.types';
import { db } from '@/lib/db';
import {
  authRateLimits,
  businessArchiveOtpChallenges,
  businessBrands,
  businessCheckoutSettings,
  businessCommunicationSettings,
  businessPaymentMethods,
  businessPppPrices,
  businessRecoverySettings,
  businesses
} from '@/lib/db/schema';
import {
  ensureBusinessRecord,
  upsertBusinessMembershipRecord,
  upsertBusinessRecord
} from '@/lib/db/sync';
import { and, desc, eq, gt, isNull, sql } from 'drizzle-orm';
import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { auth, clerkClient } from '@clerk/nextjs/server';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';

const DEFAULT_CHARM_PRICING_STEPS = {
  '1-9': 1,
  '10-99': 10,
  '100-999': 100,
  '1000-9999': 1000,
  '10000-99999': 10000,
  '100000-999999': 10000,
  '1000000-9999999': 10000,
  '10000000+': 10000
};

const toggleKeySchema = z.enum([
  'adaptiveCurrencyEnabled',
  'adaptiveCurrencyFeesInclusive',
  'charmPricingEnabled',
  'threeDSecureEnabled',
  'visaRapidDisputeResolutionEnabled',
  'googleAnalyticsEnabled',
  'googleTagManagerEnabled',
  'metaPixelEnabled'
]);
const subscriptionToggleKeySchema = z.enum([
  'allowMultipleSubscriptions',
  'preventTrialMisuse',
  'allowSubscriptionUpdates',
  'collectPlanChangeByPaymentLink',
  'allowImmediateCancellation',
  'allowCancellationAtNextBillingDate',
  'allowSubscriptionPause',
  'billUsageAtPause',
  'subscriptionGracePeriod'
]);

const pppCountryCodes = new Set(Object.keys(DEFAULT_PPP_PRICES));
const timezoneValues = new Set(Intl.supportedValuesOf('timeZone'));
const MAX_BRAND_LOGO_BYTES = 5 * 1024 * 1024;
const BUSINESS_ARCHIVE_OTP_TTL_MS = 10 * 60 * 1000;
const BUSINESS_ARCHIVE_OTP_MAX_ATTEMPTS = 5;

export interface BusinessCheckoutSettingsState {
  businessId: string | null;
  businessPublicId: string | null;
  primaryBrand: {
    supportEmail: string | null;
    description: string | null;
    logoDataUrl: string | null;
  };
  adaptiveCurrencyEnabled: boolean;
  adaptiveCurrencyFeesInclusive: boolean;
  charmPricingEnabled: boolean;
  charmPricingMode: 'nearest' | 'floor' | 'ceiling' | 'whole';
  charmPricingSteps: Record<string, number>;
  threeDSecureEnabled: boolean;
  visaRapidDisputeResolutionEnabled: boolean;
  visaRapidDisputeThresholdCents: number;
  googleAnalyticsEnabled: boolean;
  googleAnalyticsMeasurementId: string | null;
  googleTagManagerEnabled: boolean;
  googleTagManagerContainerId: string | null;
  metaPixelEnabled: boolean;
  metaPixelId: string | null;
  customerPortalReturnUrl: string | null;
  allowMultipleSubscriptions: boolean;
  preventTrialMisuse: boolean;
  allowSubscriptionUpdates: boolean;
  collectPlanChangeByPaymentLink: boolean;
  allowImmediateCancellation: boolean;
  allowCancellationAtNextBillingDate: boolean;
  allowSubscriptionPause: boolean;
  billUsageAtPause: boolean;
  subscriptionGracePeriod: boolean;
  paymentMethods: Record<string, boolean>;
  communicationRecipients: Array<{ email: string; events: Record<string, boolean> }>;
  recoverySettings: RecoverySettings | null;
  timezone: string;
  pppPrices: Record<string, number>;
  secondaryBrands: Array<{
    id: string;
    clerkOrgId: string | null;
    name: string;
    supportEmail: string | null;
    description: string | null;
    logoDataUrl: string | null;
  }>;
}

const defaultSettings: Omit<
  BusinessCheckoutSettingsState,
  | 'pppPrices'
  | 'secondaryBrands'
  | 'paymentMethods'
  | 'communicationRecipients'
  | 'recoverySettings'
> = {
  businessId: null,
  businessPublicId: null,
  primaryBrand: { supportEmail: null, description: null, logoDataUrl: null },
  adaptiveCurrencyEnabled: false,
  adaptiveCurrencyFeesInclusive: false,
  charmPricingEnabled: false,
  charmPricingMode: 'nearest',
  charmPricingSteps: DEFAULT_CHARM_PRICING_STEPS,
  threeDSecureEnabled: false,
  visaRapidDisputeResolutionEnabled: false,
  visaRapidDisputeThresholdCents: 10000,
  googleAnalyticsEnabled: false,
  googleAnalyticsMeasurementId: null,
  googleTagManagerEnabled: false,
  googleTagManagerContainerId: null,
  metaPixelEnabled: false,
  metaPixelId: null,
  customerPortalReturnUrl: null,
  allowMultipleSubscriptions: true,
  preventTrialMisuse: false,
  allowSubscriptionUpdates: false,
  collectPlanChangeByPaymentLink: false,
  allowImmediateCancellation: true,
  allowCancellationAtNextBillingDate: true,
  allowSubscriptionPause: false,
  billUsageAtPause: true,
  subscriptionGracePeriod: false,
  timezone: 'Europe/Istanbul'
};

function normalizeSettings(
  business: typeof businesses.$inferSelect,
  settings: typeof businessCheckoutSettings.$inferSelect | undefined,
  pppPrices: Array<typeof businessPppPrices.$inferSelect>,
  paymentMethods: Array<typeof businessPaymentMethods.$inferSelect>,
  communication: typeof businessCommunicationSettings.$inferSelect | undefined,
  recovery: typeof businessRecoverySettings.$inferSelect | undefined,
  secondaryBrands: Array<typeof businessBrands.$inferSelect>
): BusinessCheckoutSettingsState {
  if (!settings) {
    return {
      ...defaultSettings,
      businessId: business.id,
      businessPublicId: business.publicId,
      primaryBrand: {
        supportEmail: business.primaryBrandSupportEmail,
        description: business.primaryBrandDescription,
        logoDataUrl: business.primaryBrandLogoDataUrl
      },
      pppPrices: { ...DEFAULT_PPP_PRICES },
      paymentMethods: {},
      communicationRecipients: communication?.recipients ?? [],
      recoverySettings: parseRecoverySettings(recovery?.settings),
      secondaryBrands: secondaryBrands.map((brand) => ({
        id: brand.id,
        clerkOrgId: brand.clerkOrgId,
        name: brand.name,
        supportEmail: brand.supportEmail,
        description: brand.description,
        logoDataUrl: brand.logoDataUrl
      }))
    };
  }

  return {
    businessId: business.id,
    businessPublicId: business.publicId,
    primaryBrand: {
      supportEmail: business.primaryBrandSupportEmail,
      description: business.primaryBrandDescription,
      logoDataUrl: business.primaryBrandLogoDataUrl
    },
    adaptiveCurrencyEnabled: settings.adaptiveCurrencyEnabled,
    adaptiveCurrencyFeesInclusive: settings.adaptiveCurrencyFeesInclusive,
    charmPricingEnabled: settings.charmPricingEnabled,
    charmPricingMode: isCharmPricingMode(settings.charmPricingMode)
      ? settings.charmPricingMode
      : 'nearest',
    charmPricingSteps: { ...DEFAULT_CHARM_PRICING_STEPS, ...settings.charmPricingSteps },
    threeDSecureEnabled: settings.threeDSecureEnabled,
    visaRapidDisputeResolutionEnabled: settings.visaRapidDisputeResolutionEnabled,
    visaRapidDisputeThresholdCents: settings.visaRapidDisputeThresholdCents,
    googleAnalyticsEnabled: settings.googleAnalyticsEnabled,
    googleAnalyticsMeasurementId: settings.googleAnalyticsMeasurementId,
    googleTagManagerEnabled: settings.googleTagManagerEnabled,
    googleTagManagerContainerId: settings.googleTagManagerContainerId,
    metaPixelEnabled: settings.metaPixelEnabled,
    metaPixelId: settings.metaPixelId,
    customerPortalReturnUrl: settings.customerPortalReturnUrl,
    allowMultipleSubscriptions: settings.allowMultipleSubscriptions,
    preventTrialMisuse: settings.preventTrialMisuse,
    allowSubscriptionUpdates: settings.allowSubscriptionUpdates,
    collectPlanChangeByPaymentLink: settings.collectPlanChangeByPaymentLink,
    allowImmediateCancellation: settings.allowImmediateCancellation,
    allowCancellationAtNextBillingDate: settings.allowCancellationAtNextBillingDate,
    allowSubscriptionPause: settings.allowSubscriptionPause,
    billUsageAtPause: settings.billUsageAtPause,
    subscriptionGracePeriod: settings.subscriptionGracePeriod,
    paymentMethods: Object.fromEntries(
      paymentMethods
        .filter((method) => PAYMENT_METHOD_IDS.has(method.methodId))
        .map((method) => [method.methodId, method.enabled])
    ),
    communicationRecipients: communication?.recipients ?? [],
    recoverySettings: parseRecoverySettings(recovery?.settings),
    timezone: settings.timezone,
    pppPrices: {
      ...DEFAULT_PPP_PRICES,
      ...Object.fromEntries(
        pppPrices
          .filter((price) => pppCountryCodes.has(price.countryCode))
          .map((price) => [price.countryCode, price.percentage])
      )
    },
    secondaryBrands: secondaryBrands.map((brand) => ({
      id: brand.id,
      clerkOrgId: brand.clerkOrgId,
      name: brand.name,
      supportEmail: brand.supportEmail,
      description: brand.description,
      logoDataUrl: brand.logoDataUrl
    }))
  };
}

function isCharmPricingMode(
  value: string
): value is BusinessCheckoutSettingsState['charmPricingMode'] {
  return ['nearest', 'floor', 'ceiling', 'whole'].includes(value);
}

async function getAuthorizedBusiness() {
  const { userId, sessionId, orgId, orgRole } = await auth();
  if (!userId || !sessionId || !orgId || orgRole !== 'org:admin') return null;

  const secure = await assertCurrentRequestSessionSecurity({
    clerkUserId: userId,
    sessionId,
    headers: await headers()
  });
  if (!secure) return null;

  const brand = await db.query.businessBrands.findFirst({
    columns: { businessId: true },
    where: and(eq(businessBrands.clerkOrgId, orgId), isNull(businessBrands.archivedAt))
  });
  const business = brand
    ? await db.query.businesses.findFirst({ where: eq(businesses.id, brand.businessId) })
    : await ensureBusinessRecord(orgId);
  if (!business) return null;
  return business.archivedAt ? null : business;
}

async function ensureCheckoutSettings(businessId: string) {
  await db
    .insert(businessCheckoutSettings)
    .values({ businessId, updatedAt: new Date() })
    .onConflictDoNothing();
}

function refreshSettings() {
  revalidatePath('/settings');
}

export async function getBusinessCheckoutSettings(
  orgId: string | null
): Promise<BusinessCheckoutSettingsState> {
  if (!orgId)
    return {
      ...defaultSettings,
      pppPrices: { ...DEFAULT_PPP_PRICES },
      paymentMethods: {},
      communicationRecipients: [],
      recoverySettings: null,
      secondaryBrands: []
    };

  const brand = await db.query.businessBrands.findFirst({
    columns: { businessId: true },
    where: and(eq(businessBrands.clerkOrgId, orgId), isNull(businessBrands.archivedAt))
  });
  const business = await db.query.businesses.findFirst({
    where: brand ? eq(businesses.id, brand.businessId) : eq(businesses.clerkId, orgId)
  });
  if (!business || business.archivedAt) {
    return {
      ...defaultSettings,
      pppPrices: { ...DEFAULT_PPP_PRICES },
      paymentMethods: {},
      communicationRecipients: [],
      recoverySettings: null,
      secondaryBrands: []
    };
  }

  const [settings, pppPrices, paymentMethods, communication, recovery, secondaryBrands] =
    await Promise.all([
      db.query.businessCheckoutSettings.findFirst({
        where: eq(businessCheckoutSettings.businessId, business.id)
      }),
      db.query.businessPppPrices.findMany({
        where: eq(businessPppPrices.businessId, business.id)
      }),
      db.query.businessPaymentMethods.findMany({
        where: eq(businessPaymentMethods.businessId, business.id)
      }),
      db.query.businessCommunicationSettings.findFirst({
        where: eq(businessCommunicationSettings.businessId, business.id)
      }),
      db.query.businessRecoverySettings.findFirst({
        where: eq(businessRecoverySettings.businessId, business.id)
      }),
      db.query.businessBrands.findMany({
        where: and(eq(businessBrands.businessId, business.id), isNull(businessBrands.archivedAt)),
        orderBy: (brands, { asc }) => [asc(brands.createdAt)]
      })
    ]);

  return normalizeSettings(
    business,
    settings,
    pppPrices,
    paymentMethods,
    communication,
    recovery,
    secondaryBrands
  );
}

export async function saveBusinessCommunicationRecipients(input: {
  recipients: Array<{ email: string; events: Record<string, boolean> }>;
}) {
  const parsed = z
    .object({
      recipients: z
        .array(z.object({ email: z.email(), events: z.record(z.string(), z.boolean()) }))
        .max(20)
    })
    .safeParse(input);
  if (!parsed.success) return { ok: false as const };
  const business = await getAuthorizedBusiness();
  if (!business) return { ok: false as const };
  await db
    .insert(businessCommunicationSettings)
    .values({ businessId: business.id, recipients: parsed.data.recipients, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: businessCommunicationSettings.businessId,
      set: { recipients: parsed.data.recipients, updatedAt: new Date() }
    });
  refreshSettings();
  return { ok: true as const };
}

const recoverySettingsSchema = z.object({
  abandonedCartEnabled: z.boolean(),
  dunningEnabled: z.boolean(),
  paymentRetriesEnabled: z.boolean(),
  discountEnabled: z.boolean(),
  discountPercentage: z.number().int().min(1).max(100),
  discountValidDays: z.number().int().min(1).max(365),
  recoveryWindowDays: z.number().int().min(1).max(365),
  emails: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(80),
        group: z.enum([
          'paymentFailed',
          'checkoutIncomplete',
          'subscriptionOnHold',
          'subscriptionCancelled'
        ]),
        delayHours: z
          .number()
          .int()
          .min(0)
          .max(24 * 365),
        enabled: z.boolean(),
        replyTo: z
          .string()
          .trim()
          .max(255)
          .refine((value) => !value || z.email().safeParse(value).success),
        subject: z.string().trim().min(1).max(255),
        body: z.string().trim().min(1).max(20_000)
      })
    )
    .min(1)
    .max(20)
});

function parseRecoverySettings(value: unknown): RecoverySettings | null {
  const parsed = recoverySettingsSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

export async function saveBusinessRecoverySettings(input: RecoverySettings) {
  const parsed = recoverySettingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, code: 'INVALID_INPUT' as const };

  const business = await getAuthorizedBusiness();
  if (!business) return { ok: false as const, code: 'UNAUTHORIZED' as const };

  try {
    await db
      .insert(businessRecoverySettings)
      .values({ businessId: business.id, settings: parsed.data, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: businessRecoverySettings.businessId,
        set: { settings: parsed.data, updatedAt: new Date() }
      });
    refreshSettings();
    return { ok: true as const };
  } catch {
    return { ok: false as const, code: 'UNKNOWN' as const };
  }
}

export async function updateBusinessCheckoutToggle(input: { key: string; enabled: boolean }) {
  const parsed = z.object({ key: toggleKeySchema, enabled: z.boolean() }).safeParse(input);
  if (!parsed.success) return { ok: false as const, code: 'INVALID_INPUT' as const };

  const business = await getAuthorizedBusiness();
  if (!business) return { ok: false as const, code: 'UNAUTHORIZED' as const };

  await ensureCheckoutSettings(business.id);
  await db
    .update(businessCheckoutSettings)
    .set({ [parsed.data.key]: parsed.data.enabled, updatedAt: new Date() })
    .where(eq(businessCheckoutSettings.businessId, business.id));
  refreshSettings();

  return { ok: true as const };
}

export async function updateBusinessSubscriptionToggle(input: { key: string; enabled: boolean }) {
  const parsed = z
    .object({ key: subscriptionToggleKeySchema, enabled: z.boolean() })
    .safeParse(input);
  if (!parsed.success) return { ok: false as const, code: 'INVALID_INPUT' as const };

  const business = await getAuthorizedBusiness();
  if (!business) return { ok: false as const, code: 'UNAUTHORIZED' as const };

  await ensureCheckoutSettings(business.id);
  await db
    .update(businessCheckoutSettings)
    .set({ [parsed.data.key]: parsed.data.enabled, updatedAt: new Date() })
    .where(eq(businessCheckoutSettings.businessId, business.id));
  refreshSettings();

  return { ok: true as const };
}

export async function updateBusinessPaymentMethod(input: { methodId: string; enabled: boolean }) {
  const parsed = z
    .object({ methodId: z.string().trim().min(1).max(64), enabled: z.boolean() })
    .safeParse(input);
  if (!parsed.success || !PAYMENT_METHOD_IDS.has(parsed.data.methodId)) {
    return { ok: false as const, code: 'INVALID_INPUT' as const };
  }
  if (parsed.data.enabled && !canActivatePaymentMethod(parsed.data.methodId)) {
    return { ok: false as const, code: 'UNSUPPORTED_METHOD' as const };
  }

  const business = await getAuthorizedBusiness();
  if (!business) return { ok: false as const, code: 'UNAUTHORIZED' as const };

  await db
    .insert(businessPaymentMethods)
    .values({ businessId: business.id, ...parsed.data, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: [businessPaymentMethods.businessId, businessPaymentMethods.methodId],
      set: { enabled: parsed.data.enabled, updatedAt: new Date() }
    });
  refreshSettings();

  return { ok: true as const };
}

export async function updateBusinessIntegration(input: { key: string; value: string }) {
  const parsed = z
    .object({
      key: z.enum([
        'googleAnalyticsMeasurementId',
        'googleTagManagerContainerId',
        'metaPixelId',
        'customerPortalReturnUrl'
      ]),
      value: z.string().trim().max(500)
    })
    .safeParse(input);
  if (!parsed.success) return { ok: false as const, code: 'INVALID_INPUT' as const };

  const value = parsed.data.value || null;
  const isValid =
    !value ||
    (parsed.data.key === 'googleAnalyticsMeasurementId' && /^G-[A-Z0-9]{4,20}$/.test(value)) ||
    (parsed.data.key === 'googleTagManagerContainerId' && /^GTM-[A-Z0-9]{4,20}$/.test(value)) ||
    (parsed.data.key === 'metaPixelId' && /^\d{5,20}$/.test(value)) ||
    (parsed.data.key === 'customerPortalReturnUrl' && isAllowedReturnUrl(value));
  if (!isValid) return { ok: false as const, code: 'INVALID_VALUE' as const };

  const business = await getAuthorizedBusiness();
  if (!business) return { ok: false as const, code: 'UNAUTHORIZED' as const };

  await ensureCheckoutSettings(business.id);
  await db
    .update(businessCheckoutSettings)
    .set({ [parsed.data.key]: value, updatedAt: new Date() })
    .where(eq(businessCheckoutSettings.businessId, business.id));
  refreshSettings();

  return { ok: true as const };
}

export async function updateBusinessTimezone(timezone: string) {
  if (!timezoneValues.has(timezone)) return { ok: false as const, code: 'INVALID_VALUE' as const };

  const business = await getAuthorizedBusiness();
  if (!business) return { ok: false as const, code: 'UNAUTHORIZED' as const };

  await ensureCheckoutSettings(business.id);
  await db
    .update(businessCheckoutSettings)
    .set({ timezone, updatedAt: new Date() })
    .where(eq(businessCheckoutSettings.businessId, business.id));
  refreshSettings();

  return { ok: true as const };
}

export async function updateVisaRapidDisputeThreshold(amount: number) {
  const parsed = z.number().finite().min(1).max(50000).safeParse(amount);
  if (!parsed.success) return { ok: false as const, code: 'INVALID_VALUE' as const };

  const business = await getAuthorizedBusiness();
  if (!business) return { ok: false as const, code: 'UNAUTHORIZED' as const };

  await ensureCheckoutSettings(business.id);
  await db
    .update(businessCheckoutSettings)
    .set({ visaRapidDisputeThresholdCents: Math.round(parsed.data * 100), updatedAt: new Date() })
    .where(eq(businessCheckoutSettings.businessId, business.id));
  refreshSettings();

  return { ok: true as const };
}

export async function saveBusinessPppPrices(
  prices: Array<{ countryCode: string; percentage: number }>
) {
  const parsed = z
    .array(
      z.object({
        countryCode: z.string().regex(/^[A-Z]{2}$/),
        percentage: z.number().int().min(1).max(200)
      })
    )
    .max(250)
    .safeParse(prices);
  if (
    !parsed.success ||
    new Set(parsed.data.map((price) => price.countryCode)).size !== parsed.data.length
  ) {
    return { ok: false as const, code: 'INVALID_VALUE' as const };
  }
  if (parsed.data.some((price) => !pppCountryCodes.has(price.countryCode))) {
    return { ok: false as const, code: 'INVALID_VALUE' as const };
  }

  const business = await getAuthorizedBusiness();
  if (!business) return { ok: false as const, code: 'UNAUTHORIZED' as const };

  const overrides = parsed.data.filter(
    (price) => price.percentage !== DEFAULT_PPP_PRICES[price.countryCode]
  );
  await db.transaction(async (tx) => {
    await tx.delete(businessPppPrices).where(eq(businessPppPrices.businessId, business.id));
    if (overrides.length > 0) {
      await tx
        .insert(businessPppPrices)
        .values(
          overrides.map((price) => ({ ...price, businessId: business.id, updatedAt: new Date() }))
        );
    }
  });
  refreshSettings();

  return { ok: true as const };
}

export async function saveBusinessCharmPricing(input: {
  mode: string;
  steps: Record<string, number>;
}) {
  const parsed = z
    .object({
      mode: z.enum(['nearest', 'floor', 'ceiling', 'whole']),
      steps: z.object({
        '1-9': z.number().int().min(1).max(9),
        '10-99': z.number().int().min(1).max(99),
        '100-999': z.number().int().min(1).max(999),
        '1000-9999': z.number().int().min(1).max(9999),
        '10000-99999': z.number().int().min(1).max(99999),
        '100000-999999': z.number().int().min(1).max(999999),
        '1000000-9999999': z.number().int().min(1).max(9999999),
        '10000000+': z.number().int().min(1).max(Number.MAX_SAFE_INTEGER)
      })
    })
    .safeParse(input);
  if (!parsed.success) return { ok: false as const, code: 'INVALID_VALUE' as const };

  const business = await getAuthorizedBusiness();
  if (!business) return { ok: false as const, code: 'UNAUTHORIZED' as const };

  await ensureCheckoutSettings(business.id);
  await db
    .update(businessCheckoutSettings)
    .set({
      charmPricingMode: parsed.data.mode,
      charmPricingSteps: parsed.data.steps,
      updatedAt: new Date()
    })
    .where(eq(businessCheckoutSettings.businessId, business.id));
  refreshSettings();

  return { ok: true as const };
}

function getBusinessArchiveOtpSecret() {
  const secret =
    process.env.BUSINESS_ARCHIVE_OTP_SECRET ??
    process.env.RATE_LIMIT_SECRET ??
    process.env.CLERK_SECRET_KEY;
  if (!secret) throw new Error('A server-side OTP secret is required');
  return secret;
}

function hashBusinessArchiveOtp(value: string) {
  return createHmac('sha256', getBusinessArchiveOtpSecret()).update(value).digest('hex');
}

function getRateLimitWindowStart(windowMs: number) {
  return new Date(Math.floor(Date.now() / windowMs) * windowMs);
}

async function consumeBusinessArchiveOtpRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
) {
  const windowStartedAt = getRateLimitWindowStart(windowMs);
  const [row] = await db
    .insert(authRateLimits)
    .values({
      scope: 'business-archive-otp',
      keyHash: hashBusinessArchiveOtp(key),
      windowStartedAt,
      requestCount: 1,
      updatedAt: new Date()
    })
    .onConflictDoUpdate({
      target: [authRateLimits.scope, authRateLimits.keyHash, authRateLimits.windowStartedAt],
      set: {
        requestCount: sql`${authRateLimits.requestCount} + 1`,
        updatedAt: new Date()
      },
      setWhere: sql`${authRateLimits.requestCount} < ${maxRequests}`
    })
    .returning({ requestCount: authRateLimits.requestCount });

  return {
    allowed: Boolean(row),
    retryAfterSeconds: Math.max(
      1,
      Math.ceil((windowStartedAt.getTime() + windowMs - Date.now()) / 1000)
    )
  };
}

async function canArchiveBusiness(businessId: string, clerkUserId: string) {
  const businessesForUser = await getOrganizationMemberships(clerkUserId);
  if (businessesForUser.length <= 1) return { ok: false as const, code: 'LAST_BUSINESS' as const };

  const activeBrand = await db.query.businessBrands.findFirst({
    columns: { id: true },
    where: and(eq(businessBrands.businessId, businessId), isNull(businessBrands.archivedAt))
  });
  if (activeBrand) return { ok: false as const, code: 'HAS_ACTIVE_BRANDS' as const };

  return { ok: true as const };
}

async function getPrimaryEmailAddress(clerkUserId: string) {
  const clerk = await clerkClient();
  const user = await clerk.users.getUser(clerkUserId);
  return (
    user.emailAddresses.find((email) => email.id === user.primaryEmailAddressId)?.emailAddress ??
    null
  );
}

async function sendBusinessArchiveOtpEmail(input: { email: string; code: string }) {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL;
  const senderName = process.env.BREVO_SENDER_NAME ?? 'Hakede';
  if (!apiKey || !senderEmail) return { ok: false as const, code: 'MAIL_NOT_CONFIGURED' as const };

  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'api-key': apiKey,
      'content-type': 'application/json'
    },
    body: JSON.stringify({
      sender: { name: senderName, email: senderEmail },
      to: [{ email: input.email }],
      subject: 'İşletme arşivleme doğrulama kodunuz',
      textContent: `İşletmenizi arşivlemek için doğrulama kodunuz: ${input.code}\n\nBu kod 10 dakika geçerlidir. Bu işlemi siz başlatmadıysanız bu e-postayı yok sayın.`,
      htmlContent: `<p>İşletmenizi arşivlemek için doğrulama kodunuz:</p><p style="font-size:28px;font-weight:700;letter-spacing:0.2em">${input.code}</p><p>Bu kod 10 dakika geçerlidir. Bu işlemi siz başlatmadıysanız bu e-postayı yok sayın.</p>`
    }),
    cache: 'no-store'
  });

  return response.ok
    ? { ok: true as const }
    : { ok: false as const, code: 'MAIL_DELIVERY_FAILED' as const };
}

/** Payment and subscription checks will be enforced here when their live data sources are connected. */
export async function beginBusinessArchiveOtp() {
  const business = await getAuthorizedBusiness();
  const { userId } = await auth();
  if (!business || !userId) return { ok: false as const, code: 'UNAUTHORIZED' as const };

  try {
    const archiveCheck = await canArchiveBusiness(business.id, userId);
    if (!archiveCheck.ok) return archiveCheck;

    const rateLimit = await consumeBusinessArchiveOtpRateLimit(
      `${business.id}:${userId}`,
      1,
      60_000
    );
    if (!rateLimit.allowed) {
      return {
        ok: false as const,
        code: 'RATE_LIMITED' as const,
        retryAfterSeconds: rateLimit.retryAfterSeconds
      };
    }

    const email = await getPrimaryEmailAddress(userId);
    if (!email) return { ok: false as const, code: 'EMAIL_UNAVAILABLE' as const };

    const code = String(randomInt(100_000, 1_000_000));
    const delivery = await sendBusinessArchiveOtpEmail({ email, code });
    if (!delivery.ok) return delivery;

    await db.transaction(async (tx) => {
      await tx
        .delete(businessArchiveOtpChallenges)
        .where(
          and(
            eq(businessArchiveOtpChallenges.businessId, business.id),
            eq(businessArchiveOtpChallenges.clerkUserId, userId),
            isNull(businessArchiveOtpChallenges.consumedAt)
          )
        );
      await tx.insert(businessArchiveOtpChallenges).values({
        businessId: business.id,
        clerkUserId: userId,
        codeHash: hashBusinessArchiveOtp(code),
        expiresAt: new Date(Date.now() + BUSINESS_ARCHIVE_OTP_TTL_MS)
      });
    });

    return { ok: true as const, email };
  } catch {
    return { ok: false as const, code: 'UNKNOWN' as const };
  }
}

export async function confirmBusinessArchiveOtp(code: string) {
  const parsed = z
    .string()
    .regex(/^\d{6}$/)
    .safeParse(code);
  if (!parsed.success) return { ok: false as const, code: 'INVALID_CODE' as const };

  const business = await getAuthorizedBusiness();
  const { userId } = await auth();
  if (!business || !userId) return { ok: false as const, code: 'UNAUTHORIZED' as const };

  try {
    const archiveCheck = await canArchiveBusiness(business.id, userId);
    if (!archiveCheck.ok) return archiveCheck;

    const remainingOrganization = (await getOrganizationMemberships(userId)).find(
      (membership) => membership.organization.id !== business.clerkId
    );
    if (!remainingOrganization) {
      return { ok: false as const, code: 'NO_FALLBACK_ORGANIZATION' as const };
    }

    const challenge = await db.query.businessArchiveOtpChallenges.findFirst({
      where: and(
        eq(businessArchiveOtpChallenges.businessId, business.id),
        eq(businessArchiveOtpChallenges.clerkUserId, userId),
        isNull(businessArchiveOtpChallenges.consumedAt)
      ),
      orderBy: [desc(businessArchiveOtpChallenges.createdAt)]
    });
    if (!challenge || challenge.expiresAt <= new Date()) {
      return { ok: false as const, code: 'EXPIRED_CODE' as const };
    }
    if (challenge.attempts >= BUSINESS_ARCHIVE_OTP_MAX_ATTEMPTS) {
      return { ok: false as const, code: 'TOO_MANY_ATTEMPTS' as const };
    }

    const expectedHash = Buffer.from(challenge.codeHash, 'hex');
    const receivedHash = Buffer.from(hashBusinessArchiveOtp(parsed.data), 'hex');
    const validCode =
      expectedHash.length === receivedHash.length && timingSafeEqual(expectedHash, receivedHash);
    if (!validCode) {
      await db
        .update(businessArchiveOtpChallenges)
        .set({ attempts: sql`${businessArchiveOtpChallenges.attempts} + 1` })
        .where(eq(businessArchiveOtpChallenges.id, challenge.id));
      return { ok: false as const, code: 'INVALID_CODE' as const };
    }

    const [consumed] = await db
      .update(businessArchiveOtpChallenges)
      .set({ consumedAt: new Date() })
      .where(
        and(
          eq(businessArchiveOtpChallenges.id, challenge.id),
          isNull(businessArchiveOtpChallenges.consumedAt),
          gt(businessArchiveOtpChallenges.expiresAt, new Date())
        )
      )
      .returning({ id: businessArchiveOtpChallenges.id });
    if (!consumed) return { ok: false as const, code: 'EXPIRED_CODE' as const };

    const clerk = await clerkClient();
    await clerk.organizations.deleteOrganization(business.clerkId);

    const archivedAt = new Date();
    const updated = await db
      .update(businesses)
      .set({ archivedAt, updatedAt: archivedAt })
      .where(and(eq(businesses.id, business.id), isNull(businesses.archivedAt)))
      .returning({ id: businesses.id });
    if (updated.length === 0) return { ok: false as const, code: 'ALREADY_ARCHIVED' as const };

    refreshSettings();
    return { ok: true as const, fallbackOrganizationId: remainingOrganization.organization.id };
  } catch {
    return { ok: false as const, code: 'UNKNOWN' as const };
  }
}

const brandSchema = z.object({
  name: z.string().trim().min(2).max(120),
  supportEmail: z.string().trim().max(255),
  description: z.string().trim().max(2000)
});

export async function createBusinessBrand(formData: FormData) {
  const parsed = brandSchema.safeParse({
    name: formData.get('name'),
    supportEmail: formData.get('supportEmail'),
    description: formData.get('description')
  });
  if (!parsed.success) return { ok: false as const, code: 'INVALID_INPUT' as const };
  if (parsed.data.supportEmail && !z.email().safeParse(parsed.data.supportEmail).success) {
    return { ok: false as const, code: 'INVALID_INPUT' as const };
  }

  const business = await getAuthorizedBusiness();
  if (!business) return { ok: false as const, code: 'UNAUTHORIZED' as const };

  const approvedBusinessVerification = await db.query.verificationCases.findFirst({
    columns: { id: true },
    where: (verificationCase, { and, eq }) =>
      and(
        eq(verificationCase.businessId, business.id),
        eq(verificationCase.type, 'business'),
        eq(verificationCase.status, 'approved')
      )
  });
  if (!approvedBusinessVerification) {
    return { ok: false as const, code: 'BUSINESS_NOT_APPROVED' as const };
  }

  const logo = formData.get('logo');
  const logoDataUrl = logo instanceof File && logo.size > 0 ? await toBrandLogoDataUrl(logo) : null;
  if (logo instanceof File && logo.size > 0 && !logoDataUrl) {
    return { ok: false as const, code: 'INVALID_LOGO' as const };
  }

  try {
    const { userId } = await auth();
    if (!userId) return { ok: false as const, code: 'UNAUTHORIZED' as const };
    const clerk = await clerkClient();
    const organization = await clerk.organizations.createOrganization({
      name: parsed.data.name,
      createdBy: userId
    });
    if (logo instanceof File && logo.size > 0) {
      await clerk.organizations.updateOrganizationLogo(organization.id, {
        file: logo,
        uploaderUserId: userId
      });
    }
    const [brand] = await db
      .insert(businessBrands)
      .values({
        businessId: business.id,
        clerkOrgId: organization.id,
        name: parsed.data.name,
        supportEmail: parsed.data.supportEmail || null,
        description: parsed.data.description || null,
        logoDataUrl,
        updatedAt: new Date()
      })
      .returning({ id: businessBrands.id, name: businessBrands.name });
    refreshSettings();
    return { ok: true as const, brand };
  } catch {
    return { ok: false as const, code: 'UNKNOWN' as const };
  }
}

export async function updatePrimaryBusinessBrand(formData: FormData) {
  const parsed = parseBrandFormData(formData);
  if (!parsed.ok) return parsed;

  const business = await getAuthorizedBusiness();
  if (!business) return { ok: false as const, code: 'UNAUTHORIZED' as const };

  const logo = formData.get('logo');
  const removeLogo = formData.get('removeLogo') === 'true';
  const logoDataUrl =
    logo instanceof File && logo.size > 0 ? await toBrandLogoDataUrl(logo) : undefined;
  if (logo instanceof File && logo.size > 0 && !logoDataUrl) {
    return { ok: false as const, code: 'INVALID_LOGO' as const };
  }

  try {
    const clerk = await clerkClient();
    await clerk.organizations.updateOrganization(business.clerkId, { name: parsed.data.name });
    if (removeLogo) {
      await clerk.organizations.deleteOrganizationLogo(business.clerkId);
    } else if (logo instanceof File && logo.size > 0) {
      const { userId } = await auth();
      await clerk.organizations.updateOrganizationLogo(business.clerkId, {
        file: logo,
        ...(userId ? { uploaderUserId: userId } : {})
      });
    }
    await db
      .update(businesses)
      .set({
        primaryBrandSupportEmail: parsed.data.supportEmail || null,
        primaryBrandDescription: parsed.data.description || null,
        ...(removeLogo
          ? { primaryBrandLogoDataUrl: null }
          : logoDataUrl === undefined
            ? {}
            : { primaryBrandLogoDataUrl: logoDataUrl }),
        updatedAt: new Date()
      })
      .where(eq(businesses.id, business.id));
    refreshSettings();
    return { ok: true as const };
  } catch {
    return { ok: false as const, code: 'UNKNOWN' as const };
  }
}

export async function updateBusinessBrand(brandId: string, formData: FormData) {
  const parsedId = z.string().uuid().safeParse(brandId);
  const parsed = parseBrandFormData(formData);
  if (!parsedId.success || !parsed.ok)
    return { ok: false as const, code: 'INVALID_INPUT' as const };

  const business = await getAuthorizedBusiness();
  if (!business) return { ok: false as const, code: 'UNAUTHORIZED' as const };

  const logo = formData.get('logo');
  const removeLogo = formData.get('removeLogo') === 'true';
  const logoDataUrl =
    logo instanceof File && logo.size > 0 ? await toBrandLogoDataUrl(logo) : undefined;
  if (logo instanceof File && logo.size > 0 && !logoDataUrl) {
    return { ok: false as const, code: 'INVALID_LOGO' as const };
  }

  const existingBrand = await db.query.businessBrands.findFirst({
    where: and(
      eq(businessBrands.id, parsedId.data),
      eq(businessBrands.businessId, business.id),
      isNull(businessBrands.archivedAt)
    )
  });
  if (!existingBrand) return { ok: false as const, code: 'NOT_FOUND' as const };

  if (existingBrand.clerkOrgId) {
    const clerk = await clerkClient();
    await clerk.organizations.updateOrganization(existingBrand.clerkOrgId, {
      name: parsed.data.name
    });
    if (removeLogo) await clerk.organizations.deleteOrganizationLogo(existingBrand.clerkOrgId);
    else if (logo instanceof File && logo.size > 0) {
      const { userId } = await auth();
      await clerk.organizations.updateOrganizationLogo(existingBrand.clerkOrgId, {
        file: logo,
        ...(userId ? { uploaderUserId: userId } : {})
      });
    }
  }

  const updated = await db
    .update(businessBrands)
    .set({
      name: parsed.data.name,
      supportEmail: parsed.data.supportEmail || null,
      description: parsed.data.description || null,
      ...(removeLogo ? { logoDataUrl: null } : logoDataUrl === undefined ? {} : { logoDataUrl }),
      updatedAt: new Date()
    })
    .where(
      and(
        eq(businessBrands.id, parsedId.data),
        eq(businessBrands.businessId, business.id),
        isNull(businessBrands.archivedAt)
      )
    )
    .returning({ id: businessBrands.id });
  if (updated.length === 0) return { ok: false as const, code: 'NOT_FOUND' as const };

  refreshSettings();
  return { ok: true as const };
}

export async function archiveBusinessBrand(brandId: string, targetBrandId: string) {
  const parsedId = z.string().uuid().safeParse(brandId);
  const parsedTargetId = z.string().uuid().safeParse(targetBrandId);
  if (!parsedId.success || !parsedTargetId.success || parsedId.data === parsedTargetId.data)
    return { ok: false as const, code: 'INVALID_INPUT' as const };

  const business = await getAuthorizedBusiness();
  if (!business) return { ok: false as const, code: 'UNAUTHORIZED' as const };

  const sourceBrand = await db.query.businessBrands.findFirst({
    where: and(
      eq(businessBrands.id, parsedId.data),
      eq(businessBrands.businessId, business.id),
      isNull(businessBrands.archivedAt)
    )
  });
  if (!sourceBrand) return { ok: false as const, code: 'NOT_FOUND' as const };
  if (parsedTargetId.data !== business.id) {
    const targetBrand = await db.query.businessBrands.findFirst({
      columns: { id: true },
      where: and(
        eq(businessBrands.id, parsedTargetId.data),
        eq(businessBrands.businessId, business.id),
        isNull(businessBrands.archivedAt)
      )
    });
    if (!targetBrand) return { ok: false as const, code: 'INVALID_INPUT' as const };
  }

  if (sourceBrand.clerkOrgId) {
    const clerk = await clerkClient();
    await clerk.organizations.deleteOrganization(sourceBrand.clerkOrgId);
  }

  const archivedAt = new Date();
  const updated = await db
    .update(businessBrands)
    .set({ archivedAt, updatedAt: archivedAt })
    .where(
      and(
        eq(businessBrands.id, parsedId.data),
        eq(businessBrands.businessId, business.id),
        isNull(businessBrands.archivedAt)
      )
    )
    .returning({ id: businessBrands.id });
  if (updated.length === 0) return { ok: false as const, code: 'NOT_FOUND' as const };

  refreshSettings();
  return { ok: true as const };
}

function parseBrandFormData(formData: FormData) {
  const parsed = brandSchema.safeParse({
    name: formData.get('name'),
    supportEmail: formData.get('supportEmail'),
    description: formData.get('description')
  });
  if (
    !parsed.success ||
    (parsed.data.supportEmail && !z.email().safeParse(parsed.data.supportEmail).success)
  ) {
    return { ok: false as const, code: 'INVALID_INPUT' as const };
  }
  return { ok: true as const, data: parsed.data };
}

export async function createIndependentBusiness(name: string) {
  const parsed = z.string().trim().min(2).max(120).safeParse(name);
  if (!parsed.success) return { ok: false as const, code: 'INVALID_INPUT' as const };

  const { userId, sessionId } = await auth();
  if (!userId || !sessionId) return { ok: false as const, code: 'UNAUTHORIZED' as const };
  const secure = await assertCurrentRequestSessionSecurity({
    clerkUserId: userId,
    sessionId,
    headers: await headers()
  });
  if (!secure) return { ok: false as const, code: 'UNAUTHORIZED' as const };

  try {
    const clerk = await clerkClient();
    const organization = await clerk.organizations.createOrganization({
      name: parsed.data,
      createdBy: userId
    });
    await Promise.all([
      upsertBusinessRecord({ clerkId: organization.id }),
      upsertBusinessMembershipRecord({
        clerkUserId: userId,
        clerkOrgId: organization.id,
        role: 'org:admin'
      })
    ]);
    refreshSettings();
    return { ok: true as const, organizationId: organization.id };
  } catch {
    return { ok: false as const, code: 'UNKNOWN' as const };
  }
}

async function toBrandLogoDataUrl(file: File): Promise<string | null> {
  if (
    file.size > MAX_BRAND_LOGO_BYTES ||
    !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)
  ) {
    return null;
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const isPng = bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e;
  const isJpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isWebp =
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50;
  if (!isPng && !isJpeg && !isWebp) return null;

  return `data:${file.type};base64,${Buffer.from(bytes).toString('base64')}`;
}

function isAllowedReturnUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' ||
      (process.env.NODE_ENV !== 'production' &&
        url.protocol === 'http:' &&
        ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))
    );
  } catch {
    return false;
  }
}
