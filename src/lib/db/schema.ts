import {
  boolean,
  index,
  integer,
  jsonb,
  date,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import type { RecoverySettings } from '@/features/settings/recovery-settings.types';

export const verificationTypeEnum = pgEnum('verification_type', [
  'product_information',
  'identity',
  'business',
  'bank'
]);

export const verificationStatusEnum = pgEnum('verification_status', [
  'draft',
  'pending',
  'changes_requested',
  'approved',
  'rejected',
  'withdrawn',
  'superseded',
  'disabled'
]);

export const productInformationUrlTypeEnum = pgEnum('product_information_url_type', [
  'website',
  'social_profile'
]);

export const productInformationOptionGroupEnum = pgEnum('product_information_option_group', [
  'fulfilment',
  'risk_flag',
  'integration',
  'acquisition'
]);

export const bankPayoutCurrencyEnum = pgEnum('bank_payout_currency', ['try', 'eur', 'usd']);

export const bankTransferMethodEnum = pgEnum('bank_transfer_method', ['local', 'swift']);

export const businessVerificationDirectorRoleEnum = pgEnum('business_verification_director_role', [
  'director',
  'ubo',
  'director_and_ubo'
]);

export const businessVerificationDocumentTypeEnum = pgEnum('business_verification_document_type', [
  'incorporation_certificate',
  'tax_registration_certificate',
  'director_identity_document'
]);

export const verificationEventEnum = pgEnum('verification_event', [
  'draft_saved',
  'draft_cleared',
  'submitted',
  'changes_requested',
  'approved',
  'rejected',
  'withdrawn'
]);

export const totpFactorStatusEnum = pgEnum('totp_factor_status', ['pending', 'enabled']);

export const users = pgTable(
  'users',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    clerkId: varchar('clerk_id', { length: 255 }).notNull(),
    phNumber: varchar('ph_number', { length: 16 }),
    verifiedPhase: integer('verified_phase').notNull().default(0),
    referralSource: varchar('referral_source', { length: 255 }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [uniqueIndex('users_clerk_id_idx').on(table.clerkId)]
);

/** Hashed, time-bucketed counters for public authentication abuse protection. */
export const authRateLimits = pgTable(
  'auth_rate_limits',
  {
    scope: varchar('scope', { length: 64 }).notNull(),
    keyHash: varchar('key_hash', { length: 64 }).notNull(),
    windowStartedAt: timestamp('window_started_at', { withTimezone: true }).notNull(),
    requestCount: integer('request_count').notNull().default(0),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex('auth_rate_limits_scope_key_window_idx').on(
      table.scope,
      table.keyHash,
      table.windowStartedAt
    ),
    index('auth_rate_limits_window_started_at_idx').on(table.windowStartedAt)
  ]
);

/** Encrypted TOTP seed material. The raw seed never leaves the server after setup. */
export const userTotpFactors = pgTable(
  'user_totp_factors',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    status: totpFactorStatusEnum('status').notNull().default('pending'),
    secretCiphertext: text('secret_ciphertext').notNull(),
    encryptionIv: varchar('encryption_iv', { length: 32 }).notNull(),
    encryptionTag: varchar('encryption_tag', { length: 32 }).notNull(),
    encryptionKeyVersion: integer('encryption_key_version').notNull().default(1),
    algorithm: varchar('algorithm', { length: 10 }).notNull().default('SHA1'),
    digits: integer('digits').notNull().default(6),
    periodSeconds: integer('period_seconds').notNull().default(30),
    factorVersion: integer('factor_version').notNull().default(1),
    lastUsedCounter: varchar('last_used_counter', { length: 32 }),
    failedAttempts: integer('failed_attempts').notNull().default(0),
    lockedUntil: timestamp('locked_until', { withTimezone: true }),
    pendingExpiresAt: timestamp('pending_expires_at', { withTimezone: true }),
    enabledAt: timestamp('enabled_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [uniqueIndex('user_totp_factors_user_idx').on(table.userId)]
);

/** High-entropy recovery codes are HMACed with a server-side pepper and are single-use. */
export const userTotpRecoveryCodes = pgTable(
  'user_totp_recovery_codes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    codeHash: varchar('code_hash', { length: 64 }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex('user_totp_recovery_code_idx').on(table.codeHash),
    index('user_totp_recovery_codes_user_active_idx').on(table.userId, table.usedAt)
  ]
);

/** Browser-bound public keys prevent a copied Clerk session cookie from being replayed elsewhere. */
export const trustedDevices = pgTable(
  'trusted_devices',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    publicKeyJwk: text('public_key_jwk').notNull(),
    publicKeyFingerprint: varchar('public_key_fingerprint', { length: 64 }).notNull(),
    label: varchar('label', { length: 120 }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex('trusted_devices_user_key_idx').on(table.userId, table.publicKeyFingerprint),
    index('trusted_devices_user_active_idx').on(table.userId, table.revokedAt)
  ]
);

/** Per-session, privacy-preserving network and browser context used for hijack detection. */
export const sessionSecurityContexts = pgTable(
  'session_security_contexts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    deviceId: uuid('device_id').references(() => trustedDevices.id, { onDelete: 'set null' }),
    sessionHash: varchar('session_hash', { length: 64 }).notNull(),
    countryCode: varchar('country_code', { length: 2 }),
    autonomousSystemNumber: integer('autonomous_system_number'),
    userAgentHash: varchar('user_agent_hash', { length: 64 }),
    ipPrefixHash: varchar('ip_prefix_hash', { length: 64 }),
    riskScore: integer('risk_score').notNull().default(0),
    lastObservedAt: timestamp('last_observed_at', { withTimezone: true }).notNull().defaultNow(),
    blockedAt: timestamp('blocked_at', { withTimezone: true }),
    totpVerifiedAt: timestamp('totp_verified_at', { withTimezone: true }),
    totpFactorVersion: integer('totp_factor_version'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex('session_security_contexts_session_hash_idx').on(table.sessionHash),
    index('session_security_contexts_user_observed_idx').on(table.userId, table.lastObservedAt)
  ]
);

/** One-time challenges bind a proof to a Clerk session and prevent signature replay. */
export const sessionSecurityChallenges = pgTable(
  'session_security_challenges',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    deviceId: uuid('device_id')
      .notNull()
      .references(() => trustedDevices.id, { onDelete: 'cascade' }),
    sessionHash: varchar('session_hash', { length: 64 }).notNull(),
    nonceHash: varchar('nonce_hash', { length: 64 }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    consumedAt: timestamp('consumed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex('session_security_challenges_nonce_hash_idx').on(table.nonceHash),
    index('session_security_challenges_session_expiry_idx').on(table.sessionHash, table.expiresAt)
  ]
);

/** User-scoped system messages. Email delivery is tracked separately from in-app read state. */
export const userNotifications = pgTable(
  'user_notifications',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 200 }).notNull(),
    body: text('body').notNull(),
    href: varchar('href', { length: 500 }),
    isRead: boolean('is_read').notNull().default(false),
    readAt: timestamp('read_at', { withTimezone: true }),
    sendMail: boolean('send_mail').notNull().default(false),
    sentMail: boolean('sent_mail').notNull().default(false),
    mailSentAt: timestamp('mail_sent_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    index('user_notifications_user_created_at_idx').on(table.userId, table.createdAt),
    index('user_notifications_user_unread_idx').on(table.userId, table.isRead)
  ]
);

export const businesses = pgTable(
  'businesses',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    clerkId: varchar('clerk_id', { length: 255 }).notNull(),
    // Stable support-facing ID. Never expose the internal UUID or Clerk organization ID.
    publicId: varchar('public_id', { length: 24 }).notNull(),
    businessType: varchar('business_type', { length: 32 }),
    websiteUrl: text('website_url'),
    productCategory: varchar('product_category', { length: 255 }),
    countryCode: varchar('country_code', { length: 2 }),
    primaryBrandSupportEmail: varchar('primary_brand_support_email', { length: 255 }),
    primaryBrandDescription: text('primary_brand_description'),
    primaryBrandLogoDataUrl: text('primary_brand_logo_data_url'),
    archivedAt: timestamp('archived_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex('businesses_clerk_id_idx').on(table.clerkId),
    uniqueIndex('businesses_public_id_idx').on(table.publicId)
  ]
);

/** Checkout, pricing, analytics, and portal preferences scoped to one business. */
export const businessCheckoutSettings = pgTable('business_checkout_settings', {
  businessId: uuid('business_id')
    .primaryKey()
    .references(() => businesses.id, { onDelete: 'cascade' }),
  adaptiveCurrencyEnabled: boolean('adaptive_currency_enabled').notNull().default(false),
  adaptiveCurrencyFeesInclusive: boolean('adaptive_currency_fees_inclusive')
    .notNull()
    .default(false),
  charmPricingEnabled: boolean('charm_pricing_enabled').notNull().default(false),
  charmPricingMode: varchar('charm_pricing_mode', { length: 16 }).notNull().default('nearest'),
  charmPricingSteps: jsonb('charm_pricing_steps')
    .$type<Record<string, number>>()
    .notNull()
    .default({ '1-9': 1, '10-99': 10, '100-999': 100, '1000-9999': 1000, '10000+': 10000 }),
  threeDSecureEnabled: boolean('three_d_secure_enabled').notNull().default(false),
  visaRapidDisputeResolutionEnabled: boolean('visa_rapid_dispute_resolution_enabled')
    .notNull()
    .default(false),
  visaRapidDisputeThresholdCents: integer('visa_rapid_dispute_threshold_cents')
    .notNull()
    .default(10000),
  googleAnalyticsEnabled: boolean('google_analytics_enabled').notNull().default(false),
  googleAnalyticsMeasurementId: varchar('google_analytics_measurement_id', { length: 32 }),
  googleTagManagerEnabled: boolean('google_tag_manager_enabled').notNull().default(false),
  googleTagManagerContainerId: varchar('google_tag_manager_container_id', { length: 32 }),
  metaPixelEnabled: boolean('meta_pixel_enabled').notNull().default(false),
  metaPixelId: varchar('meta_pixel_id', { length: 32 }),
  customerPortalReturnUrl: text('customer_portal_return_url'),
  allowMultipleSubscriptions: boolean('allow_multiple_subscriptions').notNull().default(true),
  preventTrialMisuse: boolean('prevent_trial_misuse').notNull().default(false),
  allowSubscriptionUpdates: boolean('allow_subscription_updates').notNull().default(false),
  collectPlanChangeByPaymentLink: boolean('collect_plan_change_by_payment_link')
    .notNull()
    .default(false),
  allowImmediateCancellation: boolean('allow_immediate_cancellation').notNull().default(true),
  allowCancellationAtNextBillingDate: boolean('allow_cancellation_at_next_billing_date')
    .notNull()
    .default(true),
  allowSubscriptionPause: boolean('allow_subscription_pause').notNull().default(false),
  billUsageAtPause: boolean('bill_usage_at_pause').notNull().default(true),
  subscriptionGracePeriod: boolean('subscription_grace_period').notNull().default(false),
  timezone: varchar('timezone', { length: 64 }).notNull().default('Europe/Istanbul'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});

/** Country-specific price percentages; a missing row means the default 100%. */
export const businessPppPrices = pgTable(
  'business_ppp_prices',
  {
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    countryCode: varchar('country_code', { length: 2 }).notNull(),
    percentage: integer('percentage').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex('business_ppp_prices_business_country_idx').on(table.businessId, table.countryCode),
    index('business_ppp_prices_business_id_idx').on(table.businessId)
  ]
);

/** Explicit method overrides; methods without a row remain enabled by default. */
export const businessPaymentMethods = pgTable(
  'business_payment_methods',
  {
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    methodId: varchar('method_id', { length: 64 }).notNull(),
    enabled: boolean('enabled').notNull().default(true),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex('business_payment_methods_business_method_idx').on(
      table.businessId,
      table.methodId
    ),
    index('business_payment_methods_business_id_idx').on(table.businessId)
  ]
);

/** Email notification recipients and per-recipient event preferences for a business. */
export const businessCommunicationSettings = pgTable('business_communication_settings', {
  businessId: uuid('business_id')
    .primaryKey()
    .references(() => businesses.id, { onDelete: 'cascade' }),
  recipients: jsonb('recipients')
    .$type<Array<{ email: string; events: Record<string, boolean> }>>()
    .notNull()
    .default([]),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});

/** Recovery flow settings and editable email sequences for a business. */
export const businessRecoverySettings = pgTable('business_recovery_settings', {
  businessId: uuid('business_id')
    .primaryKey()
    .references(() => businesses.id, { onDelete: 'cascade' }),
  settings: jsonb('settings')
    .$type<RecoverySettings>()
    .notNull()
    .default({} as RecoverySettings),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});

/** Secondary customer-facing identities that share the parent business's compliance and payouts. */
export const businessBrands = pgTable(
  'business_brands',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    clerkOrgId: varchar('clerk_org_id', { length: 255 }),
    name: varchar('name', { length: 120 }).notNull(),
    supportEmail: varchar('support_email', { length: 255 }),
    description: text('description'),
    websiteUrl: text('website_url'),
    logoDataUrl: text('logo_data_url'),
    archivedAt: timestamp('archived_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    index('business_brands_business_id_idx').on(table.businessId),
    uniqueIndex('business_brands_clerk_org_id_idx').on(table.clerkOrgId)
  ]
);

/** One-time email challenges required before a primary business is archived. */
export const businessArchiveOtpChallenges = pgTable(
  'business_archive_otp_challenges',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    clerkUserId: varchar('clerk_user_id', { length: 255 }).notNull(),
    codeHash: varchar('code_hash', { length: 64 }).notNull(),
    attempts: integer('attempts').notNull().default(0),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    consumedAt: timestamp('consumed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    index('business_archive_otp_challenges_lookup_idx').on(
      table.businessId,
      table.clerkUserId,
      table.createdAt
    ),
    index('business_archive_otp_challenges_expires_at_idx').on(table.expiresAt)
  ]
);

export const businessMembers = pgTable(
  'business_members',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    clerkMembershipId: varchar('clerk_membership_id', { length: 255 }),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: text('role').notNull().default('member'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex('business_members_clerk_membership_id_idx').on(table.clerkMembershipId),
    uniqueIndex('business_members_business_user_idx').on(table.businessId, table.userId)
  ]
);

/**
 * One row per verification requirement on a business. This is the fast read
 * model for the merchant dashboard and the admin review queue.
 */
export const verificationCases = pgTable(
  'verification_cases',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    businessId: uuid('business_id')
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    type: verificationTypeEnum('type').notNull(),
    status: verificationStatusEnum('status').notNull().default('draft'),
    // Kept as a denormalized pointer so list views never need a MAX(version) subquery.
    currentSubmissionId: uuid('current_submission_id'),
    submittedAt: timestamp('submitted_at', { withTimezone: true }),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex('verification_cases_business_type_idx').on(table.businessId, table.type),
    index('verification_cases_status_submitted_at_idx').on(table.status, table.submittedAt),
    index('verification_cases_business_id_idx').on(table.businessId)
  ]
);

/**
 * Immutable versions of the product-information form. Editing after a review
 * creates a new version instead of overwriting evidence previously reviewed.
 */
export const productInformationSubmissions = pgTable(
  'product_information_submissions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    verificationCaseId: uuid('verification_case_id')
      .notNull()
      .references(() => verificationCases.id, { onDelete: 'cascade' }),
    version: integer('version').notNull(),
    status: verificationStatusEnum('status').notNull().default('draft'),
    submittedByUserId: uuid('submitted_by_user_id').references(() => users.id, {
      onDelete: 'set null'
    }),
    productDescription: text('product_description'),
    productCategory: varchar('product_category', { length: 64 }),
    fulfilmentDetails: text('fulfilment_details'),
    deliveryModel: varchar('delivery_model', { length: 64 }),
    productStage: varchar('product_stage', { length: 64 }),
    currentPaymentProvider: varchar('current_payment_provider', { length: 255 }),
    acquisitionDetails: text('acquisition_details'),
    acceptanceDocumentId: uuid('acceptance_document_id').references(() => legalDocuments.id, {
      onDelete: 'restrict'
    }),
    acceptanceConfirmedAt: timestamp('acceptance_confirmed_at', { withTimezone: true }),
    acceptanceConfirmedByUserId: uuid('acceptance_confirmed_by_user_id').references(
      () => users.id,
      {
        onDelete: 'set null'
      }
    ),
    submittedAt: timestamp('submitted_at', { withTimezone: true }),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    reviewedByUserId: uuid('reviewed_by_user_id').references(() => users.id, {
      onDelete: 'set null'
    }),
    reviewNote: text('review_note'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex('product_information_submissions_case_version_idx').on(
      table.verificationCaseId,
      table.version
    ),
    uniqueIndex('product_information_submissions_active_case_idx')
      .on(table.verificationCaseId)
      .where(sql`${table.status} in ('draft', 'pending')`),
    index('product_information_submissions_status_submitted_at_idx').on(
      table.status,
      table.submittedAt
    )
  ]
);

/**
 * Versioned identity-verification submissions. The national identity number is
 * encrypted before persistence; only a keyed blind index is usable for exact
 * duplicate checks.
 */
export const identityVerificationSubmissions = pgTable(
  'identity_verification_submissions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    verificationCaseId: uuid('verification_case_id')
      .notNull()
      .references(() => verificationCases.id, { onDelete: 'cascade' }),
    version: integer('version').notNull(),
    status: verificationStatusEnum('status').notNull().default('draft'),
    submittedByUserId: uuid('submitted_by_user_id').references(() => users.id, {
      onDelete: 'set null'
    }),
    firstName: varchar('first_name', { length: 100 }),
    lastName: varchar('last_name', { length: 100 }),
    nationalIdCiphertext: text('national_id_ciphertext'),
    nationalIdBlindIndex: varchar('national_id_blind_index', { length: 64 }),
    nationalIdLastFour: varchar('national_id_last_four', { length: 4 }),
    birthDate: date('birth_date'),
    residenceDocumentObjectKey: text('residence_document_object_key'),
    residenceDocumentContentType: varchar('residence_document_content_type', { length: 100 }),
    residenceDocumentSizeBytes: integer('residence_document_size_bytes'),
    residenceDocumentSha256: varchar('residence_document_sha256', { length: 64 }),
    residenceDocumentEncryptionKeyVersion: varchar('residence_document_encryption_key_version', {
      length: 32
    }),
    residenceDocumentEncryptionIv: varchar('residence_document_encryption_iv', { length: 32 }),
    residenceDocumentEncryptionTag: varchar('residence_document_encryption_tag', { length: 32 }),
    submittedAt: timestamp('submitted_at', { withTimezone: true }),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    reviewedByUserId: uuid('reviewed_by_user_id').references(() => users.id, {
      onDelete: 'set null'
    }),
    reviewNote: text('review_note'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex('identity_verification_submissions_case_version_idx').on(
      table.verificationCaseId,
      table.version
    ),
    uniqueIndex('identity_verification_submissions_active_case_idx')
      .on(table.verificationCaseId)
      .where(sql`${table.status} in ('draft', 'pending')`),
    index('identity_verification_submissions_status_submitted_at_idx').on(
      table.status,
      table.submittedAt
    ),
    index('identity_verification_submissions_national_id_blind_index_idx').on(
      table.nationalIdBlindIndex
    )
  ]
);

/**
 * Versioned payout-account applications. Account and contact data is kept out
 * of the business record so previously reviewed details stay auditable.
 */
export const bankVerificationSubmissions = pgTable(
  'bank_verification_submissions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    verificationCaseId: uuid('verification_case_id')
      .notNull()
      .references(() => verificationCases.id, { onDelete: 'cascade' }),
    version: integer('version').notNull(),
    status: verificationStatusEnum('status').notNull().default('draft'),
    submittedByUserId: uuid('submitted_by_user_id').references(() => users.id, {
      onDelete: 'set null'
    }),
    phoneCountryCode: varchar('phone_country_code', { length: 2 }).notNull(),
    phoneE164: varchar('phone_e164', { length: 16 }).notNull(),
    registeredAddressCountry: varchar('registered_address_country', { length: 2 })
      .notNull()
      .default('TR'),
    registeredAddressLine1: varchar('registered_address_line_1', { length: 255 }).notNull(),
    registeredAddressCity: varchar('registered_address_city', { length: 100 }).notNull(),
    registeredAddressState: varchar('registered_address_state', { length: 100 }).notNull(),
    registeredAddressPostalCode: varchar('registered_address_postal_code', {
      length: 20
    }).notNull(),
    bankAccountCountry: varchar('bank_account_country', { length: 2 }).notNull().default('TR'),
    payoutCurrency: bankPayoutCurrencyEnum('payout_currency').notNull(),
    transferMethod: bankTransferMethodEnum('transfer_method').notNull().default('local'),
    accountHolderName: varchar('account_holder_name', { length: 200 }).notNull(),
    ibanCiphertext: text('iban_ciphertext').notNull(),
    ibanBlindIndex: varchar('iban_blind_index', { length: 64 }).notNull(),
    ibanLastFour: varchar('iban_last_four', { length: 4 }).notNull(),
    swiftBicCiphertext: text('swift_bic_ciphertext'),
    bankAddressCountry: varchar('bank_address_country', { length: 2 }).notNull().default('TR'),
    bankAddressLine1: varchar('bank_address_line_1', { length: 255 }).notNull(),
    bankCity: varchar('bank_city', { length: 100 }).notNull(),
    bankState: varchar('bank_state', { length: 100 }).notNull(),
    bankPostalCode: varchar('bank_postal_code', { length: 20 }).notNull(),
    submittedAt: timestamp('submitted_at', { withTimezone: true }),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    reviewedByUserId: uuid('reviewed_by_user_id').references(() => users.id, {
      onDelete: 'set null'
    }),
    reviewNote: text('review_note'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex('bank_verification_submissions_case_version_idx').on(
      table.verificationCaseId,
      table.version
    ),
    uniqueIndex('bank_verification_submissions_active_case_idx')
      .on(table.verificationCaseId)
      .where(sql`${table.status} in ('draft', 'pending')`),
    index('bank_verification_submissions_status_submitted_at_idx').on(
      table.status,
      table.submittedAt
    ),
    index('bank_verification_submissions_iban_blind_index_idx').on(table.ibanBlindIndex)
  ]
);

/** Immutable, versioned evidence submitted by registered businesses. */
export const businessVerificationSubmissions = pgTable(
  'business_verification_submissions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    verificationCaseId: uuid('verification_case_id')
      .notNull()
      .references(() => verificationCases.id, { onDelete: 'cascade' }),
    version: integer('version').notNull(),
    status: verificationStatusEnum('status').notNull().default('draft'),
    submittedByUserId: uuid('submitted_by_user_id').references(() => users.id, {
      onDelete: 'set null'
    }),
    registeredName: varchar('registered_name', { length: 255 }).notNull(),
    registrationNumberCiphertext: text('registration_number_ciphertext').notNull(),
    registrationNumberLastFour: varchar('registration_number_last_four', { length: 4 }).notNull(),
    taxCountryCode: varchar('tax_country_code', { length: 2 }).notNull(),
    taxRegistrationNumberCiphertext: text('tax_registration_number_ciphertext').notNull(),
    taxRegistrationNumberLastFour: varchar('tax_registration_number_last_four', {
      length: 4
    }).notNull(),
    declarationConfirmedAt: timestamp('declaration_confirmed_at', { withTimezone: true }).notNull(),
    declarationConfirmedByUserId: uuid('declaration_confirmed_by_user_id').references(
      () => users.id,
      { onDelete: 'set null' }
    ),
    submittedAt: timestamp('submitted_at', { withTimezone: true }),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    reviewedByUserId: uuid('reviewed_by_user_id').references(() => users.id, {
      onDelete: 'set null'
    }),
    reviewNote: text('review_note'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex('business_verification_submissions_case_version_idx').on(
      table.verificationCaseId,
      table.version
    ),
    uniqueIndex('business_verification_submissions_active_case_idx')
      .on(table.verificationCaseId)
      .where(sql`${table.status} in ('draft', 'pending')`),
    index('business_verification_submissions_status_submitted_at_idx').on(
      table.status,
      table.submittedAt
    )
  ]
);

export const businessVerificationDirectors = pgTable(
  'business_verification_directors',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    submissionId: uuid('submission_id')
      .notNull()
      .references(() => businessVerificationSubmissions.id, { onDelete: 'cascade' }),
    fullName: varchar('full_name', { length: 200 }).notNull(),
    identityNumberCiphertext: text('identity_number_ciphertext').notNull(),
    identityNumberLastFour: varchar('identity_number_last_four', { length: 4 }).notNull(),
    role: businessVerificationDirectorRoleEnum('role').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [index('business_verification_directors_submission_id_idx').on(table.submissionId)]
);

export const businessVerificationDocuments = pgTable(
  'business_verification_documents',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    submissionId: uuid('submission_id')
      .notNull()
      .references(() => businessVerificationSubmissions.id, { onDelete: 'cascade' }),
    directorId: uuid('director_id').references(() => businessVerificationDirectors.id, {
      onDelete: 'cascade'
    }),
    type: businessVerificationDocumentTypeEnum('type').notNull(),
    objectKey: text('object_key').notNull(),
    contentType: varchar('content_type', { length: 100 }).notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    sha256: varchar('sha256', { length: 64 }).notNull(),
    encryptionKeyVersion: varchar('encryption_key_version', { length: 32 }).notNull(),
    encryptionIv: varchar('encryption_iv', { length: 32 }).notNull(),
    encryptionTag: varchar('encryption_tag', { length: 32 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    index('business_verification_documents_submission_id_idx').on(table.submissionId),
    index('business_verification_documents_director_id_idx').on(table.directorId)
  ]
);

/** Versioned legal documents make each submitted confirmation auditable. */
export const legalDocuments = pgTable(
  'legal_documents',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    key: varchar('key', { length: 128 }).notNull(),
    version: varchar('version', { length: 64 }).notNull(),
    url: text('url').notNull(),
    contentHash: varchar('content_hash', { length: 128 }).notNull(),
    publishedAt: timestamp('published_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [uniqueIndex('legal_documents_key_version_idx').on(table.key, table.version)]
);

/** Multiple product sites and social profiles are queryable independently. */
export const productInformationUrls = pgTable(
  'product_information_urls',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    submissionId: uuid('submission_id')
      .notNull()
      .references(() => productInformationSubmissions.id, { onDelete: 'cascade' }),
    type: productInformationUrlTypeEnum('type').notNull(),
    url: text('url').notNull(),
    normalizedHost: varchar('normalized_host', { length: 255 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex('product_information_urls_submission_type_url_idx').on(
      table.submissionId,
      table.type,
      table.url
    ),
    index('product_information_urls_submission_id_idx').on(table.submissionId),
    index('product_information_urls_normalized_host_idx').on(table.normalizedHost)
  ]
);

/**
 * Stores multi-select answers as indexed rows. The option code is stable and
 * localized in the UI, so language changes never alter persisted data.
 */
export const productInformationOptions = pgTable(
  'product_information_options',
  {
    submissionId: uuid('submission_id')
      .notNull()
      .references(() => productInformationSubmissions.id, { onDelete: 'cascade' }),
    group: productInformationOptionGroupEnum('group').notNull(),
    code: varchar('code', { length: 64 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    uniqueIndex('product_information_options_submission_group_code_idx').on(
      table.submissionId,
      table.group,
      table.code
    ),
    index('product_information_options_group_code_submission_idx').on(
      table.group,
      table.code,
      table.submissionId
    )
  ]
);

/** Append-only trail for merchant and future admin actions. */
export const verificationCaseEvents = pgTable(
  'verification_case_events',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    verificationCaseId: uuid('verification_case_id')
      .notNull()
      .references(() => verificationCases.id, { onDelete: 'cascade' }),
    submissionId: uuid('submission_id').references(() => productInformationSubmissions.id, {
      onDelete: 'set null'
    }),
    identitySubmissionId: uuid('identity_submission_id').references(
      () => identityVerificationSubmissions.id,
      {
        onDelete: 'set null'
      }
    ),
    bankSubmissionId: uuid('bank_submission_id').references(() => bankVerificationSubmissions.id, {
      onDelete: 'set null'
    }),
    businessSubmissionId: uuid('business_submission_id').references(
      () => businessVerificationSubmissions.id,
      { onDelete: 'set null' }
    ),
    actorUserId: uuid('actor_user_id').references(() => users.id, { onDelete: 'set null' }),
    event: verificationEventEnum('event').notNull(),
    note: text('note'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    index('verification_case_events_case_created_at_idx').on(
      table.verificationCaseId,
      table.createdAt
    ),
    index('verification_case_events_submission_id_idx').on(table.submissionId),
    index('verification_case_events_identity_submission_id_idx').on(table.identitySubmissionId),
    index('verification_case_events_bank_submission_id_idx').on(table.bankSubmissionId),
    index('verification_case_events_business_submission_id_idx').on(table.businessSubmissionId)
  ]
);
