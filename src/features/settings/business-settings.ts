'use server';

import 'server-only';

import { assertCurrentRequestSessionSecurity } from '@/features/security/server';
import { DEFAULT_PPP_PRICES } from '@/features/settings/ppp-defaults';
import { canActivatePaymentMethod, PAYMENT_METHOD_IDS } from '@/features/settings/payment-methods';
import type { RecoverySettings } from '@/features/settings/recovery-settings.types';
import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { auth } from '@clerk/nextjs/server';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { internalApiRequest } from '@/lib/internal-api';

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

function generateBrandPublicId() {
  let entropy = '';
  while (entropy.length < 20) {
    entropy += randomBytes(16)
      .toString('base64url')
      .replace(/[^a-zA-Z0-9]/g, '');
  }
  return `bus_${entropy.slice(0, 20)}`;
}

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
  payoutFrequency: 'weekly' | 'bi-monthly' | 'monthly';
  minimumPayoutCents: number;
  weeklyPayoutsEnabled: boolean;
  payoutAccounts: Array<{
    id: string;
    name: string;
    lastFour: string;
    status: string;
    currency: string;
  }>;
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
  payoutFrequency: 'bi-monthly',
  minimumPayoutCents: 10000,
  weeklyPayoutsEnabled: false,
  payoutAccounts: [],
  timezone: 'Europe/Istanbul'
};

function isCharmPricingMode(
  value: string
): value is BusinessCheckoutSettingsState['charmPricingMode'] {
  return ['nearest', 'floor', 'ceiling', 'whole'].includes(value);
}

function refreshSettings() {
  revalidatePath('/settings');
}

export async function getBusinessCheckoutSettings(
  orgId: string | null
): Promise<BusinessCheckoutSettingsState> {
  if (!orgId) {
    return {
      ...defaultSettings,
      pppPrices: { ...DEFAULT_PPP_PRICES },
      paymentMethods: {},
      communicationRecipients: [],
      recoverySettings: null,
      secondaryBrands: []
    };
  }
  const response = await internalApiRequest('/business/settings');
  if (!response.ok) {
    throw new Error(`Could not load business settings (HTTP ${response.status})`);
  }
  const settings = (await response.json()) as BusinessCheckoutSettingsState;
  return {
    ...settings,
    payoutAccounts: settings.payoutAccounts ?? [],
    weeklyPayoutsEnabled: settings.weeklyPayoutsEnabled ?? false,
    // The API stores only PPP overrides. The UI needs the complete effective
    // map so unchanged countries never produce an undefined percentage.
    pppPrices: { ...DEFAULT_PPP_PRICES, ...settings.pppPrices }
  };
}

async function patchBusinessSettings(payload: Record<string, unknown>) {
  const response = await internalApiRequest('/business/settings', {
    method: 'PATCH',
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    const error = (await response.json().catch(() => null)) as {
      code?: string;
      error?: { message?: string };
    } | null;
    console.error('Internal business settings update failed', {
      status: response.status,
      message: error?.error?.message ?? error?.code ?? 'unknown API error'
    });
    return { ok: false as const, code: error?.code ?? `HTTP_${response.status}` };
  }
  return { ok: true as const };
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
  const result = await patchBusinessSettings({ communicationRecipients: parsed.data.recipients });
  if (!result.ok) return result;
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

export async function saveBusinessRecoverySettings(
  input: Parameters<typeof recoverySettingsSchema.parse>[0]
) {
  const parsed = recoverySettingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, code: 'INVALID_INPUT' as const };

  const result = await patchBusinessSettings({ recoverySettings: parsed.data });
  if (!result.ok) return result;
  refreshSettings();
  return { ok: true as const };
}

export async function updateBusinessCheckoutToggle(input: { key: string; enabled: boolean }) {
  const parsed = z.object({ key: toggleKeySchema, enabled: z.boolean() }).safeParse(input);
  if (!parsed.success) return { ok: false as const, code: 'INVALID_INPUT' as const };
  const result = await patchBusinessSettings(parsed.data);
  if (!result.ok) return result;
  refreshSettings();
  return { ok: true as const };
}

export async function updateBusinessSubscriptionToggle(input: { key: string; enabled: boolean }) {
  const parsed = z
    .object({ key: subscriptionToggleKeySchema, enabled: z.boolean() })
    .safeParse(input);
  if (!parsed.success) return { ok: false as const, code: 'INVALID_INPUT' as const };

  const result = await patchBusinessSettings(parsed.data);
  if (!result.ok) return result;
  refreshSettings();
  return { ok: true as const };
}

export async function updateBusinessPayoutSettings(input: {
  frequency?: string;
  minimumPayoutCents?: number;
}) {
  const parsed = z
    .object({
      frequency: z.enum(['weekly', 'bi-monthly', 'monthly']).optional(),
      minimumPayoutCents: z.number().int().min(5000).max(100000000).optional()
    })
    .refine((value) => value.frequency !== undefined || value.minimumPayoutCents !== undefined)
    .safeParse(input);
  if (!parsed.success) return { ok: false as const, code: 'INVALID_VALUE' as const };

  if (parsed.data.frequency) {
    const result = await patchBusinessSettings({ payoutFrequency: parsed.data.frequency });
    if (!result.ok) return result;
  }
  if (parsed.data.minimumPayoutCents !== undefined) {
    const result = await patchBusinessSettings({
      minimumPayoutCents: parsed.data.minimumPayoutCents
    });
    if (!result.ok) return result;
  }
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

  const result = await patchBusinessSettings({ paymentMethod: parsed.data });
  if (!result.ok) return result;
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

  const result = await patchBusinessSettings({ key: parsed.data.key, value });
  if (!result.ok) return result;
  refreshSettings();

  return { ok: true as const };
}

export async function updateBusinessTimezone(timezone: string) {
  if (!timezoneValues.has(timezone)) return { ok: false as const, code: 'INVALID_VALUE' as const };
  const result = await patchBusinessSettings({ timezone });
  if (!result.ok) return result;
  refreshSettings();

  return { ok: true as const };
}

export async function updateVisaRapidDisputeThreshold(amount: number) {
  const parsed = z.number().finite().min(1).max(50000).safeParse(amount);
  if (!parsed.success) return { ok: false as const, code: 'INVALID_VALUE' as const };

  const result = await patchBusinessSettings({
    visaRapidDisputeThresholdCents: Math.round(parsed.data * 100)
  });
  if (!result.ok) return result;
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

  const overrides = parsed.data.filter(
    (price) => price.percentage !== DEFAULT_PPP_PRICES[price.countryCode]
  );
  const result = await patchBusinessSettings({ pppPrices: overrides });
  if (!result.ok) return result;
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

  const result = await patchBusinessSettings({
    charmPricingMode: parsed.data.mode,
    charmPricingSteps: parsed.data.steps
  });
  if (!result.ok) return result;
  refreshSettings();

  return { ok: true as const };
}

/* Legacy email implementation moved to internal API.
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

}
*/

/** Payment and subscription checks will be enforced here when their live data sources are connected. */
export async function beginBusinessArchiveOtp() {
  const { userId, sessionId } = await auth();
  if (!userId || !sessionId) return { ok: false as const, code: 'UNAUTHORIZED' as const };
  if (
    !(await assertCurrentRequestSessionSecurity({
      clerkUserId: userId,
      sessionId,
      headers: await headers()
    }))
  ) {
    return { ok: false as const, code: 'UNAUTHORIZED' as const };
  }
  const response = await internalApiRequest('/business/archive/otp', { method: 'POST' });
  if (!response.ok) {
    if (response.status === 429) return { ok: false as const, code: 'RATE_LIMITED' as const };
    const payload = (await response.json().catch(() => null)) as {
      error?: { message?: string };
    } | null;
    const message = payload?.error?.message;
    if (message === 'last business cannot be archived')
      return { ok: false as const, code: 'LAST_BUSINESS' as const };
    if (message === 'active brands must be archived first')
      return { ok: false as const, code: 'HAS_ACTIVE_BRANDS' as const };
    if (message === 'email unavailable')
      return { ok: false as const, code: 'EMAIL_UNAVAILABLE' as const };
    if (response.status === 502)
      return { ok: false as const, code: 'MAIL_DELIVERY_FAILED' as const };
    return { ok: false as const, code: 'UNKNOWN' as const };
  }
  return (await response.json()) as { ok: true; email: string };
}

export async function confirmBusinessArchiveOtp(code: string) {
  const parsed = z
    .string()
    .regex(/^\d{6}$/)
    .safeParse(code);
  if (!parsed.success) return { ok: false as const, code: 'INVALID_CODE' as const };

  const { userId, sessionId } = await auth();
  if (!userId || !sessionId) return { ok: false as const, code: 'UNAUTHORIZED' as const };
  if (
    !(await assertCurrentRequestSessionSecurity({
      clerkUserId: userId,
      sessionId,
      headers: await headers()
    }))
  ) {
    return { ok: false as const, code: 'UNAUTHORIZED' as const };
  }
  const response = await internalApiRequest('/business/archive', {
    method: 'POST',
    body: JSON.stringify({ code: parsed.data })
  });
  if (!response.ok) return { ok: false as const, code: 'INVALID_CODE' as const };
  const result = (await response.json()) as { ok: true; fallbackOrganizationId: string };
  refreshSettings();
  return result;
}

const brandSchema = z.object({
  name: z.string().trim().min(2).max(120),
  supportEmail: z.string().trim().max(255),
  description: z.string().trim().max(2000)
});
const createBrandSchema = brandSchema.omit({ supportEmail: true });

export async function createBusinessBrand(formData: FormData) {
  const parsed = createBrandSchema.safeParse({
    name: formData.get('name'),
    description: formData.get('description')
  });
  if (!parsed.success) return { ok: false as const, code: 'INVALID_INPUT' as const };

  const logo = formData.get('logo');
  const logoDataUrl = logo instanceof File && logo.size > 0 ? await toBrandLogoDataUrl(logo) : null;
  if (logo instanceof File && logo.size > 0 && !logoDataUrl) {
    return { ok: false as const, code: 'INVALID_LOGO' as const };
  }

  try {
    const response = await internalApiRequest('/business/brands', {
      method: 'POST',
      body: JSON.stringify({
        name: parsed.data.name,
        description: parsed.data.description,
        logoDataUrl: logoDataUrl ?? ''
      })
    });
    if (!response.ok) {
      if (response.status === 409)
        return { ok: false as const, code: 'BUSINESS_NOT_APPROVED' as const };
      return { ok: false as const, code: 'UNKNOWN' as const };
    }
    const payload = (await response.json()) as {
      brand?: { id: string; name: string; clerkOrgId: string };
    };
    const brand = payload.brand;
    if (!brand?.clerkOrgId) return { ok: false as const, code: 'UNKNOWN' as const };
    refreshSettings();
    return { ok: true as const, brand };
  } catch {
    return { ok: false as const, code: 'UNKNOWN' as const };
  }
}

export async function updatePrimaryBusinessBrand(formData: FormData) {
  const parsed = parseBrandFormData(formData);
  if (!parsed.ok) return parsed;

  const logo = formData.get('logo');
  const removeLogo = formData.get('removeLogo') === 'true';
  const logoDataUrl =
    logo instanceof File && logo.size > 0 ? await toBrandLogoDataUrl(logo) : undefined;
  if (logo instanceof File && logo.size > 0 && !logoDataUrl) {
    return { ok: false as const, code: 'INVALID_LOGO' as const };
  }

  try {
    const response = await internalApiRequest('/business/brand/primary', {
      method: 'PATCH',
      body: JSON.stringify({
        name: parsed.data.name,
        supportEmail: parsed.data.supportEmail,
        description: parsed.data.description,
        logoDataUrl: logoDataUrl ?? '',
        removeLogo
      })
    });
    if (!response.ok) return { ok: false as const, code: 'UNKNOWN' as const };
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

  const logo = formData.get('logo');
  const removeLogo = formData.get('removeLogo') === 'true';
  const logoDataUrl =
    logo instanceof File && logo.size > 0 ? await toBrandLogoDataUrl(logo) : undefined;
  if (logo instanceof File && logo.size > 0 && !logoDataUrl) {
    return { ok: false as const, code: 'INVALID_LOGO' as const };
  }

  const response = await internalApiRequest(`/business/brands/${parsedId.data}`, {
    method: 'PATCH',
    body: JSON.stringify({
      name: parsed.data.name,
      supportEmail: parsed.data.supportEmail,
      description: parsed.data.description,
      logoDataUrl: logoDataUrl ?? '',
      removeLogo
    })
  });
  if (!response.ok)
    return {
      ok: false as const,
      code: response.status === 404 ? ('NOT_FOUND' as const) : ('UNKNOWN' as const)
    };

  refreshSettings();
  return { ok: true as const };
}

export async function archiveBusinessBrand(brandId: string, targetBrandId: string) {
  const parsedId = z.string().uuid().safeParse(brandId);
  const parsedTargetId = z.string().uuid().safeParse(targetBrandId);
  if (!parsedId.success || !parsedTargetId.success || parsedId.data === parsedTargetId.data)
    return { ok: false as const, code: 'INVALID_INPUT' as const };

  const response = await internalApiRequest(`/business/brands/${parsedId.data}/archive`, {
    method: 'POST',
    body: JSON.stringify({ targetBrandId: parsedTargetId.data })
  });
  if (!response.ok)
    return {
      ok: false as const,
      code: response.status === 404 ? ('NOT_FOUND' as const) : ('INVALID_INPUT' as const)
    };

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

  try {
    const response = await internalApiRequest('/businesses', {
      method: 'POST',
      body: JSON.stringify({ name: parsed.data })
    });
    if (!response.ok) return { ok: false as const, code: 'UNKNOWN' as const };
    const result = (await response.json()) as { organizationId?: string };
    if (!result.organizationId) return { ok: false as const, code: 'UNKNOWN' as const };
    refreshSettings();
    return { ok: true as const, organizationId: result.organizationId };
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
