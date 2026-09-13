-- ============================================================================
-- Hakede Dodo Merchant Full Parity
-- Supabase PostgreSQL 17+
-- Baseline: lastschema.sql (2026-09-09 clean merchant-dashboard schema)
--
-- Primary contract:
--   https://github.com/dodopayments/dodopayments-go
--   official Dodo Payments Go SDK merchant-facing API surface.
--
-- Field semantics cross-checked against the Dodo OpenAPI document that generates
-- the SDK. This migration does NOT claim to reproduce Dodo's private database.
-- "1:1" means merchant-facing persistence/derivation parity: every SDK resource
-- can be stored or deterministically rendered by Hakede without replacing the
-- existing Hakede identity/KYC/KYB/security/business baseline.
--
-- ADDITIVE BASELINE RULES
--   * existing tables are never dropped
--   * existing columns are never dropped or renamed
--   * existing identity/KYC/KYB/security data remains authoritative
--   * new commerce tables are business-scoped
--   * raw PAN/CVV are never stored
--   * transient signed URLs remain derived, not persisted as canonical truth
-- ============================================================================
begin;

do $$
begin
  if to_regclass('public.businesses') is null
     or to_regclass('public.business_members') is null
     or to_regclass('public.business_brands') is null
     or to_regclass('public.users') is null
     or to_regclass('public.verification_cases') is null then
    raise exception 'Hakede baseline lastschema is missing required merchant-dashboard tables';
  end if;

  if to_regclass('public.products') is not null
     or to_regclass('public.payments') is not null
     or to_regclass('public.subscriptions') is not null then
    raise exception 'Commerce tables already exist. Do not apply this clean-baseline migration on top of an existing commerce core.';
  end if;
end
$$;

-- ============================================================================
-- Hakede Commerce Core Expansion v2
-- Supabase PostgreSQL migration
--
-- BASELINE:
--   Existing Hakede schema is preserved (users, businesses, business_members,
--   business_brands, business_checkout_settings, verification/KYC/KYB tables,
--   security tables, etc.).
--
-- GOAL:
--   Add the commerce / MoR / public-API data model required by live.hakede.com:
--   catalog, checkout/cart snapshots, payments, subscriptions, meters/events,
--   licenses/entitlements, credits, refunds/disputes, payouts, double-entry
--   ledger, idempotency, provider inbox, merchant webhooks, reconciliation.
--
-- IMPORTANT:
--   * No DROP TABLE / destructive rewrite.
--   * Existing Clerk/KYC/KYB model remains authoritative.
--   * Money uses BIGINT minor units; metered quantities/rates use NUMERIC.
--   * Merchant supplied metadata is validated and never drives financial truth.
--   * New financial/API tables are revoked from anon/authenticated at the end.
-- ============================================================================


-- ---------------------------------------------------------------------------
-- 00. Shared helpers
-- ---------------------------------------------------------------------------

create or replace function public.hakede_public_id(prefix text)
returns text
language sql
volatile
as $$
  select prefix || '_' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 24);
$$;

create or replace function public.hakede_touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Merchant metadata rules:
--   max 50 pairs
--   key: 1..40 chars, alphanumeric / dash / underscore
--   values: string / number / boolean only
--   string value: max 500 chars
create or replace function public.hakede_metadata_valid(m jsonb)
returns boolean
language sql
immutable
parallel safe
as $$
  select
    m is not null
    and jsonb_typeof(m) = 'object'
    and (select count(*) from jsonb_each(m)) <= 50
    and not exists (
      select 1
      from jsonb_each(m) as e(k, v)
      where length(k) > 40
         or length(k) = 0
         or k !~ '^[A-Za-z0-9_-]+$'
         or jsonb_typeof(v) not in ('string', 'number', 'boolean')
         or (
           jsonb_typeof(v) = 'string'
           and length(v #>> '{}') > 500
         )
    );
$$;

-- ---------------------------------------------------------------------------
-- 01. Extend existing tenant/business primitives instead of duplicating them
-- ---------------------------------------------------------------------------

alter table public.businesses
  add column if not exists operational_status character varying(24)
    default 'onboarding' not null,
  add column if not exists risk_status character varying(24)
    default 'normal' not null,
  add column if not exists default_currency character varying(3)
    default 'TRY' not null,
  add column if not exists api_rate_limit_tier smallint
    default 0 not null;

alter table public.businesses
  add constraint businesses_operational_status_check
    check (operational_status in ('onboarding','active','restricted','suspended','closed')),
  add constraint businesses_risk_status_check
    check (risk_status in ('normal','review','high','blocked')),
  add constraint businesses_default_currency_check
    check (default_currency ~ '^[A-Z]{3}$'),
  add constraint businesses_api_rate_limit_tier_check
    check (api_rate_limit_tier between 0 and 2);

alter table public.business_brands
  add column if not exists public_id character varying(40),
  add column if not exists statement_descriptor character varying(22)
    default 'HAKEDE' not null,
  add column if not exists enabled boolean default true not null,
  add column if not exists verification_enabled boolean default true not null,
  add column if not exists verification_status character varying(16)
    default 'review' not null,
  add column if not exists reason_for_hold text,
  add column if not exists logo_object_key text,
  add column if not exists metadata jsonb default '{}'::jsonb not null;

update public.business_brands
set public_id = public.hakede_public_id('brd')
where public_id is null;

alter table public.business_brands
  alter column public_id set not null;

alter table public.business_brands
  add constraint business_brands_verification_status_check
    check (verification_status in ('review','success','fail','hold')),
  add constraint business_brands_metadata_check
    check (public.hakede_metadata_valid(metadata)),
  add constraint business_brands_id_business_unique
    unique (id, business_id);

create unique index if not exists business_brands_public_id_idx
  on public.business_brands (public_id);

create index if not exists businesses_operational_status_idx
  on public.businesses (operational_status, archived_at);

-- Public API keys belong to the existing businesses table.
create table public.business_api_keys (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('apk'),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name character varying(120) not null,
  environment character varying(8) not null default 'live',
  write_enabled boolean not null default true,
  scopes text[] not null default '{}'::text[],
  key_prefix character varying(32) not null unique,
  key_hash character varying(128) not null,
  key_last_four character varying(4),
  last_used_at timestamptz,
  expires_at timestamptz,
  revoked_at timestamptz,
  created_by_user_id uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint business_api_keys_environment_check
    check (environment in ('test','live'))
);

create index business_api_keys_business_active_idx
  on public.business_api_keys (business_id, environment, created_at desc)
  where revoked_at is null;

-- Adyen/other provider account mapping. No provider is made the domain source of truth.
create table public.business_provider_accounts (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('bpa'),
  business_id uuid not null references public.businesses(id) on delete cascade,
  provider character varying(32) not null,
  provider_legal_entity_id text,
  provider_account_holder_id text,
  provider_balance_account_id text,
  status character varying(24) not null default 'pending',
  capabilities jsonb not null default '{}'::jsonb,
  last_synced_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint business_provider_accounts_status_check
    check (status in ('pending','active','restricted','suspended','closed')),
  constraint business_provider_accounts_metadata_check
    check (public.hakede_metadata_valid(metadata)),
  unique (business_id, provider)
);

-- Operational payout destination references the approved bank-verification
-- submission; sensitive IBAN ciphertext is not duplicated here.
create table public.business_payout_accounts (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('pba'),
  business_id uuid not null references public.businesses(id) on delete cascade,
  bank_verification_submission_id uuid not null
    references public.bank_verification_submissions(id) on delete restrict,
  provider character varying(32),
  provider_transfer_instrument_id text,
  payout_currency public.bank_payout_currency not null,
  transfer_method public.bank_transfer_method not null default 'local',
  status character varying(24) not null default 'pending',
  is_default boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint business_payout_accounts_status_check
    check (status in ('pending','active','disabled','blocked')),
  constraint business_payout_accounts_metadata_check
    check (public.hakede_metadata_valid(metadata)),
  unique (business_id, bank_verification_submission_id, provider),
  unique (id, business_id)
);

create unique index business_payout_accounts_default_idx
  on public.business_payout_accounts (business_id, payout_currency)
  where is_default = true and status = 'active';

create or replace function public.hakede_validate_payout_account_submission()
returns trigger
language plpgsql
as $$
declare
  submission_status public.verification_status;
begin
  select bvs.status
  into submission_status
  from public.bank_verification_submissions bvs
  join public.verification_cases vc
    on vc.id = bvs.verification_case_id
  where bvs.id = new.bank_verification_submission_id
    and vc.business_id = new.business_id;

  if submission_status is null then
    raise exception 'bank verification submission does not belong to business';
  end if;

  if new.status = 'active' and submission_status <> 'approved'::public.verification_status then
    raise exception 'payout account cannot be active until bank verification is approved';
  end if;

  return new;
end;
$$;

create trigger business_payout_accounts_validate_submission
before insert or update of business_id, bank_verification_submission_id, status
on public.business_payout_accounts
for each row execute function public.hakede_validate_payout_account_submission();

-- ---------------------------------------------------------------------------
-- 02. Catalog: products, meters, credits and prices
-- ---------------------------------------------------------------------------

create table public.products (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('prod'),
  business_id uuid not null references public.businesses(id) on delete cascade,
  brand_id uuid,
  name character varying(255) not null,
  description text,
  product_type character varying(24) not null default 'one_time',
  status character varying(24) not null default 'draft',
  approval_status character varying(24) not null default 'pending',
  tax_category character varying(64) not null default 'digital_products',
  tax_inclusive boolean not null default false,
  pricing_mode character varying(24) not null default 'base',
  pay_what_you_want boolean not null default false,
  minimum_amount_minor bigint,
  maximum_amount_minor bigint,
  metadata jsonb not null default '{}'::jsonb,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_product_type_check
    check (product_type in ('one_time','subscription','usage','hybrid')),
  constraint products_status_check
    check (status in ('draft','active','archived')),
  constraint products_approval_status_check
    check (approval_status in ('pending','review','approved','rejected','suspended')),
  constraint products_pricing_mode_check
    check (pricing_mode in ('base','localized','adaptive')),
  constraint products_min_amount_check
    check (minimum_amount_minor is null or minimum_amount_minor >= 0),
  constraint products_max_amount_check
    check (maximum_amount_minor is null or maximum_amount_minor >= 0),
  constraint products_min_max_check
    check (
      minimum_amount_minor is null
      or maximum_amount_minor is null
      or maximum_amount_minor >= minimum_amount_minor
    ),
  constraint products_metadata_check
    check (public.hakede_metadata_valid(metadata)),
  constraint products_brand_business_fk
    foreign key (brand_id, business_id)
    references public.business_brands(id, business_id)
    on delete restrict,
  unique (id, business_id)
);

create index products_business_status_idx
  on public.products (business_id, status, approval_status, created_at desc);

create table public.meters (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('mtr'),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name character varying(255) not null,
  description text,
  event_name character varying(120) not null,
  measurement_unit character varying(64),
  aggregation_method character varying(24) not null default 'sum',
  filter_definition jsonb not null default '{}'::jsonb,
  status character varying(16) not null default 'active',
  metadata jsonb not null default '{}'::jsonb,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint meters_aggregation_method_check
    check (aggregation_method in ('sum','count','max','min','unique_count','latest')),
  constraint meters_status_check
    check (status in ('active','archived')),
  constraint meters_filter_definition_check
    check (jsonb_typeof(filter_definition) = 'object'),
  constraint meters_metadata_check
    check (public.hakede_metadata_valid(metadata)),
  unique (business_id, event_name),
  unique (id, business_id)
);

create index meters_business_status_idx
  on public.meters (business_id, status, created_at desc);

create table public.credit_entitlements (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('cent'),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name character varying(255) not null,
  unit character varying(80) not null,
  description text,
  status character varying(16) not null default 'active',
  metadata jsonb not null default '{}'::jsonb,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint credit_entitlements_status_check
    check (status in ('active','deleted')),
  constraint credit_entitlements_metadata_check
    check (public.hakede_metadata_valid(metadata)),
  unique (id, business_id)
);

create table public.product_prices (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('prc'),
  business_id uuid not null references public.businesses(id) on delete cascade,
  product_id uuid not null,
  meter_id uuid,
  credit_entitlement_id uuid,
  price_type character varying(24) not null,
  billing_scheme character varying(24) not null default 'flat',
  currency character varying(3) not null,
  amount_minor bigint,
  unit_amount_decimal numeric(30,12),
  free_threshold numeric(30,12),
  meter_units_per_credit numeric(30,12),
  billing_interval character varying(16),
  interval_count integer,
  trial_period_days integer,
  purchasing_power_parity boolean not null default false,
  is_default boolean not null default false,
  active boolean not null default true,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint product_prices_type_check
    check (price_type in ('one_time','recurring','usage')),
  constraint product_prices_scheme_check
    check (billing_scheme in ('flat','per_unit','tiered','volume')),
  constraint product_prices_currency_check
    check (currency ~ '^[A-Z]{3}$'),
  constraint product_prices_amount_check
    check (amount_minor is null or amount_minor >= 0),
  constraint product_prices_unit_amount_check
    check (unit_amount_decimal is null or unit_amount_decimal >= 0),
  constraint product_prices_free_threshold_check
    check (free_threshold is null or free_threshold >= 0),
  constraint product_prices_meter_units_per_credit_check
    check (meter_units_per_credit is null or meter_units_per_credit > 0),
  constraint product_prices_interval_check
    check (billing_interval is null or billing_interval in ('day','week','month','year')),
  constraint product_prices_interval_count_check
    check (interval_count is null or interval_count > 0),
  constraint product_prices_trial_days_check
    check (trial_period_days is null or trial_period_days >= 0),
  constraint product_prices_value_present_check
    check (
      amount_minor is not null
      or unit_amount_decimal is not null
      or billing_scheme in ('tiered','volume')
    ),
  constraint product_prices_metadata_check
    check (public.hakede_metadata_valid(metadata)),
  constraint product_prices_product_business_fk
    foreign key (product_id, business_id)
    references public.products(id, business_id)
    on delete cascade,
  constraint product_prices_meter_business_fk
    foreign key (meter_id, business_id)
    references public.meters(id, business_id)
    on delete restrict,
  constraint product_prices_credit_business_fk
    foreign key (credit_entitlement_id, business_id)
    references public.credit_entitlements(id, business_id)
    on delete restrict,
  unique (id, business_id)
);

create unique index product_prices_default_idx
  on public.product_prices (product_id, currency)
  where is_default = true and active = true;

create index product_prices_product_active_idx
  on public.product_prices (business_id, product_id, active);

create table public.price_tiers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  price_id uuid not null,
  tier_order integer not null,
  up_to numeric(30,12),
  unit_amount_decimal numeric(30,12),
  flat_amount_minor bigint,
  created_at timestamptz not null default now(),
  constraint price_tiers_order_check check (tier_order >= 0),
  constraint price_tiers_up_to_check check (up_to is null or up_to > 0),
  constraint price_tiers_unit_check check (unit_amount_decimal is null or unit_amount_decimal >= 0),
  constraint price_tiers_flat_check check (flat_amount_minor is null or flat_amount_minor >= 0),
  constraint price_tiers_price_business_fk
    foreign key (price_id, business_id)
    references public.product_prices(id, business_id)
    on delete cascade,
  unique (price_id, tier_order)
);

create table public.localized_prices (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('lpr'),
  business_id uuid not null references public.businesses(id) on delete cascade,
  price_id uuid not null,
  country_code character varying(2) not null,
  currency character varying(3) not null,
  amount_minor bigint not null,
  tax_inclusive boolean,
  active boolean not null default true,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint localized_prices_country_check
    check (country_code ~ '^[A-Z]{2}$'),
  constraint localized_prices_currency_check
    check (currency ~ '^[A-Z]{3}$'),
  constraint localized_prices_amount_check
    check (amount_minor >= 0),
  constraint localized_prices_metadata_check
    check (public.hakede_metadata_valid(metadata)),
  constraint localized_prices_price_business_fk
    foreign key (price_id, business_id)
    references public.product_prices(id, business_id)
    on delete cascade,
  unique (price_id, country_code, currency),
  unique (id, business_id)
);

create table public.product_assets (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('ast'),
  business_id uuid not null references public.businesses(id) on delete cascade,
  product_id uuid not null,
  asset_type character varying(16) not null,
  object_key text not null,
  file_name text,
  mime_type character varying(160),
  size_bytes bigint,
  checksum_sha256 character varying(64),
  sort_order integer not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint product_assets_type_check
    check (asset_type in ('image','file')),
  constraint product_assets_size_check
    check (size_bytes is null or size_bytes >= 0),
  constraint product_assets_metadata_check
    check (public.hakede_metadata_valid(metadata)),
  constraint product_assets_product_business_fk
    foreign key (product_id, business_id)
    references public.products(id, business_id)
    on delete cascade
);

create table public.product_short_links (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('psl'),
  business_id uuid not null references public.businesses(id) on delete cascade,
  product_id uuid not null,
  short_code character varying(32) not null unique,
  active boolean not null default true,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  constraint product_short_links_product_business_fk
    foreign key (product_id, business_id)
    references public.products(id, business_id)
    on delete cascade
);

-- ---------------------------------------------------------------------------
-- 03. Addons / product collections
-- ---------------------------------------------------------------------------

create table public.addons (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('adn'),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name character varying(255) not null,
  description text,
  price_minor bigint not null,
  currency character varying(3) not null,
  tax_category character varying(64) not null default 'digital_products',
  image_object_key text,
  status character varying(16) not null default 'active',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint addons_price_check check (price_minor >= 0),
  constraint addons_currency_check check (currency ~ '^[A-Z]{3}$'),
  constraint addons_status_check check (status in ('active','archived')),
  constraint addons_metadata_check check (public.hakede_metadata_valid(metadata)),
  unique (id, business_id)
);

create table public.product_addons (
  business_id uuid not null references public.businesses(id) on delete cascade,
  product_id uuid not null,
  addon_id uuid not null,
  sort_order integer not null default 0,
  required boolean not null default false,
  min_quantity integer not null default 0,
  max_quantity integer,
  created_at timestamptz not null default now(),
  constraint product_addons_min_quantity_check check (min_quantity >= 0),
  constraint product_addons_max_quantity_check
    check (max_quantity is null or max_quantity >= min_quantity),
  constraint product_addons_product_business_fk
    foreign key (product_id, business_id)
    references public.products(id, business_id)
    on delete cascade,
  constraint product_addons_addon_business_fk
    foreign key (addon_id, business_id)
    references public.addons(id, business_id)
    on delete cascade,
  primary key (product_id, addon_id)
);

create table public.product_collections (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('col'),
  business_id uuid not null references public.businesses(id) on delete cascade,
  brand_id uuid,
  name character varying(255) not null,
  description text,
  status character varying(16) not null default 'active',
  image_object_key text,
  metadata jsonb not null default '{}'::jsonb,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint product_collections_status_check
    check (status in ('active','archived')),
  constraint product_collections_metadata_check
    check (public.hakede_metadata_valid(metadata)),
  constraint product_collections_brand_business_fk
    foreign key (brand_id, business_id)
    references public.business_brands(id, business_id)
    on delete restrict,
  unique (id, business_id)
);

create table public.product_collection_groups (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('cgrp'),
  business_id uuid not null references public.businesses(id) on delete cascade,
  collection_id uuid not null,
  name character varying(255),
  description text,
  sort_order integer not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint product_collection_groups_metadata_check
    check (public.hakede_metadata_valid(metadata)),
  constraint product_collection_groups_collection_business_fk
    foreign key (collection_id, business_id)
    references public.product_collections(id, business_id)
    on delete cascade,
  unique (id, business_id)
);

create table public.product_collection_items (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  group_id uuid not null,
  product_id uuid not null,
  sort_order integer not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint product_collection_items_metadata_check
    check (public.hakede_metadata_valid(metadata)),
  constraint product_collection_items_group_business_fk
    foreign key (group_id, business_id)
    references public.product_collection_groups(id, business_id)
    on delete cascade,
  constraint product_collection_items_product_business_fk
    foreign key (product_id, business_id)
    references public.products(id, business_id)
    on delete cascade,
  unique (group_id, product_id)
);

-- ---------------------------------------------------------------------------
-- 04. Customers / portal / payment-method references / blocklist / wallets
-- ---------------------------------------------------------------------------

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('cus'),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name character varying(255) not null,
  email character varying(320) not null,
  phone_number character varying(32),
  status character varying(16) not null default 'active',
  metadata jsonb not null default '{}'::jsonb,
  blocked_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint customers_status_check
    check (status in ('active','blocked','deleted')),
  constraint customers_metadata_check
    check (public.hakede_metadata_valid(metadata)),
  unique (id, business_id)
);

create index customers_business_email_idx
  on public.customers (business_id, lower(email), created_at desc);

create table public.customer_payment_methods (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('pm'),
  business_id uuid not null references public.businesses(id) on delete cascade,
  customer_id uuid not null,
  provider character varying(32) not null,
  provider_customer_id text,
  provider_payment_method_id text not null,
  payment_method_type character varying(64),
  card_network character varying(32),
  card_last_four character varying(4),
  card_exp_month smallint,
  card_exp_year smallint,
  card_issuing_country character varying(2),
  recurring_enabled boolean not null default false,
  is_default boolean not null default false,
  status character varying(16) not null default 'active',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint customer_payment_methods_month_check
    check (card_exp_month is null or card_exp_month between 1 and 12),
  constraint customer_payment_methods_country_check
    check (card_issuing_country is null or card_issuing_country ~ '^[A-Z]{2}$'),
  constraint customer_payment_methods_status_check
    check (status in ('active','disabled','expired')),
  constraint customer_payment_methods_metadata_check
    check (public.hakede_metadata_valid(metadata)),
  constraint customer_payment_methods_customer_business_fk
    foreign key (customer_id, business_id)
    references public.customers(id, business_id)
    on delete cascade,
  unique (provider, provider_payment_method_id),
  unique (id, business_id)
);

create unique index customer_payment_methods_default_idx
  on public.customer_payment_methods (business_id, customer_id)
  where is_default = true and status = 'active';

create table public.customer_portal_sessions (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('cps'),
  business_id uuid not null references public.businesses(id) on delete cascade,
  customer_id uuid not null,
  token_hash character varying(128) not null unique,
  return_url text,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint customer_portal_sessions_customer_business_fk
    foreign key (customer_id, business_id)
    references public.customers(id, business_id)
    on delete cascade
);

create index customer_portal_sessions_expiry_idx
  on public.customer_portal_sessions (expires_at)
  where consumed_at is null;

create table public.customer_blocklist_entries (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('blk'),
  business_id uuid not null references public.businesses(id) on delete cascade,
  customer_id uuid,
  identifier_type character varying(24) not null,
  identifier_hash character varying(128) not null,
  identifier_display text,
  reason text,
  source character varying(24) not null default 'api',
  blocked_by_user_id uuid references public.users(id) on delete set null,
  blocked_at timestamptz not null default now(),
  unblocked_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  constraint customer_blocklist_identifier_type_check
    check (identifier_type in ('customer_id','email','phone','payment_method','custom')),
  constraint customer_blocklist_source_check
    check (source in ('blocklist_page','customer_page','payment_page','dispute_page','api','system')),
  constraint customer_blocklist_metadata_check
    check (public.hakede_metadata_valid(metadata)),
  unique (id, business_id),
  constraint customer_blocklist_customer_business_fk
    foreign key (customer_id, business_id)
    references public.customers(id, business_id)
    on delete restrict
);

create unique index customer_blocklist_active_identifier_idx
  on public.customer_blocklist_entries (business_id, identifier_type, identifier_hash)
  where unblocked_at is null;

create table public.customer_blocklist_notes (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  blocklist_entry_id uuid not null,
  author_user_id uuid references public.users(id) on delete set null,
  note text not null,
  created_at timestamptz not null default now(),
  constraint customer_blocklist_notes_entry_business_fk
    foreign key (blocklist_entry_id, business_id)
    references public.customer_blocklist_entries(id, business_id)
    on delete cascade
);

create table public.customer_wallets (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('wal'),
  business_id uuid not null references public.businesses(id) on delete cascade,
  customer_id uuid not null,
  currency character varying(3) not null,
  balance_minor bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint customer_wallets_currency_check
    check (currency ~ '^[A-Z]{3}$'),
  constraint customer_wallets_customer_business_fk
    foreign key (customer_id, business_id)
    references public.customers(id, business_id)
    on delete cascade,
  unique (business_id, customer_id, currency),
  unique (id, business_id)
);

create table public.customer_wallet_ledger_entries (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('wle'),
  business_id uuid not null references public.businesses(id) on delete restrict,
  wallet_id uuid not null,
  customer_id uuid not null,
  entry_type character varying(24) not null,
  amount_minor bigint not null,
  signed_amount_minor bigint not null,
  currency character varying(3) not null,
  balance_after_minor bigint,
  reference_type character varying(48),
  reference_id uuid,
  description text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint customer_wallet_ledger_entry_type_check
    check (entry_type in ('credit','debit','adjustment','refund','reversal')),
  constraint customer_wallet_ledger_amount_check
    check (amount_minor > 0),
  constraint customer_wallet_ledger_currency_check
    check (currency ~ '^[A-Z]{3}$'),
  constraint customer_wallet_ledger_metadata_check
    check (public.hakede_metadata_valid(metadata)),
  constraint customer_wallet_ledger_wallet_business_fk
    foreign key (wallet_id, business_id)
    references public.customer_wallets(id, business_id)
    on delete cascade,
  constraint customer_wallet_ledger_customer_business_fk
    foreign key (customer_id, business_id)
    references public.customers(id, business_id)
    on delete cascade
);

-- ---------------------------------------------------------------------------
-- 05. Discounts
-- ---------------------------------------------------------------------------

create table public.discounts (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('dsc'),
  business_id uuid not null references public.businesses(id) on delete cascade,
  code character varying(80),
  name character varying(255),
  discount_type character varying(16) not null,
  percentage_bps integer,
  amount_minor bigint,
  currency character varying(3),
  max_redemptions integer,
  max_redemptions_per_customer integer,
  starts_at timestamptz,
  ends_at timestamptz,
  status character varying(16) not null default 'active',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint discounts_type_check
    check (discount_type in ('percentage','fixed')),
  constraint discounts_percentage_check
    check (percentage_bps is null or percentage_bps between 1 and 10000),
  constraint discounts_amount_check
    check (amount_minor is null or amount_minor >= 0),
  constraint discounts_currency_check
    check (currency is null or currency ~ '^[A-Z]{3}$'),
  constraint discounts_max_redemptions_check
    check (max_redemptions is null or max_redemptions > 0),
  constraint discounts_max_customer_redemptions_check
    check (max_redemptions_per_customer is null or max_redemptions_per_customer > 0),
  constraint discounts_status_check
    check (status in ('active','disabled','archived')),
  constraint discounts_shape_check
    check (
      (discount_type = 'percentage' and percentage_bps is not null and amount_minor is null)
      or
      (discount_type = 'fixed' and amount_minor is not null and percentage_bps is null)
    ),
  constraint discounts_metadata_check
    check (public.hakede_metadata_valid(metadata)),
  unique (id, business_id)
);

create unique index discounts_active_code_idx
  on public.discounts (business_id, lower(code))
  where code is not null and status = 'active';

create table public.discount_products (
  business_id uuid not null references public.businesses(id) on delete cascade,
  discount_id uuid not null,
  product_id uuid not null,
  created_at timestamptz not null default now(),
  constraint discount_products_discount_business_fk
    foreign key (discount_id, business_id)
    references public.discounts(id, business_id)
    on delete cascade,
  constraint discount_products_product_business_fk
    foreign key (product_id, business_id)
    references public.products(id, business_id)
    on delete cascade,
  primary key (discount_id, product_id)
);

create table public.discount_customers (
  business_id uuid not null references public.businesses(id) on delete cascade,
  discount_id uuid not null,
  customer_id uuid not null,
  created_at timestamptz not null default now(),
  constraint discount_customers_discount_business_fk
    foreign key (discount_id, business_id)
    references public.discounts(id, business_id)
    on delete cascade,
  constraint discount_customers_customer_business_fk
    foreign key (customer_id, business_id)
    references public.customers(id, business_id)
    on delete cascade,
  primary key (discount_id, customer_id)
);

-- ---------------------------------------------------------------------------
-- 06. Checkout sessions / carts / tax snapshots
-- ---------------------------------------------------------------------------

create table public.checkout_sessions (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('cks'),
  short_code character varying(32) unique,
  business_id uuid not null references public.businesses(id) on delete restrict,
  brand_id uuid,
  product_collection_id uuid,
  customer_id uuid,

  customer_email character varying(320),
  customer_name character varying(255),
  customer_phone character varying(32),
  customer_business_name character varying(255),

  status character varying(24) not null default 'created',
  currency character varying(3) not null,

  subtotal_amount_minor bigint not null default 0,
  discount_amount_minor bigint not null default 0,
  tax_amount_minor bigint not null default 0,
  total_amount_minor bigint not null default 0,

  billing_country_code character varying(2),
  billing_city character varying(120),
  billing_state character varying(120),
  billing_street text,
  billing_zipcode character varying(32),
  tax_id text,

  tax_calculation_ref text,
  tax_country_code character varying(2),
  tax_jurisdiction text,

  allowed_payment_method_types text[],
  payment_method_id uuid,
  return_url text,
  cancel_url text,

  force_3ds boolean not null default false,
  minimal_address boolean not null default false,
  show_saved_payment_methods boolean not null default false,
  confirm_requested boolean not null default false,

  customization jsonb not null default '{}'::jsonb,
  feature_flags jsonb not null default '{}'::jsonb,
  custom_fields_definition jsonb not null default '[]'::jsonb,
  risk_snapshot jsonb not null default '{}'::jsonb,
  metadata jsonb not null default '{}'::jsonb,

  expires_at timestamptz not null,
  confirmed_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  expired_at timestamptz,
  failed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint checkout_sessions_status_check
    check (status in ('created','open','confirming','payment_pending','completed','expired','cancelled','failed')),
  constraint checkout_sessions_currency_check
    check (currency ~ '^[A-Z]{3}$'),
  constraint checkout_sessions_amounts_check
    check (
      subtotal_amount_minor >= 0
      and discount_amount_minor >= 0
      and tax_amount_minor >= 0
      and total_amount_minor >= 0
    ),
  constraint checkout_sessions_billing_country_check
    check (billing_country_code is null or billing_country_code ~ '^[A-Z]{2}$'),
  constraint checkout_sessions_tax_country_check
    check (tax_country_code is null or tax_country_code ~ '^[A-Z]{2}$'),
  constraint checkout_sessions_customization_check
    check (jsonb_typeof(customization) = 'object'),
  constraint checkout_sessions_feature_flags_check
    check (jsonb_typeof(feature_flags) = 'object'),
  constraint checkout_sessions_custom_fields_check
    check (
      jsonb_typeof(custom_fields_definition) = 'array'
      and jsonb_array_length(custom_fields_definition) <= 5
    ),
  constraint checkout_sessions_risk_snapshot_check
    check (jsonb_typeof(risk_snapshot) = 'object'),
  constraint checkout_sessions_metadata_check
    check (public.hakede_metadata_valid(metadata)),
  constraint checkout_sessions_brand_business_fk
    foreign key (brand_id, business_id)
    references public.business_brands(id, business_id)
    on delete restrict,
  constraint checkout_sessions_collection_business_fk
    foreign key (product_collection_id, business_id)
    references public.product_collections(id, business_id)
    on delete restrict,
  constraint checkout_sessions_customer_business_fk
    foreign key (customer_id, business_id)
    references public.customers(id, business_id)
    on delete restrict,
  constraint checkout_sessions_payment_method_business_fk
    foreign key (payment_method_id, business_id)
    references public.customer_payment_methods(id, business_id)
    on delete restrict,
  unique (id, business_id)
);

create index checkout_sessions_business_status_idx
  on public.checkout_sessions (business_id, status, created_at desc);

create index checkout_sessions_expiry_idx
  on public.checkout_sessions (expires_at)
  where status in ('created','open');

create index checkout_sessions_customer_idx
  on public.checkout_sessions (business_id, customer_id, created_at desc);

create table public.checkout_items (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete restrict,
  checkout_session_id uuid not null,
  product_id uuid not null,
  price_id uuid,
  quantity integer not null,

  product_name_snapshot character varying(255) not null,
  product_description_snapshot text,
  product_tax_category_snapshot character varying(64),
  unit_amount_minor_snapshot bigint not null,
  currency_snapshot character varying(3) not null,
  price_snapshot jsonb not null default '{}'::jsonb,

  subtotal_amount_minor bigint not null,
  discount_amount_minor bigint not null default 0,
  tax_amount_minor bigint not null default 0,
  total_amount_minor bigint not null,

  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),

  constraint checkout_items_quantity_check check (quantity > 0),
  constraint checkout_items_currency_check check (currency_snapshot ~ '^[A-Z]{3}$'),
  constraint checkout_items_amounts_check
    check (
      unit_amount_minor_snapshot >= 0
      and subtotal_amount_minor >= 0
      and discount_amount_minor >= 0
      and tax_amount_minor >= 0
      and total_amount_minor >= 0
    ),
  constraint checkout_items_price_snapshot_check
    check (jsonb_typeof(price_snapshot) = 'object'),
  constraint checkout_items_metadata_check
    check (public.hakede_metadata_valid(metadata)),
  constraint checkout_items_session_business_fk
    foreign key (checkout_session_id, business_id)
    references public.checkout_sessions(id, business_id)
    on delete cascade,
  constraint checkout_items_product_business_fk
    foreign key (product_id, business_id)
    references public.products(id, business_id)
    on delete restrict,
  constraint checkout_items_price_business_fk
    foreign key (price_id, business_id)
    references public.product_prices(id, business_id)
    on delete restrict,
  unique (id, business_id)
);

create index checkout_items_session_idx
  on public.checkout_items (checkout_session_id);

create table public.checkout_item_addons (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete restrict,
  checkout_item_id uuid not null,
  addon_id uuid not null,
  quantity integer not null,
  addon_name_snapshot character varying(255) not null,
  unit_amount_minor_snapshot bigint not null,
  currency_snapshot character varying(3) not null,
  subtotal_amount_minor bigint not null,
  tax_amount_minor bigint not null default 0,
  total_amount_minor bigint not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint checkout_item_addons_quantity_check check (quantity > 0),
  constraint checkout_item_addons_currency_check check (currency_snapshot ~ '^[A-Z]{3}$'),
  constraint checkout_item_addons_amounts_check
    check (
      unit_amount_minor_snapshot >= 0
      and subtotal_amount_minor >= 0
      and tax_amount_minor >= 0
      and total_amount_minor >= 0
    ),
  constraint checkout_item_addons_metadata_check
    check (public.hakede_metadata_valid(metadata)),
  constraint checkout_item_addons_item_business_fk
    foreign key (checkout_item_id, business_id)
    references public.checkout_items(id, business_id)
    on delete cascade,
  constraint checkout_item_addons_addon_business_fk
    foreign key (addon_id, business_id)
    references public.addons(id, business_id)
    on delete restrict
);

create table public.checkout_item_credit_entitlements (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete restrict,
  checkout_item_id uuid not null,
  credit_entitlement_id uuid not null,
  credits_amount numeric(30,12) not null,
  entitlement_name_snapshot character varying(255) not null,
  entitlement_unit_snapshot character varying(80) not null,
  created_at timestamptz not null default now(),
  constraint checkout_item_credit_amount_check check (credits_amount >= 0),
  constraint checkout_item_credit_item_business_fk
    foreign key (checkout_item_id, business_id)
    references public.checkout_items(id, business_id)
    on delete cascade,
  constraint checkout_item_credit_entitlement_business_fk
    foreign key (credit_entitlement_id, business_id)
    references public.credit_entitlements(id, business_id)
    on delete restrict,
  unique (checkout_item_id, credit_entitlement_id)
);

create table public.checkout_discount_applications (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete restrict,
  checkout_session_id uuid not null,
  discount_id uuid not null,
  code_snapshot character varying(80),
  amount_minor bigint not null,
  sequence_no integer not null default 0,
  created_at timestamptz not null default now(),
  constraint checkout_discount_amount_check check (amount_minor >= 0),
  constraint checkout_discount_session_business_fk
    foreign key (checkout_session_id, business_id)
    references public.checkout_sessions(id, business_id)
    on delete cascade,
  constraint checkout_discount_discount_business_fk
    foreign key (discount_id, business_id)
    references public.discounts(id, business_id)
    on delete restrict,
  unique (checkout_session_id, discount_id)
);

create table public.checkout_custom_field_responses (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete restrict,
  checkout_session_id uuid not null,
  field_key character varying(80) not null,
  field_label character varying(255),
  field_type character varying(16) not null,
  value jsonb,
  created_at timestamptz not null default now(),
  constraint checkout_custom_field_type_check
    check (field_type in ('text','number','email','url','date','dropdown','boolean')),
  constraint checkout_custom_field_session_business_fk
    foreign key (checkout_session_id, business_id)
    references public.checkout_sessions(id, business_id)
    on delete cascade,
  unique (checkout_session_id, field_key)
);

create table public.tax_calculations (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('tax'),
  business_id uuid not null references public.businesses(id) on delete restrict,
  checkout_session_id uuid,
  provider character varying(32),
  provider_calculation_id text,
  country_code character varying(2) not null,
  jurisdiction text,
  currency character varying(3) not null,
  subtotal_amount_minor bigint not null,
  tax_amount_minor bigint not null,
  total_amount_minor bigint not null,
  tax_rate numeric(12,8),
  status character varying(16) not null default 'calculated',
  input_snapshot jsonb not null default '{}'::jsonb,
  response_snapshot jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  committed_at timestamptz,
  constraint tax_calculations_country_check check (country_code ~ '^[A-Z]{2}$'),
  constraint tax_calculations_currency_check check (currency ~ '^[A-Z]{3}$'),
  constraint tax_calculations_amounts_check
    check (
      subtotal_amount_minor >= 0
      and tax_amount_minor >= 0
      and total_amount_minor >= 0
    ),
  constraint tax_calculations_status_check
    check (status in ('calculated','committed','voided','failed')),
  constraint tax_calculations_input_check
    check (jsonb_typeof(input_snapshot) = 'object'),
  constraint tax_calculations_response_check
    check (jsonb_typeof(response_snapshot) = 'object'),
  constraint tax_calculations_session_business_fk
    foreign key (checkout_session_id, business_id)
    references public.checkout_sessions(id, business_id)
    on delete restrict,
  unique (id, business_id)
);

create table public.tax_lines (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete restrict,
  tax_calculation_id uuid not null,
  checkout_item_id uuid,
  tax_type character varying(64),
  jurisdiction text,
  rate numeric(12,8),
  taxable_amount_minor bigint not null,
  tax_amount_minor bigint not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint tax_lines_amounts_check
    check (taxable_amount_minor >= 0 and tax_amount_minor >= 0),
  constraint tax_lines_calculation_business_fk
    foreign key (tax_calculation_id, business_id)
    references public.tax_calculations(id, business_id)
    on delete cascade,
  constraint tax_lines_checkout_item_business_fk
    foreign key (checkout_item_id, business_id)
    references public.checkout_items(id, business_id)
    on delete restrict
);

-- ---------------------------------------------------------------------------
-- 07. Payments / attempts / line items / invoices
-- ---------------------------------------------------------------------------

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('pay'),
  business_id uuid not null references public.businesses(id) on delete restrict,
  brand_id uuid,
  checkout_session_id uuid,
  customer_id uuid,

  provider character varying(32) not null,
  provider_payment_id text,
  provider_status text,

  status character varying(32) not null default 'created',
  total_amount_minor bigint not null,
  tax_amount_minor bigint not null default 0,
  refunded_amount_minor bigint not null default 0,
  disputed_amount_minor bigint not null default 0,
  processor_fee_amount_minor bigint not null default 0,
  platform_revenue_amount_minor bigint not null default 0,
  supplier_payable_amount_minor bigint not null default 0,
  currency character varying(3) not null,

  settlement_amount_minor bigint,
  settlement_currency character varying(3),

  payment_method character varying(64),
  payment_method_type character varying(64),
  provider_payment_method_id text,
  card_holder_name text,
  card_network character varying(32),
  card_type character varying(32),
  card_last_four character varying(4),
  card_issuing_country character varying(2),

  failure_code character varying(128),
  failure_class character varying(16),
  failure_retryable boolean,
  failure_message text,
  retry_attempt integer not null default 0,

  metadata jsonb not null default '{}'::jsonb,

  succeeded_at timestamptz,
  failed_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint payments_status_check
    check (status in ('created','requires_payment_method','requires_action','processing','succeeded','failed','cancelled')),
  constraint payments_amounts_check
    check (
      total_amount_minor >= 0
      and tax_amount_minor >= 0
      and refunded_amount_minor >= 0
      and disputed_amount_minor >= 0
      and processor_fee_amount_minor >= 0
      and platform_revenue_amount_minor >= 0
      and supplier_payable_amount_minor >= 0
    ),
  constraint payments_currency_check
    check (currency ~ '^[A-Z]{3}$'),
  constraint payments_settlement_currency_check
    check (settlement_currency is null or settlement_currency ~ '^[A-Z]{3}$'),
  constraint payments_card_country_check
    check (card_issuing_country is null or card_issuing_country ~ '^[A-Z]{2}$'),
  constraint payments_failure_class_check
    check (failure_class is null or failure_class in ('soft','hard','system','unknown')),
  constraint payments_retry_attempt_check
    check (retry_attempt >= 0),
  constraint payments_metadata_check
    check (public.hakede_metadata_valid(metadata)),
  constraint payments_brand_business_fk
    foreign key (brand_id, business_id)
    references public.business_brands(id, business_id)
    on delete restrict,
  constraint payments_checkout_business_fk
    foreign key (checkout_session_id, business_id)
    references public.checkout_sessions(id, business_id)
    on delete restrict,
  constraint payments_customer_business_fk
    foreign key (customer_id, business_id)
    references public.customers(id, business_id)
    on delete restrict,
  unique (id, business_id)
);

create unique index payments_provider_payment_idx
  on public.payments (provider, provider_payment_id)
  where provider_payment_id is not null;

create index payments_business_status_idx
  on public.payments (business_id, status, created_at desc);

create index payments_customer_idx
  on public.payments (business_id, customer_id, created_at desc);

create table public.payment_attempts (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('pat'),
  business_id uuid not null references public.businesses(id) on delete restrict,
  payment_id uuid not null,
  attempt_number integer not null,
  provider character varying(32) not null,
  provider_attempt_id text,
  provider_idempotency_key text,
  status character varying(24) not null,
  requires_action boolean not null default false,
  action_type character varying(64),
  action_data jsonb,
  provider_reference_data jsonb not null default '{}'::jsonb,
  failure_code character varying(128),
  failure_class character varying(16),
  retryable boolean,
  failure_message text,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  constraint payment_attempts_attempt_check check (attempt_number > 0),
  constraint payment_attempts_status_check
    check (status in ('created','processing','requires_action','succeeded','failed','unknown')),
  constraint payment_attempts_failure_class_check
    check (failure_class is null or failure_class in ('soft','hard','system','unknown')),
  constraint payment_attempts_reference_data_check
    check (jsonb_typeof(provider_reference_data) = 'object'),
  constraint payment_attempts_payment_business_fk
    foreign key (payment_id, business_id)
    references public.payments(id, business_id)
    on delete cascade,
  unique (payment_id, attempt_number)
);

create table public.payment_line_items (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete restrict,
  payment_id uuid not null,
  checkout_item_id uuid,
  product_id uuid,
  addon_id uuid,
  item_type character varying(24) not null,
  name_snapshot character varying(255) not null,
  quantity numeric(30,12) not null default 1,
  unit_amount_minor bigint not null,
  subtotal_amount_minor bigint not null,
  discount_amount_minor bigint not null default 0,
  tax_amount_minor bigint not null default 0,
  total_amount_minor bigint not null,
  currency character varying(3) not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint payment_line_items_type_check
    check (item_type in ('product','addon','credit','adjustment')),
  constraint payment_line_items_quantity_check check (quantity > 0),
  constraint payment_line_items_amounts_check
    check (
      unit_amount_minor >= 0
      and subtotal_amount_minor >= 0
      and discount_amount_minor >= 0
      and tax_amount_minor >= 0
      and total_amount_minor >= 0
    ),
  constraint payment_line_items_currency_check check (currency ~ '^[A-Z]{3}$'),
  constraint payment_line_items_metadata_check check (public.hakede_metadata_valid(metadata)),
  constraint payment_line_items_checkout_business_fk
    foreign key (checkout_item_id, business_id)
    references public.checkout_items(id, business_id)
    on delete restrict,
  constraint payment_line_items_product_business_fk
    foreign key (product_id, business_id)
    references public.products(id, business_id)
    on delete restrict,
  constraint payment_line_items_addon_business_fk
    foreign key (addon_id, business_id)
    references public.addons(id, business_id)
    on delete restrict,
  constraint payment_line_items_payment_business_fk
    foreign key (payment_id, business_id)
    references public.payments(id, business_id)
    on delete cascade
);

create table public.payment_fee_components (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete restrict,
  payment_id uuid not null,
  fee_type character varying(40) not null,
  provider character varying(32),
  amount_minor bigint not null,
  currency character varying(3) not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint payment_fee_components_amount_check check (amount_minor >= 0),
  constraint payment_fee_components_currency_check check (currency ~ '^[A-Z]{3}$'),
  constraint payment_fee_components_payment_business_fk
    foreign key (payment_id, business_id)
    references public.payments(id, business_id)
    on delete cascade
);

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('inv'),
  business_id uuid not null references public.businesses(id) on delete restrict,
  customer_id uuid,
  payment_id uuid,
  provider character varying(32),
  provider_invoice_id text,
  invoice_number character varying(120),
  status character varying(16) not null default 'draft',
  currency character varying(3) not null,
  subtotal_amount_minor bigint not null default 0,
  discount_amount_minor bigint not null default 0,
  tax_amount_minor bigint not null default 0,
  total_amount_minor bigint not null default 0,
  billing_snapshot jsonb not null default '{}'::jsonb,
  tax_snapshot jsonb not null default '{}'::jsonb,
  pdf_object_key text,
  issued_at timestamptz,
  paid_at timestamptz,
  voided_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint invoices_status_check
    check (status in ('draft','issued','paid','voided','refunded')),
  constraint invoices_currency_check check (currency ~ '^[A-Z]{3}$'),
  constraint invoices_amounts_check
    check (
      subtotal_amount_minor >= 0
      and discount_amount_minor >= 0
      and tax_amount_minor >= 0
      and total_amount_minor >= 0
    ),
  constraint invoices_billing_snapshot_check check (jsonb_typeof(billing_snapshot) = 'object'),
  constraint invoices_tax_snapshot_check check (jsonb_typeof(tax_snapshot) = 'object'),
  constraint invoices_metadata_check check (public.hakede_metadata_valid(metadata)),
  constraint invoices_customer_business_fk
    foreign key (customer_id, business_id)
    references public.customers(id, business_id)
    on delete restrict,
  constraint invoices_payment_business_fk
    foreign key (payment_id, business_id)
    references public.payments(id, business_id)
    on delete restrict,
  unique (id, business_id)
);

create unique index invoices_business_number_idx
  on public.invoices (business_id, invoice_number)
  where invoice_number is not null;

-- ---------------------------------------------------------------------------
-- 08. Refunds / disputes
-- ---------------------------------------------------------------------------

create table public.refunds (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('ref'),
  business_id uuid not null references public.businesses(id) on delete restrict,
  payment_id uuid not null,
  provider character varying(32) not null,
  provider_refund_id text,
  status character varying(24) not null default 'pending',
  amount_minor bigint not null,
  currency character varying(3) not null,
  reason text,
  failure_code character varying(128),
  failure_message text,
  receipt_object_key text,
  metadata jsonb not null default '{}'::jsonb,
  requested_at timestamptz not null default now(),
  succeeded_at timestamptz,
  failed_at timestamptz,
  updated_at timestamptz not null default now(),
  constraint refunds_status_check
    check (status in ('pending','processing','succeeded','failed','cancelled')),
  constraint refunds_amount_check check (amount_minor > 0),
  constraint refunds_currency_check check (currency ~ '^[A-Z]{3}$'),
  constraint refunds_metadata_check check (public.hakede_metadata_valid(metadata)),
  constraint refunds_payment_business_fk
    foreign key (payment_id, business_id)
    references public.payments(id, business_id)
    on delete restrict,
  unique (id, business_id)
);

create unique index refunds_provider_refund_idx
  on public.refunds (provider, provider_refund_id)
  where provider_refund_id is not null;

create index refunds_payment_idx
  on public.refunds (business_id, payment_id, requested_at desc);

create table public.disputes (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('dsp'),
  business_id uuid not null references public.businesses(id) on delete restrict,
  payment_id uuid not null,
  provider character varying(32) not null,
  provider_dispute_id text,
  stage character varying(32) not null default 'dispute',
  status character varying(32) not null,
  reason character varying(128),
  amount_minor bigint not null,
  currency character varying(3) not null,
  is_resolved_by_rdr boolean,
  evidence_due_at timestamptz,
  remarks text,
  metadata jsonb not null default '{}'::jsonb,
  opened_at timestamptz not null default now(),
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint disputes_status_check
    check (status in ('opened','needs_response','under_review','won','lost','expired','closed')),
  constraint disputes_amount_check check (amount_minor > 0),
  constraint disputes_currency_check check (currency ~ '^[A-Z]{3}$'),
  constraint disputes_metadata_check check (public.hakede_metadata_valid(metadata)),
  constraint disputes_payment_business_fk
    foreign key (payment_id, business_id)
    references public.payments(id, business_id)
    on delete restrict,
  unique (id, business_id)
);

create unique index disputes_provider_dispute_idx
  on public.disputes (provider, provider_dispute_id)
  where provider_dispute_id is not null;

create index disputes_payment_idx
  on public.disputes (business_id, payment_id, opened_at desc);

-- ---------------------------------------------------------------------------
-- 09. Subscriptions / plan changes / on-demand charges
-- ---------------------------------------------------------------------------

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('sub'),
  business_id uuid not null references public.businesses(id) on delete restrict,
  customer_id uuid not null,
  provider character varying(32),
  provider_subscription_id text,
  payment_method_id uuid,
  status character varying(24) not null default 'pending',
  currency character varying(3) not null,
  billing_interval character varying(16),
  interval_count integer,
  trial_start_at timestamptz,
  trial_end_at timestamptz,
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  cancelled_at timestamptz,
  ended_at timestamptz,
  next_billing_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint subscriptions_status_check
    check (status in ('pending','trialing','active','past_due','paused','cancelled','expired')),
  constraint subscriptions_currency_check check (currency ~ '^[A-Z]{3}$'),
  constraint subscriptions_interval_check
    check (billing_interval is null or billing_interval in ('day','week','month','year')),
  constraint subscriptions_interval_count_check
    check (interval_count is null or interval_count > 0),
  constraint subscriptions_metadata_check
    check (public.hakede_metadata_valid(metadata)),
  constraint subscriptions_customer_business_fk
    foreign key (customer_id, business_id)
    references public.customers(id, business_id)
    on delete restrict,
  constraint subscriptions_payment_method_business_fk
    foreign key (payment_method_id, business_id)
    references public.customer_payment_methods(id, business_id)
    on delete restrict,
  unique (id, business_id)
);

create unique index subscriptions_provider_subscription_idx
  on public.subscriptions (provider, provider_subscription_id)
  where provider_subscription_id is not null;

create index subscriptions_customer_idx
  on public.subscriptions (business_id, customer_id, created_at desc);

create table public.subscription_items (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete restrict,
  subscription_id uuid not null,
  product_id uuid not null,
  price_id uuid not null,
  meter_id uuid,
  quantity integer not null default 1,
  unit_amount_minor bigint,
  currency character varying(3) not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint subscription_items_quantity_check check (quantity > 0),
  constraint subscription_items_amount_check check (unit_amount_minor is null or unit_amount_minor >= 0),
  constraint subscription_items_currency_check check (currency ~ '^[A-Z]{3}$'),
  constraint subscription_items_metadata_check check (public.hakede_metadata_valid(metadata)),
  constraint subscription_items_subscription_business_fk
    foreign key (subscription_id, business_id)
    references public.subscriptions(id, business_id)
    on delete cascade,
  constraint subscription_items_product_business_fk
    foreign key (product_id, business_id)
    references public.products(id, business_id)
    on delete restrict,
  constraint subscription_items_price_business_fk
    foreign key (price_id, business_id)
    references public.product_prices(id, business_id)
    on delete restrict,
  constraint subscription_items_meter_business_fk
    foreign key (meter_id, business_id)
    references public.meters(id, business_id)
    on delete restrict
);

create table public.subscription_changes (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('sch'),
  business_id uuid not null references public.businesses(id) on delete restrict,
  subscription_id uuid not null,
  change_type character varying(24) not null,
  status character varying(16) not null default 'pending',
  requested_payload jsonb not null default '{}'::jsonb,
  preview_payload jsonb,
  effective_at timestamptz,
  applied_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint subscription_changes_type_check
    check (change_type in ('change_plan','cancel','resume','pause','payment_method')),
  constraint subscription_changes_status_check
    check (status in ('preview','pending','applied','cancelled','failed')),
  constraint subscription_changes_metadata_check
    check (public.hakede_metadata_valid(metadata)),
  constraint subscription_changes_subscription_business_fk
    foreign key (subscription_id, business_id)
    references public.subscriptions(id, business_id)
    on delete cascade
);

create table public.subscription_charges (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('chg'),
  business_id uuid not null references public.businesses(id) on delete restrict,
  subscription_id uuid not null,
  payment_id uuid,
  status character varying(24) not null default 'pending',
  amount_minor bigint not null,
  currency character varying(3) not null,
  reason text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  constraint subscription_charges_status_check
    check (status in ('pending','processing','succeeded','failed','cancelled')),
  constraint subscription_charges_amount_check check (amount_minor > 0),
  constraint subscription_charges_currency_check check (currency ~ '^[A-Z]{3}$'),
  constraint subscription_charges_metadata_check
    check (public.hakede_metadata_valid(metadata)),
  constraint subscription_charges_subscription_business_fk
    foreign key (subscription_id, business_id)
    references public.subscriptions(id, business_id)
    on delete cascade,
  constraint subscription_charges_payment_business_fk
    foreign key (payment_id, business_id)
    references public.payments(id, business_id)
    on delete restrict
);

-- ---------------------------------------------------------------------------
-- 10. Usage events and meter matches
-- ---------------------------------------------------------------------------

create table public.usage_events (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('evt'),
  business_id uuid not null references public.businesses(id) on delete restrict,
  external_event_id character varying(160) not null,
  customer_id uuid,
  subscription_id uuid,
  event_name character varying(120) not null,
  quantity numeric(30,12) not null default 1,
  properties jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null,
  ingested_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb,
  constraint usage_events_quantity_check check (quantity >= 0),
  constraint usage_events_properties_check check (jsonb_typeof(properties) = 'object'),
  constraint usage_events_metadata_check check (public.hakede_metadata_valid(metadata)),
  constraint usage_events_customer_business_fk
    foreign key (customer_id, business_id)
    references public.customers(id, business_id)
    on delete restrict,
  constraint usage_events_subscription_business_fk
    foreign key (subscription_id, business_id)
    references public.subscriptions(id, business_id)
    on delete restrict,
  unique (business_id, external_event_id),
  unique (id, business_id)
);

create index usage_events_name_time_idx
  on public.usage_events (business_id, event_name, occurred_at desc);

create index usage_events_customer_time_idx
  on public.usage_events (business_id, customer_id, occurred_at desc);

-- One raw usage event can match multiple meters.
create table public.meter_usage_records (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete restrict,
  usage_event_id uuid not null,
  meter_id uuid not null,
  measured_quantity numeric(30,12) not null,
  match_details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint meter_usage_records_quantity_check check (measured_quantity >= 0),
  constraint meter_usage_records_details_check check (jsonb_typeof(match_details) = 'object'),
  constraint meter_usage_records_event_business_fk
    foreign key (usage_event_id, business_id)
    references public.usage_events(id, business_id)
    on delete cascade,
  constraint meter_usage_records_meter_business_fk
    foreign key (meter_id, business_id)
    references public.meters(id, business_id)
    on delete restrict,
  unique (usage_event_id, meter_id)
);

create index meter_usage_records_meter_time_idx
  on public.meter_usage_records (business_id, meter_id, created_at desc);

-- ---------------------------------------------------------------------------
-- 11. Entitlements / product delivery / license keys
-- ---------------------------------------------------------------------------

create table public.entitlements (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('ent'),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name character varying(255) not null,
  description text,
  entitlement_type character varying(24) not null,
  status character varying(16) not null default 'active',
  configuration jsonb not null default '{}'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint entitlements_type_check
    check (entitlement_type in ('license_key','file','url','feature','github','custom')),
  constraint entitlements_status_check
    check (status in ('active','archived')),
  constraint entitlements_configuration_check
    check (jsonb_typeof(configuration) = 'object'),
  constraint entitlements_metadata_check
    check (public.hakede_metadata_valid(metadata)),
  unique (id, business_id)
);

create table public.product_entitlements (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  product_id uuid not null,
  entitlement_id uuid not null,
  sort_order integer not null default 0,
  configuration_override jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint product_entitlements_override_check
    check (jsonb_typeof(configuration_override) = 'object'),
  constraint product_entitlements_product_business_fk
    foreign key (product_id, business_id)
    references public.products(id, business_id)
    on delete cascade,
  constraint product_entitlements_entitlement_business_fk
    foreign key (entitlement_id, business_id)
    references public.entitlements(id, business_id)
    on delete cascade,
  unique (product_id, entitlement_id)
);

create table public.entitlement_files (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('efile'),
  business_id uuid not null references public.businesses(id) on delete cascade,
  entitlement_id uuid not null,
  object_key text not null,
  file_name text not null,
  mime_type character varying(160),
  size_bytes bigint,
  checksum_sha256 character varying(64),
  encryption_key_version character varying(32),
  encryption_iv character varying(64),
  encryption_tag character varying(64),
  status character varying(16) not null default 'active',
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint entitlement_files_size_check check (size_bytes is null or size_bytes >= 0),
  constraint entitlement_files_status_check check (status in ('active','deleted')),
  constraint entitlement_files_entitlement_business_fk
    foreign key (entitlement_id, business_id)
    references public.entitlements(id, business_id)
    on delete cascade
);

create table public.entitlement_grants (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('grt'),
  business_id uuid not null references public.businesses(id) on delete restrict,
  entitlement_id uuid not null,
  customer_id uuid not null,
  product_id uuid,
  payment_id uuid,
  subscription_id uuid,
  status character varying(16) not null default 'active',
  granted_at timestamptz not null default now(),
  expires_at timestamptz,
  revoked_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  constraint entitlement_grants_status_check
    check (status in ('active','revoked','expired')),
  constraint entitlement_grants_metadata_check
    check (public.hakede_metadata_valid(metadata)),
  constraint entitlement_grants_entitlement_business_fk
    foreign key (entitlement_id, business_id)
    references public.entitlements(id, business_id)
    on delete restrict,
  constraint entitlement_grants_customer_business_fk
    foreign key (customer_id, business_id)
    references public.customers(id, business_id)
    on delete restrict,
  constraint entitlement_grants_product_business_fk
    foreign key (product_id, business_id)
    references public.products(id, business_id)
    on delete restrict,
  constraint entitlement_grants_payment_business_fk
    foreign key (payment_id, business_id)
    references public.payments(id, business_id)
    on delete restrict,
  constraint entitlement_grants_subscription_business_fk
    foreign key (subscription_id, business_id)
    references public.subscriptions(id, business_id)
    on delete restrict,
  unique (id, business_id)
);

create index entitlement_grants_customer_idx
  on public.entitlement_grants (business_id, customer_id, status);

create table public.license_keys (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('lic'),
  business_id uuid not null references public.businesses(id) on delete restrict,
  entitlement_grant_id uuid,
  entitlement_id uuid,
  customer_id uuid not null,
  product_id uuid,
  subscription_id uuid,
  source character varying(16) not null default 'auto',
  status character varying(16) not null default 'active',
  key_ciphertext text not null,
  key_hash character varying(128) not null,
  key_last_four character varying(4),
  encryption_key_version character varying(32) not null,
  encryption_iv character varying(64) not null,
  encryption_tag character varying(64) not null,
  activation_limit integer not null default 1,
  activation_count integer not null default 0,
  activation_message text,
  expires_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint license_keys_source_check
    check (source in ('auto','manual','imported')),
  constraint license_keys_status_check
    check (status in ('active','disabled','expired','revoked')),
  constraint license_keys_activation_limit_check
    check (activation_limit >= 0),
  constraint license_keys_activation_count_check
    check (activation_count >= 0),
  constraint license_keys_metadata_check
    check (public.hakede_metadata_valid(metadata)),
  constraint license_keys_grant_business_fk
    foreign key (entitlement_grant_id, business_id)
    references public.entitlement_grants(id, business_id)
    on delete restrict,
  constraint license_keys_entitlement_business_fk
    foreign key (entitlement_id, business_id)
    references public.entitlements(id, business_id)
    on delete restrict,
  constraint license_keys_customer_business_fk
    foreign key (customer_id, business_id)
    references public.customers(id, business_id)
    on delete restrict,
  constraint license_keys_product_business_fk
    foreign key (product_id, business_id)
    references public.products(id, business_id)
    on delete restrict,
  constraint license_keys_subscription_business_fk
    foreign key (subscription_id, business_id)
    references public.subscriptions(id, business_id)
    on delete restrict,
  unique (id, business_id)
);

create unique index license_keys_business_hash_idx
  on public.license_keys (business_id, key_hash);

create index license_keys_customer_idx
  on public.license_keys (business_id, customer_id, created_at desc);

create table public.license_key_instances (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('lin'),
  business_id uuid not null references public.businesses(id) on delete restrict,
  license_key_id uuid not null,
  instance_name character varying(255),
  fingerprint_hash character varying(128),
  status character varying(16) not null default 'active',
  metadata jsonb not null default '{}'::jsonb,
  activated_at timestamptz not null default now(),
  deactivated_at timestamptz,
  updated_at timestamptz not null default now(),
  constraint license_key_instances_status_check
    check (status in ('active','deactivated')),
  constraint license_key_instances_metadata_check
    check (public.hakede_metadata_valid(metadata)),
  constraint license_key_instances_license_business_fk
    foreign key (license_key_id, business_id)
    references public.license_keys(id, business_id)
    on delete cascade,
  unique (id, business_id)
);

create table public.license_key_events (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete restrict,
  license_key_id uuid not null,
  license_key_instance_id uuid,
  event_type character varying(24) not null,
  success boolean not null,
  reason text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint license_key_events_type_check
    check (event_type in ('created','validated','activated','deactivated','updated','revoked','expired')),
  constraint license_key_events_metadata_check
    check (public.hakede_metadata_valid(metadata)),
  constraint license_key_events_license_business_fk
    foreign key (license_key_id, business_id)
    references public.license_keys(id, business_id)
    on delete cascade,
  constraint license_key_events_instance_business_fk
    foreign key (license_key_instance_id, business_id)
    references public.license_key_instances(id, business_id)
    on delete restrict
);

-- ---------------------------------------------------------------------------
-- 12. Credit entitlement mappings / balances / grants / ledger
-- ---------------------------------------------------------------------------

create table public.product_credit_entitlements (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  product_id uuid not null,
  credit_entitlement_id uuid not null,
  credits_amount numeric(30,12) not null,
  currency character varying(3),
  expires_after_days integer,
  rollover_enabled boolean not null default false,
  max_rollover_count integer,
  overage_enabled boolean not null default false,
  overage_behavior character varying(32),
  proration_behavior character varying(32),
  low_balance_threshold_percent integer,
  trial_credits_expire_after_trial boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint product_credit_amount_check check (credits_amount >= 0),
  constraint product_credit_currency_check check (currency is null or currency ~ '^[A-Z]{3}$'),
  constraint product_credit_expiry_check check (expires_after_days is null or expires_after_days >= 0),
  constraint product_credit_rollover_check check (max_rollover_count is null or max_rollover_count >= 0),
  constraint product_credit_low_balance_check
    check (low_balance_threshold_percent is null or low_balance_threshold_percent between 0 and 100),
  constraint product_credit_metadata_check check (public.hakede_metadata_valid(metadata)),
  constraint product_credit_product_business_fk
    foreign key (product_id, business_id)
    references public.products(id, business_id)
    on delete cascade,
  constraint product_credit_entitlement_business_fk
    foreign key (credit_entitlement_id, business_id)
    references public.credit_entitlements(id, business_id)
    on delete cascade,
  unique (product_id, credit_entitlement_id)
);

create table public.credit_balances (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('cbal'),
  business_id uuid not null references public.businesses(id) on delete restrict,
  customer_id uuid not null,
  credit_entitlement_id uuid not null,
  balance numeric(30,12) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint credit_balances_customer_business_fk
    foreign key (customer_id, business_id)
    references public.customers(id, business_id)
    on delete restrict,
  constraint credit_balances_entitlement_business_fk
    foreign key (credit_entitlement_id, business_id)
    references public.credit_entitlements(id, business_id)
    on delete restrict,
  unique (business_id, customer_id, credit_entitlement_id),
  unique (id, business_id)
);

create table public.credit_grants (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('cgr'),
  business_id uuid not null references public.businesses(id) on delete restrict,
  customer_id uuid not null,
  credit_entitlement_id uuid not null,
  product_id uuid,
  payment_id uuid,
  subscription_id uuid,
  amount numeric(30,12) not null,
  remaining_amount numeric(30,12) not null,
  status character varying(16) not null default 'active',
  granted_at timestamptz not null default now(),
  expires_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  constraint credit_grants_amount_check check (amount >= 0 and remaining_amount >= 0),
  constraint credit_grants_remaining_check check (remaining_amount <= amount),
  constraint credit_grants_status_check
    check (status in ('active','exhausted','expired','revoked')),
  constraint credit_grants_metadata_check check (public.hakede_metadata_valid(metadata)),
  constraint credit_grants_customer_business_fk
    foreign key (customer_id, business_id)
    references public.customers(id, business_id)
    on delete restrict,
  constraint credit_grants_entitlement_business_fk
    foreign key (credit_entitlement_id, business_id)
    references public.credit_entitlements(id, business_id)
    on delete restrict,
  constraint credit_grants_product_business_fk
    foreign key (product_id, business_id)
    references public.products(id, business_id)
    on delete restrict,
  constraint credit_grants_payment_business_fk
    foreign key (payment_id, business_id)
    references public.payments(id, business_id)
    on delete restrict,
  constraint credit_grants_subscription_business_fk
    foreign key (subscription_id, business_id)
    references public.subscriptions(id, business_id)
    on delete restrict,
  unique (id, business_id)
);

create table public.credit_ledger_entries (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('cle'),
  business_id uuid not null references public.businesses(id) on delete restrict,
  customer_id uuid not null,
  credit_entitlement_id uuid not null,
  credit_balance_id uuid not null,
  entry_type character varying(24) not null,
  amount numeric(30,12) not null,
  balance_after numeric(30,12),
  grant_id uuid,
  usage_event_id uuid,
  reference_type character varying(48),
  reference_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint credit_ledger_entry_type_check
    check (entry_type in ('grant','usage','adjustment','expiration','reversal','overage')),
  constraint credit_ledger_metadata_check
    check (public.hakede_metadata_valid(metadata)),
  constraint credit_ledger_customer_business_fk
    foreign key (customer_id, business_id)
    references public.customers(id, business_id)
    on delete restrict,
  constraint credit_ledger_entitlement_business_fk
    foreign key (credit_entitlement_id, business_id)
    references public.credit_entitlements(id, business_id)
    on delete restrict,
  constraint credit_ledger_balance_business_fk
    foreign key (credit_balance_id, business_id)
    references public.credit_balances(id, business_id)
    on delete restrict,
  constraint credit_ledger_grant_business_fk
    foreign key (grant_id, business_id)
    references public.credit_grants(id, business_id)
    on delete restrict,
  constraint credit_ledger_usage_event_business_fk
    foreign key (usage_event_id, business_id)
    references public.usage_events(id, business_id)
    on delete restrict
);

create index credit_ledger_customer_idx
  on public.credit_ledger_entries (business_id, customer_id, credit_entitlement_id, created_at desc);

-- ---------------------------------------------------------------------------
-- 13. Discount redemption history (after checkout/payment exists)
-- ---------------------------------------------------------------------------

create table public.discount_redemptions (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('drd'),
  business_id uuid not null references public.businesses(id) on delete restrict,
  discount_id uuid not null,
  customer_id uuid,
  checkout_session_id uuid,
  payment_id uuid,
  amount_minor bigint not null,
  currency character varying(3) not null,
  status character varying(16) not null default 'applied',
  redeemed_at timestamptz not null default now(),
  reversed_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  constraint discount_redemptions_amount_check check (amount_minor >= 0),
  constraint discount_redemptions_currency_check check (currency ~ '^[A-Z]{3}$'),
  constraint discount_redemptions_status_check check (status in ('applied','reversed')),
  constraint discount_redemptions_metadata_check check (public.hakede_metadata_valid(metadata)),
  constraint discount_redemptions_discount_business_fk
    foreign key (discount_id, business_id)
    references public.discounts(id, business_id)
    on delete restrict,
  constraint discount_redemptions_customer_business_fk
    foreign key (customer_id, business_id)
    references public.customers(id, business_id)
    on delete restrict,
  constraint discount_redemptions_checkout_business_fk
    foreign key (checkout_session_id, business_id)
    references public.checkout_sessions(id, business_id)
    on delete restrict,
  constraint discount_redemptions_payment_business_fk
    foreign key (payment_id, business_id)
    references public.payments(id, business_id)
    on delete restrict
);

-- ---------------------------------------------------------------------------
-- 14. Double-entry MoR ledger
-- ---------------------------------------------------------------------------

create table public.ledger_accounts (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('lac'),
  business_id uuid references public.businesses(id) on delete restrict,
  code character varying(80) not null,
  name character varying(255) not null,
  account_type character varying(16) not null,
  normal_balance character varying(8) not null,
  currency character varying(3) not null,
  status character varying(16) not null default 'active',
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ledger_accounts_type_check
    check (account_type in ('asset','liability','revenue','expense','equity')),
  constraint ledger_accounts_normal_balance_check
    check (normal_balance in ('debit','credit')),
  constraint ledger_accounts_currency_check check (currency ~ '^[A-Z]{3}$'),
  constraint ledger_accounts_status_check check (status in ('active','closed')),
  unique (id, currency)
);

create unique index ledger_accounts_scope_code_currency_idx
  on public.ledger_accounts (
    coalesce(business_id, '00000000-0000-0000-0000-000000000000'::uuid),
    code,
    currency
  );

create table public.ledger_transactions (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('txn'),
  business_id uuid references public.businesses(id) on delete restrict,
  event_type character varying(80) not null,
  reference_type character varying(64),
  reference_id uuid,
  idempotency_key character varying(200),
  description text,
  status character varying(16) not null default 'draft',
  reverses_transaction_id uuid references public.ledger_transactions(id) on delete restrict,
  details jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now(),
  posted_at timestamptz,
  created_at timestamptz not null default now(),
  constraint ledger_transactions_status_check
    check (status in ('draft','posted','voided'))
);

create unique index ledger_transactions_idempotency_idx
  on public.ledger_transactions (
    coalesce(business_id, '00000000-0000-0000-0000-000000000000'::uuid),
    idempotency_key
  )
  where idempotency_key is not null;

create table public.ledger_entries (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.ledger_transactions(id) on delete cascade,
  account_id uuid not null,
  direction character varying(8) not null,
  amount_minor bigint not null,
  currency character varying(3) not null,
  memo text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint ledger_entries_direction_check check (direction in ('debit','credit')),
  constraint ledger_entries_amount_check check (amount_minor > 0),
  constraint ledger_entries_currency_check check (currency ~ '^[A-Z]{3}$'),
  constraint ledger_entries_account_currency_fk
    foreign key (account_id, currency)
    references public.ledger_accounts(id, currency)
    on delete restrict
);

create index ledger_entries_transaction_idx
  on public.ledger_entries (transaction_id);

create index ledger_entries_account_time_idx
  on public.ledger_entries (account_id, created_at desc);

create or replace function public.hakede_validate_ledger_posting()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'DELETE' then
    if old.status = 'posted' then
      raise exception 'posted ledger transactions are immutable';
    end if;
    return old;
  end if;

  if old.status = 'posted' then
    if new is distinct from old then
      raise exception 'posted ledger transactions are immutable';
    end if;
    return new;
  end if;

  if new.status = 'posted' and old.status <> 'posted' then
    if not exists (
      select 1
      from public.ledger_entries
      where transaction_id = new.id
    ) then
      raise exception 'ledger transaction % has no entries', new.id;
    end if;

    if exists (
      select 1
      from (
        select
          currency,
          coalesce(sum(amount_minor) filter (where direction = 'debit'), 0) as debits,
          coalesce(sum(amount_minor) filter (where direction = 'credit'), 0) as credits
        from public.ledger_entries
        where transaction_id = new.id
        group by currency
      ) totals
      where totals.debits <> totals.credits
    ) then
      raise exception 'ledger transaction % is not balanced', new.id;
    end if;

    new.posted_at = coalesce(new.posted_at, now());
  end if;

  return new;
end;
$$;

create trigger ledger_transactions_validate_posting
before update or delete on public.ledger_transactions
for each row execute function public.hakede_validate_ledger_posting();

create or replace function public.hakede_protect_posted_ledger_entries()
returns trigger
language plpgsql
as $$
declare
  tx_id uuid;
  tx_status character varying(16);
  tx_business_id uuid;
  account_business_id uuid;
begin
  tx_id := case when tg_op = 'DELETE' then old.transaction_id else new.transaction_id end;

  select status, business_id
  into tx_status, tx_business_id
  from public.ledger_transactions
  where id = tx_id;

  if tx_status = 'posted' then
    raise exception 'entries of a posted ledger transaction are immutable';
  end if;

  if tg_op <> 'DELETE' then
    select business_id
    into account_business_id
    from public.ledger_accounts
    where id = new.account_id;

    if tx_business_id is null and account_business_id is not null then
      raise exception 'global ledger transaction cannot post to a business-scoped account';
    end if;

    if tx_business_id is not null
       and account_business_id is not null
       and account_business_id <> tx_business_id then
      raise exception 'ledger account business does not match ledger transaction business';
    end if;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;

  return new;
end;
$$;

create trigger ledger_entries_protect_posted
before insert or update or delete on public.ledger_entries
for each row execute function public.hakede_protect_posted_ledger_entries();

-- Supplier/hakediş balances are contractual ledger balances, not bank/wallet funds.
create or replace view public.business_balance_ledger as
select
  lt.id as transaction_id,
  lt.public_id as transaction_public_id,
  la.business_id,
  la.code as balance_bucket,
  lt.event_type,
  lt.reference_type,
  lt.reference_id,
  le.currency,
  case when le.direction = 'credit'
       then le.amount_minor
       else -le.amount_minor
  end as amount_minor,
  lt.occurred_at,
  le.created_at
from public.ledger_entries le
join public.ledger_transactions lt on lt.id = le.transaction_id
join public.ledger_accounts la on la.id = le.account_id
where lt.status = 'posted'
  and la.business_id is not null
  and la.code in ('supplier_payable_available','supplier_payable_reserve');

create or replace view public.business_balance_summary as
select
  la.business_id,
  le.currency,
  la.code as balance_bucket,
  sum(
    case when le.direction = 'credit'
         then le.amount_minor
         else -le.amount_minor
    end
  )::bigint as balance_minor
from public.ledger_entries le
join public.ledger_transactions lt on lt.id = le.transaction_id
join public.ledger_accounts la on la.id = le.account_id
where lt.status = 'posted'
  and la.business_id is not null
  and la.code in ('supplier_payable_available','supplier_payable_reserve')
group by la.business_id, le.currency, la.code;

-- Risk/reserve hold lifecycle. Actual money movement still happens through ledger.
create table public.fund_holds (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('hold'),
  business_id uuid not null references public.businesses(id) on delete restrict,
  payment_id uuid,
  dispute_id uuid,
  reason character varying(64) not null,
  status character varying(16) not null default 'active',
  amount_minor bigint not null,
  currency character varying(3) not null,
  hold_ledger_transaction_id uuid references public.ledger_transactions(id) on delete restrict,
  release_ledger_transaction_id uuid references public.ledger_transactions(id) on delete restrict,
  release_at timestamptz,
  released_at timestamptz,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint fund_holds_status_check
    check (status in ('active','released','captured','cancelled')),
  constraint fund_holds_amount_check check (amount_minor > 0),
  constraint fund_holds_currency_check check (currency ~ '^[A-Z]{3}$'),
  constraint fund_holds_payment_business_fk
    foreign key (payment_id, business_id)
    references public.payments(id, business_id)
    on delete restrict,
  constraint fund_holds_dispute_business_fk
    foreign key (dispute_id, business_id)
    references public.disputes(id, business_id)
    on delete restrict
);

create index fund_holds_release_idx
  on public.fund_holds (release_at)
  where status = 'active' and release_at is not null;

-- ---------------------------------------------------------------------------
-- 15. Payouts / payout breakup
-- ---------------------------------------------------------------------------

create table public.payouts (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('pyt'),
  business_id uuid not null references public.businesses(id) on delete restrict,
  payout_account_id uuid,
  provider character varying(32) not null,
  provider_payout_id text,
  status character varying(24) not null default 'pending',
  currency character varying(3) not null,
  gross_amount_minor bigint not null,
  fee_amount_minor bigint not null default 0,
  net_amount_minor bigint not null,
  ledger_transaction_id uuid references public.ledger_transactions(id) on delete set null,
  failure_code character varying(128),
  failure_message text,
  requested_at timestamptz not null default now(),
  estimated_arrival_at timestamptz,
  paid_at timestamptz,
  failed_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint payouts_status_check
    check (status in ('pending','processing','paid','failed','cancelled','reversed')),
  constraint payouts_currency_check check (currency ~ '^[A-Z]{3}$'),
  constraint payouts_amounts_check
    check (
      gross_amount_minor >= 0
      and fee_amount_minor >= 0
      and net_amount_minor >= 0
      and net_amount_minor <= gross_amount_minor
    ),
  constraint payouts_metadata_check check (public.hakede_metadata_valid(metadata)),
  constraint payouts_account_business_fk
    foreign key (payout_account_id, business_id)
    references public.business_payout_accounts(id, business_id)
    on delete restrict,
  unique (id, business_id)
);

create unique index payouts_provider_payout_idx
  on public.payouts (provider, provider_payout_id)
  where provider_payout_id is not null;

create index payouts_business_idx
  on public.payouts (business_id, status, created_at desc);

create table public.payout_items (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete restrict,
  payout_id uuid not null,
  reference_type character varying(48) not null,
  reference_id uuid,
  event_type character varying(80),
  amount_minor bigint not null,
  currency character varying(3) not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint payout_items_currency_check check (currency ~ '^[A-Z]{3}$'),
  constraint payout_items_payout_business_fk
    foreign key (payout_id, business_id)
    references public.payouts(id, business_id)
    on delete cascade
);

-- ---------------------------------------------------------------------------
-- 16. API idempotency / provider webhook inbox / transactional outbox
-- ---------------------------------------------------------------------------

create table public.idempotency_records (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  api_key_id uuid references public.business_api_keys(id) on delete set null,
  idempotency_key character varying(255) not null,
  operation character varying(120) not null,
  request_hash character varying(128) not null,
  response_status integer,
  response_headers jsonb,
  response_body jsonb,
  resource_type character varying(64),
  resource_id uuid,
  state character varying(16) not null default 'processing',
  locked_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint idempotency_records_state_check
    check (state in ('processing','completed','failed')),
  unique (business_id, operation, idempotency_key)
);

create index idempotency_records_expiry_idx
  on public.idempotency_records (expires_at);

create table public.provider_events (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('pev'),
  business_id uuid references public.businesses(id) on delete set null,
  provider character varying(32) not null,
  provider_event_id text not null,
  event_type character varying(160) not null,
  headers jsonb not null default '{}'::jsonb,
  raw_body text not null,
  payload jsonb,
  signature_verified boolean not null default false,
  processing_status character varying(16) not null default 'pending',
  attempt_count integer not null default 0,
  last_error text,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint provider_events_processing_status_check
    check (processing_status in ('pending','processing','processed','failed','ignored')),
  constraint provider_events_attempt_count_check
    check (attempt_count >= 0),
  unique (provider, provider_event_id)
);

create index provider_events_processing_idx
  on public.provider_events (processing_status, received_at)
  where processing_status in ('pending','failed');

create table public.outbox_events (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('obe'),
  business_id uuid references public.businesses(id) on delete cascade,
  aggregate_type character varying(64) not null,
  aggregate_id uuid not null,
  event_type character varying(160) not null,
  payload jsonb not null,
  status character varying(16) not null default 'pending',
  attempt_count integer not null default 0,
  available_at timestamptz not null default now(),
  locked_at timestamptz,
  locked_by text,
  last_error text,
  created_at timestamptz not null default now(),
  processed_at timestamptz,
  constraint outbox_events_status_check
    check (status in ('pending','processing','processed','failed','dead')),
  constraint outbox_events_attempt_count_check
    check (attempt_count >= 0)
);

create index outbox_events_dispatch_idx
  on public.outbox_events (available_at, created_at)
  where status in ('pending','failed');

-- ---------------------------------------------------------------------------
-- 17. Merchant webhooks
-- ---------------------------------------------------------------------------

create table public.webhook_endpoints (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('whk'),
  business_id uuid not null references public.businesses(id) on delete cascade,
  url text not null,
  description text,
  enabled boolean not null default true,
  subscribed_events text[] not null default '{}'::text[],
  signing_secret_ciphertext text not null,
  signing_secret_hash character varying(128) not null,
  encryption_key_version character varying(32) not null,
  encryption_iv character varying(64) not null,
  encryption_tag character varying(64) not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint webhook_endpoints_metadata_check
    check (public.hakede_metadata_valid(metadata)),
  unique (id, business_id)
);

create index webhook_endpoints_business_idx
  on public.webhook_endpoints (business_id, enabled, created_at desc);

create table public.webhook_endpoint_headers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  webhook_endpoint_id uuid not null,
  header_name character varying(160) not null,
  value_ciphertext text not null,
  sensitive boolean not null default true,
  encryption_key_version character varying(32) not null,
  encryption_iv character varying(64) not null,
  encryption_tag character varying(64) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint webhook_endpoint_headers_endpoint_business_fk
    foreign key (webhook_endpoint_id, business_id)
    references public.webhook_endpoints(id, business_id)
    on delete cascade,
  unique (webhook_endpoint_id, header_name)
);

create table public.webhook_deliveries (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('wdl'),
  business_id uuid not null references public.businesses(id) on delete cascade,
  webhook_endpoint_id uuid not null,
  outbox_event_id uuid references public.outbox_events(id) on delete set null,
  event_type character varying(160) not null,
  payload jsonb not null,
  status character varying(16) not null default 'pending',
  attempt_count integer not null default 0,
  next_attempt_at timestamptz not null default now(),
  delivered_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint webhook_deliveries_status_check
    check (status in ('pending','processing','delivered','failed','dead')),
  constraint webhook_deliveries_attempt_count_check
    check (attempt_count >= 0),
  constraint webhook_deliveries_endpoint_business_fk
    foreign key (webhook_endpoint_id, business_id)
    references public.webhook_endpoints(id, business_id)
    on delete cascade,
  unique (id, business_id)
);

create index webhook_deliveries_retry_idx
  on public.webhook_deliveries (next_attempt_at, created_at)
  where status in ('pending','failed');

create table public.webhook_delivery_attempts (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  webhook_delivery_id uuid not null,
  attempt_number integer not null,
  request_headers jsonb,
  response_status integer,
  response_headers jsonb,
  response_body_excerpt text,
  error text,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  constraint webhook_delivery_attempts_number_check check (attempt_number > 0),
  constraint webhook_delivery_attempts_delivery_business_fk
    foreign key (webhook_delivery_id, business_id)
    references public.webhook_deliveries(id, business_id)
    on delete cascade,
  unique (webhook_delivery_id, attempt_number)
);

-- ---------------------------------------------------------------------------
-- 18. Provider settlements + reconciliation
-- ---------------------------------------------------------------------------

create table public.provider_settlements (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('set'),
  provider character varying(32) not null,
  provider_settlement_id text not null,
  status character varying(16) not null default 'received',
  currency character varying(3) not null,
  gross_amount_minor bigint,
  fee_amount_minor bigint,
  net_amount_minor bigint,
  settled_at timestamptz,
  summary jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint provider_settlements_status_check
    check (status in ('received','processing','reconciled','failed')),
  constraint provider_settlements_currency_check check (currency ~ '^[A-Z]{3}$'),
  unique (provider, provider_settlement_id)
);

create table public.provider_settlement_items (
  id uuid primary key default gen_random_uuid(),
  provider_settlement_id uuid not null references public.provider_settlements(id) on delete cascade,
  business_id uuid references public.businesses(id) on delete set null,
  item_type character varying(32) not null,
  provider_reference text,
  payment_id uuid,
  refund_id uuid,
  dispute_id uuid,
  payout_id uuid,
  gross_amount_minor bigint,
  fee_amount_minor bigint,
  net_amount_minor bigint,
  currency character varying(3) not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint provider_settlement_items_currency_check check (currency ~ '^[A-Z]{3}$'),
  constraint provider_settlement_items_business_required_check
    check (
      business_id is not null
      or (
        payment_id is null
        and refund_id is null
        and dispute_id is null
        and payout_id is null
      )
    ),
  constraint provider_settlement_items_payment_business_fk
    foreign key (payment_id, business_id)
    references public.payments(id, business_id)
    on delete restrict,
  constraint provider_settlement_items_refund_business_fk
    foreign key (refund_id, business_id)
    references public.refunds(id, business_id)
    on delete restrict,
  constraint provider_settlement_items_dispute_business_fk
    foreign key (dispute_id, business_id)
    references public.disputes(id, business_id)
    on delete restrict,
  constraint provider_settlement_items_payout_business_fk
    foreign key (payout_id, business_id)
    references public.payouts(id, business_id)
    on delete restrict
);

create index provider_settlement_items_business_idx
  on public.provider_settlement_items (business_id, created_at desc);

create table public.reconciliation_runs (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('rec'),
  provider character varying(32) not null,
  status character varying(16) not null default 'running',
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  checked_count integer not null default 0,
  mismatch_count integer not null default 0,
  error text,
  details jsonb not null default '{}'::jsonb,
  constraint reconciliation_runs_status_check
    check (status in ('running','completed','failed')),
  constraint reconciliation_runs_counts_check
    check (checked_count >= 0 and mismatch_count >= 0)
);

create table public.reconciliation_items (
  id uuid primary key default gen_random_uuid(),
  reconciliation_run_id uuid not null references public.reconciliation_runs(id) on delete cascade,
  business_id uuid references public.businesses(id) on delete set null,
  resource_type character varying(48) not null,
  resource_id uuid,
  provider_resource_id text,
  local_status text,
  provider_status text,
  result character varying(24) not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint reconciliation_items_result_check
    check (result in ('matched','mismatch','repaired','manual_review','ignored'))
);

-- ---------------------------------------------------------------------------
-- 19. Audit log
-- ---------------------------------------------------------------------------

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('aud'),
  business_id uuid references public.businesses(id) on delete set null,
  actor_type character varying(16) not null,
  actor_user_id uuid references public.users(id) on delete set null,
  actor_api_key_id uuid references public.business_api_keys(id) on delete set null,
  action character varying(160) not null,
  resource_type character varying(64),
  resource_id uuid,
  request_id character varying(160),
  ip_address inet,
  user_agent text,
  before_snapshot jsonb,
  after_snapshot jsonb,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint audit_logs_actor_type_check
    check (actor_type in ('user','api_key','system','provider'))
);

create index audit_logs_business_time_idx
  on public.audit_logs (business_id, created_at desc);

-- ---------------------------------------------------------------------------
-- 20. updated_at triggers for NEW mutable tables
-- ---------------------------------------------------------------------------

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'business_provider_accounts',
    'business_payout_accounts',
    'products',
    'meters',
    'credit_entitlements',
    'product_prices',
    'localized_prices',
    'addons',
    'product_collections',
    'customers',
    'customer_payment_methods',
    'customer_wallets',
    'discounts',
    'checkout_sessions',
    'payments',
    'invoices',
    'refunds',
    'disputes',
    'subscriptions',
    'subscription_items',
    'license_keys',
    'license_key_instances',
    'credit_balances',
    'fund_holds',
    'payouts',
    'idempotency_records',
    'webhook_endpoints',
    'webhook_endpoint_headers',
    'webhook_deliveries',
    'provider_settlements'
  ]
  loop
    execute format(
      'create trigger %I before update on public.%I for each row execute function public.hakede_touch_updated_at()',
      table_name || '_touch_updated_at',
      table_name
    );
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- 21. Privilege boundary for newly added public-API / financial tables
--
-- Existing schema currently has its own Supabase grants. This migration does
-- not silently change those existing tables. New commerce tables, however,
-- should only be reachable by trusted server-side DB roles by default.
-- ---------------------------------------------------------------------------

revoke all on table
  public.business_api_keys,
  public.business_provider_accounts,
  public.business_payout_accounts,
  public.products,
  public.meters,
  public.credit_entitlements,
  public.product_prices,
  public.price_tiers,
  public.localized_prices,
  public.product_assets,
  public.product_short_links,
  public.addons,
  public.product_addons,
  public.product_collections,
  public.product_collection_groups,
  public.product_collection_items,
  public.customers,
  public.customer_payment_methods,
  public.customer_portal_sessions,
  public.customer_blocklist_entries,
  public.customer_blocklist_notes,
  public.customer_wallets,
  public.customer_wallet_ledger_entries,
  public.discounts,
  public.discount_products,
  public.discount_customers,
  public.checkout_sessions,
  public.checkout_items,
  public.checkout_item_addons,
  public.checkout_item_credit_entitlements,
  public.checkout_discount_applications,
  public.checkout_custom_field_responses,
  public.tax_calculations,
  public.tax_lines,
  public.payments,
  public.payment_attempts,
  public.payment_line_items,
  public.payment_fee_components,
  public.invoices,
  public.refunds,
  public.disputes,
  public.subscriptions,
  public.subscription_items,
  public.subscription_changes,
  public.subscription_charges,
  public.usage_events,
  public.meter_usage_records,
  public.entitlements,
  public.product_entitlements,
  public.entitlement_files,
  public.entitlement_grants,
  public.license_keys,
  public.license_key_instances,
  public.license_key_events,
  public.product_credit_entitlements,
  public.credit_balances,
  public.credit_grants,
  public.credit_ledger_entries,
  public.discount_redemptions,
  public.ledger_accounts,
  public.ledger_transactions,
  public.ledger_entries,
  public.fund_holds,
  public.payouts,
  public.payout_items,
  public.idempotency_records,
  public.provider_events,
  public.outbox_events,
  public.webhook_endpoints,
  public.webhook_endpoint_headers,
  public.webhook_deliveries,
  public.webhook_delivery_attempts,
  public.provider_settlements,
  public.provider_settlement_items,
  public.reconciliation_runs,
  public.reconciliation_items,
  public.audit_logs
from anon, authenticated;

grant all on table
  public.business_api_keys,
  public.business_provider_accounts,
  public.business_payout_accounts,
  public.products,
  public.meters,
  public.credit_entitlements,
  public.product_prices,
  public.price_tiers,
  public.localized_prices,
  public.product_assets,
  public.product_short_links,
  public.addons,
  public.product_addons,
  public.product_collections,
  public.product_collection_groups,
  public.product_collection_items,
  public.customers,
  public.customer_payment_methods,
  public.customer_portal_sessions,
  public.customer_blocklist_entries,
  public.customer_blocklist_notes,
  public.customer_wallets,
  public.customer_wallet_ledger_entries,
  public.discounts,
  public.discount_products,
  public.discount_customers,
  public.checkout_sessions,
  public.checkout_items,
  public.checkout_item_addons,
  public.checkout_item_credit_entitlements,
  public.checkout_discount_applications,
  public.checkout_custom_field_responses,
  public.tax_calculations,
  public.tax_lines,
  public.payments,
  public.payment_attempts,
  public.payment_line_items,
  public.payment_fee_components,
  public.invoices,
  public.refunds,
  public.disputes,
  public.subscriptions,
  public.subscription_items,
  public.subscription_changes,
  public.subscription_charges,
  public.usage_events,
  public.meter_usage_records,
  public.entitlements,
  public.product_entitlements,
  public.entitlement_files,
  public.entitlement_grants,
  public.license_keys,
  public.license_key_instances,
  public.license_key_events,
  public.product_credit_entitlements,
  public.credit_balances,
  public.credit_grants,
  public.credit_ledger_entries,
  public.discount_redemptions,
  public.ledger_accounts,
  public.ledger_transactions,
  public.ledger_entries,
  public.fund_holds,
  public.payouts,
  public.payout_items,
  public.idempotency_records,
  public.provider_events,
  public.outbox_events,
  public.webhook_endpoints,
  public.webhook_endpoint_headers,
  public.webhook_deliveries,
  public.webhook_delivery_attempts,
  public.provider_settlements,
  public.provider_settlement_items,
  public.reconciliation_runs,
  public.reconciliation_items,
  public.audit_logs
to service_role;

revoke all on public.business_balance_ledger from anon, authenticated;
revoke all on public.business_balance_summary from anon, authenticated;
grant select on public.business_balance_ledger to service_role;
grant select on public.business_balance_summary to service_role;

-- The helper/trigger functions are server-side implementation details.
revoke all on function public.hakede_public_id(text) from public, anon, authenticated;
revoke all on function public.hakede_touch_updated_at() from public, anon, authenticated;
revoke all on function public.hakede_metadata_valid(jsonb) from public, anon, authenticated;
revoke all on function public.hakede_validate_payout_account_submission() from public, anon, authenticated;
revoke all on function public.hakede_validate_ledger_posting() from public, anon, authenticated;
revoke all on function public.hakede_protect_posted_ledger_entries() from public, anon, authenticated;

grant execute on function public.hakede_public_id(text) to service_role;
grant execute on function public.hakede_touch_updated_at() to service_role;
grant execute on function public.hakede_metadata_valid(jsonb) to service_role;
grant execute on function public.hakede_validate_payout_account_submission() to service_role;
grant execute on function public.hakede_validate_ledger_posting() to service_role;
grant execute on function public.hakede_protect_posted_ledger_entries() to service_role;


-- ============================================================================
-- Application invariants (must be enforced by Go service + DB transactions)
-- ============================================================================
-- 1) Authenticate API key -> resolve exactly one business_id.
-- 2) Every merchant query is scoped by business_id.
-- 3) Idempotency: same key+operation+business and different request_hash => 409.
-- 4) Checkout totals are derived from product/price snapshots server-side.
-- 5) Browser-supplied amounts/taxes are never authoritative.
-- 6) Confirm uses row lock / conditional state transition.
-- 7) Provider timeout => processing/unknown; never blindly mark failed.
-- 8) Provider webhooks: verify raw body, persist, dedupe, ack, async process.
-- 9) payment success + ledger posting + outbox creation happen atomically.
-- 10) Posted ledger entries are immutable; corrections use reversing transactions.
-- 11) Merchant webhooks are async/retry-safe and never block checkout completion.
-- 12) Reconciliation remains an independent safety net.
-- ============================================================================
-- ============================================================================
-- Hakede OpenAPI Contract Alignment v3
-- Target: Supabase PostgreSQL
-- Apply AFTER: 002_hakede_commerce_core_expansion.sql
--
-- Purpose:
--   Align the commerce persistence model with openapi.documented.yml so every
--   public API request/response field is either:
--     1) stored explicitly,
--     2) represented in a normalized child table, or
--     3) deterministically derivable from stored normalized data.
--
-- Notes:
--   * This is additive/non-destructive with targeted constraint replacements.
--   * Existing Clerk/KYC/KYB tables remain authoritative.
--   * api_extensions is INTERNAL compatibility storage, never merchant metadata
--     and never authoritative for money/state transitions.
--   * Raw card PAN/CVV are never represented here.
-- ============================================================================


-- ---------------------------------------------------------------------------
-- 00. Internal JSON shape helper
-- ---------------------------------------------------------------------------

create or replace function public.hakede_json_object(v jsonb)
returns boolean
language sql
immutable
parallel safe
as $$
  select v is not null and jsonb_typeof(v) = 'object';
$$;

-- ---------------------------------------------------------------------------
-- 01. API compatibility extension fields
-- ---------------------------------------------------------------------------

-- Internal forward-compatible payload storage. This is not public metadata and
-- MUST NOT be used as a source of truth for amount/currency/status/ledger data.
alter table public.products add column if not exists api_extensions jsonb not null default '{}'::jsonb;
alter table public.meters add column if not exists api_extensions jsonb not null default '{}'::jsonb;
alter table public.credit_entitlements add column if not exists api_extensions jsonb not null default '{}'::jsonb;
alter table public.product_prices add column if not exists api_extensions jsonb not null default '{}'::jsonb;
alter table public.localized_prices add column if not exists api_extensions jsonb not null default '{}'::jsonb;
alter table public.addons add column if not exists api_extensions jsonb not null default '{}'::jsonb;
alter table public.product_collections add column if not exists api_extensions jsonb not null default '{}'::jsonb;
alter table public.customers add column if not exists api_extensions jsonb not null default '{}'::jsonb;
alter table public.discounts add column if not exists api_extensions jsonb not null default '{}'::jsonb;
alter table public.checkout_sessions add column if not exists api_extensions jsonb not null default '{}'::jsonb;
alter table public.payments add column if not exists api_extensions jsonb not null default '{}'::jsonb;
alter table public.refunds add column if not exists api_extensions jsonb not null default '{}'::jsonb;
alter table public.disputes add column if not exists api_extensions jsonb not null default '{}'::jsonb;
alter table public.subscriptions add column if not exists api_extensions jsonb not null default '{}'::jsonb;
alter table public.usage_events add column if not exists api_extensions jsonb not null default '{}'::jsonb;
alter table public.entitlements add column if not exists api_extensions jsonb not null default '{}'::jsonb;
alter table public.entitlement_grants add column if not exists api_extensions jsonb not null default '{}'::jsonb;
alter table public.license_keys add column if not exists api_extensions jsonb not null default '{}'::jsonb;
alter table public.license_key_instances add column if not exists api_extensions jsonb not null default '{}'::jsonb;
alter table public.credit_grants add column if not exists api_extensions jsonb not null default '{}'::jsonb;
alter table public.credit_ledger_entries add column if not exists api_extensions jsonb not null default '{}'::jsonb;
alter table public.payouts add column if not exists api_extensions jsonb not null default '{}'::jsonb;
alter table public.webhook_endpoints add column if not exists api_extensions jsonb not null default '{}'::jsonb;

-- ---------------------------------------------------------------------------
-- 02. Brands: exact OpenAPI response state + image identity
-- ---------------------------------------------------------------------------

alter table public.business_brands
  add column if not exists primary_image_asset_id uuid;

alter table public.business_brands
  drop constraint if exists business_brands_verification_status_check;

update public.business_brands
set verification_status = case lower(verification_status)
  when 'success' then 'Success'
  when 'fail' then 'Fail'
  when 'hold' then 'Hold'
  else 'Review'
end
where verification_status is not null;

alter table public.business_brands
  alter column verification_status set default 'Review';

alter table public.business_brands
  add constraint business_brands_verification_status_check
  check (verification_status in ('Success','Fail','Review','Hold'));

create table if not exists public.brand_assets (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  brand_id uuid not null,
  object_key text not null,
  file_name text,
  mime_type character varying(160),
  size_bytes bigint,
  checksum_sha256 character varying(64),
  created_at timestamptz not null default now(),
  constraint brand_assets_size_check check (size_bytes is null or size_bytes >= 0),
  constraint brand_assets_brand_business_fk
    foreign key (brand_id, business_id)
    references public.business_brands(id, business_id)
    on delete cascade,
  unique (id, business_id)
);

alter table public.business_brands
  drop constraint if exists business_brands_primary_image_asset_fk;

alter table public.business_brands
  add constraint business_brands_primary_image_asset_fk
  foreign key (primary_image_asset_id, business_id)
  references public.brand_assets(id, business_id)
  on delete set null;

-- ---------------------------------------------------------------------------
-- 03. Products / Price union / localized pricing / product delivery
-- ---------------------------------------------------------------------------

-- OpenAPI PricingMode is nullable and, when set, is exactly by_currency/by_country.
alter table public.products
  drop constraint if exists products_pricing_mode_check;

update public.products set pricing_mode = null where pricing_mode = 'base';
update public.products set pricing_mode = 'by_country' where pricing_mode = 'localized';
update public.products set pricing_mode = null where pricing_mode = 'adaptive';

alter table public.products
  alter column pricing_mode drop not null,
  alter column pricing_mode drop default;

alter table public.products
  add constraint products_pricing_mode_check
  check (pricing_mode is null or pricing_mode in ('by_currency','by_country'));

alter table public.products
  add constraint products_tax_category_api_check
  check (tax_category in ('digital_products','saas','e_book','edtech','live_tutoring'));

alter table public.product_assets
  add constraint product_assets_id_business_unique unique (id, business_id);

alter table public.products
  add column if not exists primary_image_asset_id uuid,
  add column if not exists primary_collection_id uuid,
  add column if not exists legacy_license_key_enabled boolean not null default false,
  add column if not exists legacy_license_key_activation_message text,
  add column if not exists legacy_license_key_activations_limit integer,
  add column if not exists legacy_license_key_duration_count integer,
  add column if not exists legacy_license_key_duration_interval character varying(16),
  add column if not exists legacy_digital_product_delivery jsonb;

alter table public.products
  add constraint products_primary_image_asset_fk
  foreign key (primary_image_asset_id, business_id)
  references public.product_assets(id, business_id)
  on delete set null;

alter table public.products
  add constraint products_primary_collection_fk
  foreign key (primary_collection_id, business_id)
  references public.product_collections(id, business_id)
  on delete set null;

alter table public.products
  add constraint products_legacy_license_activations_check
  check (legacy_license_key_activations_limit is null or legacy_license_key_activations_limit >= 0),
  add constraint products_legacy_license_duration_count_check
  check (legacy_license_key_duration_count is null or legacy_license_key_duration_count > 0),
  add constraint products_legacy_license_duration_interval_check
  check (
    legacy_license_key_duration_interval is null
    or legacy_license_key_duration_interval in ('Day','Week','Month','Year')
  ),
  add constraint products_legacy_delivery_json_check
  check (legacy_digital_product_delivery is null or jsonb_typeof(legacy_digital_product_delivery) = 'object');

-- Price is an OpenAPI tagged union. Keep normalized price_type internally but
-- persist every union member needed to round-trip Price exactly.
alter table public.product_prices
  add column if not exists discount_percent integer not null default 0,
  add column if not exists suggested_amount_minor bigint,
  add column if not exists payment_frequency_count integer,
  add column if not exists payment_frequency_interval character varying(16),
  add column if not exists subscription_period_count integer,
  add column if not exists subscription_period_interval character varying(16),
  add column if not exists trial_amount_minor bigint,
  add column if not exists trial_apply_discounts boolean,
  add column if not exists tax_inclusive boolean;

alter table public.product_prices
  add constraint product_prices_discount_percent_check check (discount_percent between 0 and 100),
  add constraint product_prices_suggested_amount_check check (suggested_amount_minor is null or suggested_amount_minor >= 0),
  add constraint product_prices_payment_frequency_count_check check (payment_frequency_count is null or payment_frequency_count > 0),
  add constraint product_prices_payment_frequency_interval_api_check check (
    payment_frequency_interval is null or payment_frequency_interval in ('Day','Week','Month','Year')
  ),
  add constraint product_prices_subscription_period_count_check check (subscription_period_count is null or subscription_period_count > 0),
  add constraint product_prices_subscription_period_interval_api_check check (
    subscription_period_interval is null or subscription_period_interval in ('Day','Week','Month','Year')
  ),
  add constraint product_prices_trial_amount_check check (trial_amount_minor is null or trial_amount_minor >= 0);

-- UsageBasedPrice supports multiple meters per price. The old single meter_id
-- stays as a compatibility shortcut but this table is authoritative for the API array.
create table if not exists public.product_price_meters (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  price_id uuid not null,
  meter_id uuid not null,
  credit_entitlement_id uuid,
  price_per_unit numeric(30,12),
  free_threshold bigint,
  meter_units_per_credit numeric(30,12),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint product_price_meters_price_per_unit_check check (price_per_unit is null or price_per_unit > 0),
  constraint product_price_meters_free_threshold_check check (free_threshold is null or free_threshold >= 0),
  constraint product_price_meters_units_per_credit_check check (meter_units_per_credit is null or meter_units_per_credit > 0),
  constraint product_price_meters_price_business_fk
    foreign key (price_id, business_id)
    references public.product_prices(id, business_id)
    on delete cascade,
  constraint product_price_meters_meter_business_fk
    foreign key (meter_id, business_id)
    references public.meters(id, business_id)
    on delete restrict,
  constraint product_price_meters_credit_business_fk
    foreign key (credit_entitlement_id, business_id)
    references public.credit_entitlements(id, business_id)
    on delete restrict,
  unique (price_id, meter_id)
);

-- Localized price mode comes from the product, but is persisted on the rule for
-- immutable API response semantics. by_currency permits country_code NULL.
alter table public.localized_prices
  add column if not exists product_id uuid,
  add column if not exists mode character varying(16),
  add column if not exists archived_at timestamptz;

update public.localized_prices lp
set product_id = pp.product_id
from public.product_prices pp
where lp.price_id = pp.id and lp.product_id is null;

update public.localized_prices lp
set mode = coalesce(p.pricing_mode, 'by_currency')
from public.products p
where lp.product_id = p.id and lp.mode is null;

alter table public.localized_prices
  alter column country_code drop not null;

alter table public.localized_prices
  drop constraint if exists localized_prices_country_check,
  drop constraint if exists localized_prices_price_id_country_code_currency_key;

alter table public.localized_prices
  alter column product_id set not null,
  alter column mode set not null,
  add constraint localized_prices_country_check
  check (country_code is null or country_code ~ '^[A-Z]{2}$'),
  add constraint localized_prices_mode_check
  check (mode in ('by_currency','by_country')),
  add constraint localized_prices_mode_country_shape_check
  check (
    (mode = 'by_currency' and country_code is null)
    or
    (mode = 'by_country' and country_code is not null)
  ),
  add constraint localized_prices_product_business_fk
  foreign key (product_id, business_id)
  references public.products(id, business_id)
  on delete cascade;

create unique index if not exists localized_prices_by_currency_active_idx
  on public.localized_prices (product_id, currency)
  where mode = 'by_currency' and archived_at is null and active = true;

create unique index if not exists localized_prices_by_country_active_idx
  on public.localized_prices (product_id, country_code)
  where mode = 'by_country' and archived_at is null and active = true;

-- ---------------------------------------------------------------------------
-- 04. Meter exact contract
-- ---------------------------------------------------------------------------

alter table public.meters
  add column if not exists aggregation_key character varying(100);

alter table public.meters
  drop constraint if exists meters_aggregation_method_check;

update public.meters set aggregation_method = 'last' where aggregation_method = 'latest';

alter table public.meters
  add constraint meters_aggregation_method_check
  check (aggregation_method in ('count','sum','max','last')),
  add constraint meters_aggregation_key_shape_check
  check (
    (aggregation_method = 'count')
    or
    (aggregation_method in ('sum','max','last') and aggregation_key is not null)
  );

-- OpenAPI requires measurement_unit. Existing rows are safely backfilled.
update public.meters
set measurement_unit = coalesce(measurement_unit, 'unit')
where measurement_unit is null;

alter table public.meters alter column measurement_unit set not null;

-- ---------------------------------------------------------------------------
-- 05. Credit entitlement exact contract
-- ---------------------------------------------------------------------------

alter table public.credit_entitlements
  add column if not exists precision_scale integer not null default 0,
  add column if not exists currency character varying(3),
  add column if not exists expires_after_days integer,
  add column if not exists max_rollover_count integer,
  add column if not exists rollover_enabled boolean not null default false,
  add column if not exists rollover_percentage integer,
  add column if not exists rollover_timeframe_count integer,
  add column if not exists rollover_timeframe_interval character varying(16),
  add column if not exists overage_enabled boolean not null default false,
  add column if not exists overage_behavior character varying(40) not null default 'forgive_at_reset',
  add column if not exists overage_limit bigint,
  add column if not exists price_per_unit numeric(38,28);

alter table public.credit_entitlements
  add constraint credit_entitlements_precision_check check (precision_scale between 0 and 10),
  add constraint credit_entitlements_currency_check check (currency is null or currency ~ '^[A-Z]{3}$'),
  add constraint credit_entitlements_expiry_check check (expires_after_days is null or expires_after_days >= 0),
  add constraint credit_entitlements_max_rollover_check check (max_rollover_count is null or max_rollover_count >= 0),
  add constraint credit_entitlements_rollover_percentage_check check (rollover_percentage is null or rollover_percentage between 0 and 100),
  add constraint credit_entitlements_rollover_timeframe_count_check check (rollover_timeframe_count is null or rollover_timeframe_count > 0),
  add constraint credit_entitlements_rollover_timeframe_interval_check check (
    rollover_timeframe_interval is null or rollover_timeframe_interval in ('Day','Week','Month','Year')
  ),
  add constraint credit_entitlements_overage_behavior_check check (
    overage_behavior in ('forgive_at_reset','invoice_at_billing','carry_deficit','carry_deficit_auto_repay')
  ),
  add constraint credit_entitlements_overage_limit_check check (overage_limit is null or overage_limit >= 0),
  add constraint credit_entitlements_price_per_unit_check check (price_per_unit is null or price_per_unit >= 0),
  add constraint credit_entitlements_price_currency_shape_check check (price_per_unit is null or currency is not null);

alter table public.product_credit_entitlements
  add column if not exists overage_limit numeric(38,28),
  add column if not exists price_per_unit numeric(38,28),
  add column if not exists rollover_percentage integer,
  add column if not exists rollover_timeframe_count integer,
  add column if not exists rollover_timeframe_interval character varying(16),
  add column if not exists trial_credits numeric(38,28);

alter table public.product_credit_entitlements
  add constraint product_credit_overage_behavior_check check (
    overage_behavior is null or overage_behavior in ('forgive_at_reset','invoice_at_billing','carry_deficit','carry_deficit_auto_repay')
  ),
  add constraint product_credit_proration_behavior_check check (
    proration_behavior is null or proration_behavior in ('prorate','no_prorate')
  ),
  add constraint product_credit_overage_limit_check check (overage_limit is null or overage_limit >= 0),
  add constraint product_credit_price_per_unit_check check (price_per_unit is null or price_per_unit >= 0),
  add constraint product_credit_rollover_percentage_check check (rollover_percentage is null or rollover_percentage between 0 and 100),
  add constraint product_credit_rollover_timeframe_count_check check (rollover_timeframe_count is null or rollover_timeframe_count > 0),
  add constraint product_credit_rollover_timeframe_interval_check check (
    rollover_timeframe_interval is null or rollover_timeframe_interval in ('Day','Week','Month','Year')
  ),
  add constraint product_credit_trial_credits_check check (trial_credits is null or trial_credits >= 0);

-- API balances distinguish usable balance from overage.
alter table public.product_credit_entitlements
  alter column credits_amount type numeric(38,28) using credits_amount::numeric(38,28);

alter table public.credit_balances
  alter column balance type numeric(38,28) using balance::numeric(38,28),
  add column if not exists overage numeric(38,28) not null default 0,
  add column if not exists last_transaction_at timestamptz;

alter table public.credit_grants
  alter column amount type numeric(38,28) using amount::numeric(38,28),
  alter column remaining_amount type numeric(38,28) using remaining_amount::numeric(38,28);

alter table public.credit_ledger_entries
  alter column amount type numeric(38,28) using amount::numeric(38,28),
  alter column balance_after type numeric(38,28) using balance_after::numeric(38,28);

alter table public.credit_balances
  add constraint credit_balances_overage_check check (overage >= 0);

alter table public.credit_grants
  add column if not exists source_type character varying(24) not null default 'api',
  add column if not exists source_id uuid,
  add column if not exists parent_grant_id uuid,
  add column if not exists rollover_count integer not null default 0,
  add column if not exists is_expired boolean not null default false,
  add column if not exists is_rolled_over boolean not null default false,
  add column if not exists updated_at timestamptz not null default now();

alter table public.credit_grants
  add constraint credit_grants_source_type_check
    check (source_type in ('subscription','one_time','addon','api','rollover')),
  add constraint credit_grants_rollover_count_check check (rollover_count >= 0),
  add constraint credit_grants_parent_fk
    foreign key (parent_grant_id) references public.credit_grants(id) on delete set null;

-- The API ledger needs immutable before/after state and exact transaction types.
alter table public.credit_ledger_entries
  add column if not exists brand_id uuid,
  add column if not exists transaction_type character varying(40),
  add column if not exists is_credit boolean,
  add column if not exists balance_before numeric(38,28),
  add column if not exists overage_before numeric(38,28) not null default 0,
  add column if not exists overage_after numeric(38,28) not null default 0,
  add column if not exists description text,
  add column if not exists reason text;

alter table public.credit_ledger_entries
  add constraint credit_ledger_transaction_type_check check (
    transaction_type is null or transaction_type in (
      'credit_added','credit_deducted','credit_expired','credit_rolled_over',
      'rollover_forfeited','overage_charged','overage_reset','auto_top_up',
      'manual_adjustment','refund'
    )
  ),
  add constraint credit_ledger_brand_business_fk
    foreign key (brand_id, business_id)
    references public.business_brands(id, business_id)
    on delete restrict;

-- ---------------------------------------------------------------------------
-- 06. Addons + image identity
-- ---------------------------------------------------------------------------

alter table public.addons
  add constraint addons_tax_category_api_check
  check (tax_category in ('digital_products','saas','e_book','edtech','live_tutoring'));

alter table public.addons
  add column if not exists primary_image_asset_id uuid;

create table if not exists public.addon_assets (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  addon_id uuid not null,
  object_key text not null,
  file_name text,
  mime_type character varying(160),
  size_bytes bigint,
  checksum_sha256 character varying(64),
  created_at timestamptz not null default now(),
  constraint addon_assets_size_check check (size_bytes is null or size_bytes >= 0),
  constraint addon_assets_addon_business_fk
    foreign key (addon_id, business_id)
    references public.addons(id, business_id)
    on delete cascade,
  unique (id, business_id)
);

alter table public.addons
  add constraint addons_primary_image_asset_fk
  foreign key (primary_image_asset_id, business_id)
  references public.addon_assets(id, business_id)
  on delete set null;

-- ---------------------------------------------------------------------------
-- 07. Product collections exact plan-change config + group/item status
-- ---------------------------------------------------------------------------

alter table public.product_collections
  add column if not exists effective_at_on_downgrade character varying(32),
  add column if not exists effective_at_on_upgrade character varying(32),
  add column if not exists on_payment_failure character varying(32),
  add column if not exists proration_billing_mode_on_downgrade character varying(40),
  add column if not exists proration_billing_mode_on_upgrade character varying(40),
  add column if not exists primary_image_asset_id uuid;

alter table public.product_collections
  add constraint product_collections_effective_downgrade_check check (
    effective_at_on_downgrade is null or effective_at_on_downgrade in ('immediately','next_billing_date')
  ),
  add constraint product_collections_effective_upgrade_check check (
    effective_at_on_upgrade is null or effective_at_on_upgrade in ('immediately','next_billing_date')
  ),
  add constraint product_collections_payment_failure_check check (
    on_payment_failure is null or on_payment_failure in ('prevent_change','apply_change')
  ),
  add constraint product_collections_proration_downgrade_check check (
    proration_billing_mode_on_downgrade is null or proration_billing_mode_on_downgrade in (
      'prorated_immediately','full_immediately','difference_immediately','do_not_bill'
    )
  ),
  add constraint product_collections_proration_upgrade_check check (
    proration_billing_mode_on_upgrade is null or proration_billing_mode_on_upgrade in (
      'prorated_immediately','full_immediately','difference_immediately','do_not_bill'
    )
  );

create table if not exists public.product_collection_assets (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  collection_id uuid not null,
  object_key text not null,
  file_name text,
  mime_type character varying(160),
  size_bytes bigint,
  checksum_sha256 character varying(64),
  created_at timestamptz not null default now(),
  constraint product_collection_assets_size_check check (size_bytes is null or size_bytes >= 0),
  constraint product_collection_assets_collection_business_fk
    foreign key (collection_id, business_id)
    references public.product_collections(id, business_id)
    on delete cascade,
  unique (id, business_id)
);

alter table public.product_collections
  add constraint product_collections_primary_image_asset_fk
  foreign key (primary_image_asset_id, business_id)
  references public.product_collection_assets(id, business_id)
  on delete set null;

alter table public.product_collection_groups
  add column if not exists status boolean not null default true;

alter table public.product_collection_items
  add column if not exists status boolean not null default true;

-- ---------------------------------------------------------------------------
-- 08. Customer payment methods / wallet ledger exact response
-- ---------------------------------------------------------------------------

alter table public.customer_payment_methods
  add column if not exists payment_method character varying(32),
  add column if not exists card_holder_name text,
  add column if not exists card_type character varying(32),
  add column if not exists last_used_at timestamptz;

alter table public.customer_payment_methods
  add constraint customer_payment_methods_payment_method_check check (
    payment_method is null or payment_method in (
      'card','card_redirect','pay_later','wallet','bank_redirect','bank_transfer','crypto',
      'bank_debit','reward','real_time_payment','upi','voucher','gift_card','open_banking','mobile_payment'
    )
  );

alter table public.customer_blocklist_entries
  add column if not exists subscriptions_swept boolean,
  add column if not exists cancelled_subscription_ids text[],
  add column if not exists remaining_subscription_ids text[];

alter table public.customer_blocklist_notes
  add column if not exists updated_at timestamptz;

alter table public.customer_wallet_ledger_entries
  add column if not exists event_type character varying(32),
  add column if not exists is_credit boolean,
  add column if not exists before_balance_minor bigint,
  add column if not exists after_balance_minor bigint,
  add column if not exists reason text,
  add column if not exists reference_object_id text;

alter table public.customer_wallet_ledger_entries
  add constraint customer_wallet_ledger_event_type_check check (
    event_type is null or event_type in (
      'payment','payment_reversal','refund','refund_reversal','dispute','dispute_reversal','merchant_adjustment'
    )
  );

-- ---------------------------------------------------------------------------
-- 09. Discounts exact contract
-- ---------------------------------------------------------------------------

alter table public.discounts
  drop constraint if exists discounts_type_check;

update public.discounts set discount_type = 'flat' where discount_type = 'fixed';

alter table public.discounts
  add constraint discounts_type_check check (discount_type in ('percentage','flat'));

alter table public.discounts
  add column if not exists amount_bps integer,
  add column if not exists customer_eligibility character varying(24) not null default 'any',
  add column if not exists preserve_on_plan_change boolean not null default false,
  add column if not exists subscription_cycles integer,
  add column if not exists usage_limit integer,
  add column if not exists per_customer_usage_limit integer,
  add column if not exists times_used integer not null default 0;

update public.discounts
set amount_bps = coalesce(amount_bps, percentage_bps, 1)
where amount_bps is null;

update public.discounts
set code = upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 16))
where code is null;

alter table public.discounts
  alter column amount_bps set not null,
  alter column code set not null,
  alter column code set default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 16));

alter table public.discounts
  drop constraint if exists discounts_shape_check;

alter table public.discounts
  add constraint discounts_amount_bps_check check (amount_bps between 1 and 10000),
  add constraint discounts_customer_eligibility_check check (customer_eligibility in ('any','first_time','existing','specific')),
  add constraint discounts_subscription_cycles_check check (subscription_cycles is null or subscription_cycles > 0),
  add constraint discounts_usage_limit_api_check check (usage_limit is null or usage_limit >= 1),
  add constraint discounts_per_customer_usage_limit_api_check check (
    per_customer_usage_limit is null or per_customer_usage_limit >= 1
  ),
  add constraint discounts_usage_limits_shape_check check (
    usage_limit is null or per_customer_usage_limit is null or per_customer_usage_limit <= usage_limit
  ),
  add constraint discounts_times_used_check check (times_used >= 0),
  add constraint discounts_window_check check (starts_at is null or ends_at is null or starts_at < ends_at);

create table if not exists public.discount_currency_options (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  discount_id uuid not null,
  currency character varying(3) not null,
  max_amount_possible bigint,
  minimum_subtotal bigint not null default 0,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint discount_currency_options_currency_check check (currency ~ '^[A-Z]{3}$'),
  constraint discount_currency_options_max_check check (max_amount_possible is null or max_amount_possible > 0),
  constraint discount_currency_options_minimum_check check (minimum_subtotal >= 0),
  constraint discount_currency_options_discount_business_fk
    foreign key (discount_id, business_id)
    references public.discounts(id, business_id)
    on delete cascade,
  unique (discount_id, currency),
  unique (id, business_id)
);

create unique index if not exists discount_currency_options_one_default_idx
  on public.discount_currency_options(discount_id)
  where is_default = true;

alter table public.discount_redemptions
  add column if not exists position integer not null default 0,
  add column if not exists cycles_remaining integer;

alter table public.discount_redemptions
  add constraint discount_redemptions_position_check check (position >= 0),
  add constraint discount_redemptions_cycles_remaining_check check (cycles_remaining is null or cycles_remaining >= 0);

-- ---------------------------------------------------------------------------
-- 10. Checkout request completeness
-- ---------------------------------------------------------------------------

alter table public.checkout_sessions
  add column if not exists mandate_min_amount_inr_paise bigint,
  add column if not exists short_link_requested boolean not null default false,
  add column if not exists subscription_data jsonb,
  add column if not exists adaptive_currency_fees_inclusive boolean,
  add column if not exists redirect_immediately boolean,
  add column if not exists require_phone_number boolean;

alter table public.checkout_sessions
  add constraint checkout_sessions_mandate_floor_check check (
    mandate_min_amount_inr_paise is null or mandate_min_amount_inr_paise >= 0
  ),
  add constraint checkout_sessions_subscription_data_check check (
    subscription_data is null or jsonb_typeof(subscription_data) = 'object'
  );

-- ---------------------------------------------------------------------------
-- 11. Payments exact response + direct-payment request
-- ---------------------------------------------------------------------------

alter table public.payments
  drop constraint if exists payments_status_check;

update public.payments set status = 'requires_customer_action' where status = 'requires_action';
update public.payments set status = 'requires_confirmation' where status = 'created';

alter table public.payments
  alter column status set default 'requires_confirmation';

alter table public.payments
  add constraint payments_status_check check (
    status in (
      'succeeded','failed','cancelled','processing','requires_customer_action',
      'requires_merchant_action','requires_payment_method','requires_confirmation',
      'requires_capture','partially_captured','partially_captured_and_capturable'
    )
  );

alter table public.payments
  add column if not exists billing_snapshot jsonb not null default '{}'::jsonb,
  add column if not exists customer_business_name text,
  add column if not exists tax_id text,
  add column if not exists subscription_id uuid,
  add column if not exists invoice_id uuid,
  add column if not exists payment_link text,
  add column if not exists digital_products_delivered boolean not null default false,
  add column if not exists is_update_payment_method boolean not null default false,
  add column if not exists settlement_tax_amount_minor bigint,
  add column if not exists request_options jsonb not null default '{}'::jsonb;

alter table public.payments
  add constraint payments_billing_snapshot_check check (jsonb_typeof(billing_snapshot) = 'object'),
  add constraint payments_request_options_check check (jsonb_typeof(request_options) = 'object'),
  add constraint payments_settlement_tax_check check (settlement_tax_amount_minor is null or settlement_tax_amount_minor >= 0),
  add constraint payments_subscription_business_fk
    foreign key (subscription_id, business_id)
    references public.subscriptions(id, business_id)
    on delete restrict;

-- invoice FK is added after both tables already exist.
alter table public.payments
  add constraint payments_invoice_business_fk
  foreign key (invoice_id, business_id)
  references public.invoices(id, business_id)
  on delete set null;

alter table public.payment_line_items
  add column if not exists description_snapshot text,
  add column if not exists refundable_amount_minor bigint;

update public.payment_line_items
set refundable_amount_minor = total_amount_minor
where refundable_amount_minor is null;

alter table public.payment_line_items
  alter column refundable_amount_minor set not null,
  add constraint payment_line_items_refundable_check check (
    refundable_amount_minor >= 0 and refundable_amount_minor <= total_amount_minor
  );

create table if not exists public.payment_custom_field_responses (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete restrict,
  payment_id uuid not null,
  field_key character varying(120) not null,
  field_label text,
  field_type character varying(24),
  value jsonb,
  created_at timestamptz not null default now(),
  constraint payment_custom_field_responses_payment_business_fk
    foreign key (payment_id, business_id)
    references public.payments(id, business_id)
    on delete cascade,
  unique (payment_id, field_key)
);

-- ---------------------------------------------------------------------------
-- 12. Refund exact contract + partial line-item refunds + documents
-- ---------------------------------------------------------------------------

alter table public.refunds
  add column if not exists brand_id uuid,
  add column if not exists customer_id uuid,
  add column if not exists is_partial boolean not null default false,
  add column if not exists created_at timestamptz not null default now();

alter table public.refunds
  drop constraint if exists refunds_status_check;

update public.refunds set status = 'review' where status in ('processing','cancelled');

alter table public.refunds
  add constraint refunds_status_check check (status in ('succeeded','failed','pending','review')),
  add constraint refunds_brand_business_fk
    foreign key (brand_id, business_id)
    references public.business_brands(id, business_id)
    on delete restrict,
  add constraint refunds_customer_business_fk
    foreign key (customer_id, business_id)
    references public.customers(id, business_id)
    on delete restrict;

create table if not exists public.refund_items (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete restrict,
  refund_id uuid not null,
  payment_line_item_id uuid not null references public.payment_line_items(id) on delete restrict,
  quantity numeric(30,12),
  amount_minor bigint not null,
  tax_amount_minor bigint not null default 0,
  created_at timestamptz not null default now(),
  constraint refund_items_quantity_check check (quantity is null or quantity > 0),
  constraint refund_items_amount_check check (amount_minor > 0 and tax_amount_minor >= 0),
  constraint refund_items_refund_business_fk
    foreign key (refund_id, business_id)
    references public.refunds(id, business_id)
    on delete cascade,
  unique (refund_id, payment_line_item_id)
);

create table if not exists public.refund_documents (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  refund_id uuid not null,
  document_type character varying(24) not null default 'receipt',
  object_key text not null,
  content_type character varying(160) not null default 'application/pdf',
  created_at timestamptz not null default now(),
  constraint refund_documents_refund_business_fk
    foreign key (refund_id, business_id)
    references public.refunds(id, business_id)
    on delete cascade
);

-- ---------------------------------------------------------------------------
-- 13. Dispute exact enum
-- ---------------------------------------------------------------------------

alter table public.disputes
  drop constraint if exists disputes_status_check;

update public.disputes
set status = case status
  when 'opened' then 'dispute_opened'
  when 'won' then 'dispute_won'
  when 'lost' then 'dispute_lost'
  when 'expired' then 'dispute_expired'
  when 'closed' then 'dispute_cancelled'
  when 'under_review' then 'dispute_challenged'
  when 'needs_response' then 'dispute_opened'
  else status
end;

alter table public.disputes
  add constraint disputes_stage_check check (stage in ('pre_dispute','dispute','pre_arbitration')),
  add constraint disputes_status_check check (
    status in (
      'dispute_opened','dispute_expired','dispute_accepted','dispute_cancelled',
      'dispute_challenged','dispute_won','dispute_lost'
    )
  );

-- ---------------------------------------------------------------------------
-- 14. Subscriptions exact contract
-- ---------------------------------------------------------------------------

update public.subscriptions set status = 'active' where status = 'trialing';

alter table public.subscriptions
  drop constraint if exists subscriptions_status_check;

alter table public.subscriptions
  add constraint subscriptions_status_check check (
    status in ('pending','active','on_hold','paused','cancelled','failed','expired','past_due')
  );

alter table public.subscriptions
  add column if not exists brand_id uuid,
  add column if not exists primary_product_id uuid,
  add column if not exists quantity integer not null default 1,
  add column if not exists billing_snapshot jsonb not null default '{}'::jsonb,
  add column if not exists customer_business_name text,
  add column if not exists tax_id text,
  add column if not exists previous_billing_at timestamptz,
  add column if not exists paused_at timestamptz,
  add column if not exists expires_at timestamptz,
  add column if not exists on_demand boolean not null default false,
  add column if not exists payment_frequency_count integer,
  add column if not exists payment_frequency_interval character varying(16),
  add column if not exists subscription_period_count integer,
  add column if not exists subscription_period_interval character varying(16),
  add column if not exists recurring_pre_tax_amount_minor bigint,
  add column if not exists tax_inclusive boolean not null default false,
  add column if not exists trial_amount_minor bigint,
  add column if not exists trial_period_days integer not null default 0,
  add column if not exists cancellation_comment text,
  add column if not exists cancellation_feedback character varying(32),
  add column if not exists cancel_reason character varying(64),
  add column if not exists creation_options jsonb not null default '{}'::jsonb;

alter table public.subscriptions
  add constraint subscriptions_quantity_check check (quantity > 0),
  add constraint subscriptions_billing_snapshot_check check (jsonb_typeof(billing_snapshot) = 'object'),
  add constraint subscriptions_payment_frequency_count_check check (payment_frequency_count is null or payment_frequency_count > 0),
  add constraint subscriptions_payment_frequency_interval_check check (
    payment_frequency_interval is null or payment_frequency_interval in ('Day','Week','Month','Year')
  ),
  add constraint subscriptions_period_count_check check (subscription_period_count is null or subscription_period_count > 0),
  add constraint subscriptions_period_interval_check check (
    subscription_period_interval is null or subscription_period_interval in ('Day','Week','Month','Year')
  ),
  add constraint subscriptions_recurring_pre_tax_check check (
    recurring_pre_tax_amount_minor is null or recurring_pre_tax_amount_minor >= 0
  ),
  add constraint subscriptions_trial_amount_check check (trial_amount_minor is null or trial_amount_minor >= 0),
  add constraint subscriptions_trial_days_api_check check (trial_period_days >= 0),
  add constraint subscriptions_cancellation_feedback_check check (
    cancellation_feedback is null or cancellation_feedback in (
      'too_expensive','missing_features','switched_service','unused','customer_service',
      'low_quality','too_complex','other'
    )
  ),
  add constraint subscriptions_cancel_reason_check check (
    cancel_reason is null or cancel_reason in (
      'cancelled_by_customer','cancelled_by_merchant','cancelled_by_merchant_send_dunning',
      'cancelled_by_merchant_grace_period_expired','dodo_team'
    )
  ),
  add constraint subscriptions_creation_options_check check (jsonb_typeof(creation_options) = 'object'),
  add constraint subscriptions_brand_business_fk
    foreign key (brand_id, business_id)
    references public.business_brands(id, business_id)
    on delete restrict,
  add constraint subscriptions_primary_product_business_fk
    foreign key (primary_product_id, business_id)
    references public.products(id, business_id)
    on delete restrict;

create table if not exists public.subscription_addons (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete restrict,
  subscription_id uuid not null,
  addon_id uuid not null,
  quantity integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint subscription_addons_quantity_check check (quantity > 0),
  constraint subscription_addons_subscription_business_fk
    foreign key (subscription_id, business_id)
    references public.subscriptions(id, business_id)
    on delete cascade,
  constraint subscription_addons_addon_business_fk
    foreign key (addon_id, business_id)
    references public.addons(id, business_id)
    on delete restrict,
  unique (subscription_id, addon_id)
);

create table if not exists public.subscription_discounts (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete restrict,
  subscription_id uuid not null,
  discount_id uuid not null,
  position integer not null default 0,
  cycles_remaining integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint subscription_discounts_position_check check (position >= 0),
  constraint subscription_discounts_cycles_check check (cycles_remaining is null or cycles_remaining >= 0),
  constraint subscription_discounts_subscription_business_fk
    foreign key (subscription_id, business_id)
    references public.subscriptions(id, business_id)
    on delete cascade,
  constraint subscription_discounts_discount_business_fk
    foreign key (discount_id, business_id)
    references public.discounts(id, business_id)
    on delete restrict,
  unique (subscription_id, discount_id)
);

create table if not exists public.subscription_custom_field_responses (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete restrict,
  subscription_id uuid not null,
  field_key character varying(120) not null,
  field_label text,
  field_type character varying(24),
  value jsonb,
  created_at timestamptz not null default now(),
  constraint subscription_custom_field_responses_subscription_business_fk
    foreign key (subscription_id, business_id)
    references public.subscriptions(id, business_id)
    on delete cascade,
  unique (subscription_id, field_key)
);

create table if not exists public.subscription_one_time_items (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete restrict,
  subscription_id uuid not null,
  product_id uuid not null,
  quantity integer not null,
  amount_minor bigint,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint subscription_one_time_items_quantity_check check (quantity > 0),
  constraint subscription_one_time_items_amount_check check (amount_minor is null or amount_minor >= 0),
  constraint subscription_one_time_items_metadata_check check (public.hakede_metadata_valid(metadata)),
  constraint subscription_one_time_items_subscription_business_fk
    foreign key (subscription_id, business_id)
    references public.subscriptions(id, business_id)
    on delete cascade,
  constraint subscription_one_time_items_product_business_fk
    foreign key (product_id, business_id)
    references public.products(id, business_id)
    on delete restrict
);

-- Scheduled plan-change API fields become first-class columns rather than opaque JSON.
alter table public.subscription_changes
  add column if not exists target_product_id uuid,
  add column if not exists target_quantity integer,
  add column if not exists effective_at_mode character varying(32),
  add column if not exists proration_billing_mode character varying(40),
  add column if not exists on_payment_failure character varying(32),
  add column if not exists collect_via_payment_link boolean,
  add column if not exists cancel_scheduled_change_plan boolean not null default false;

alter table public.subscription_changes
  add constraint subscription_changes_target_quantity_check check (target_quantity is null or target_quantity > 0),
  add constraint subscription_changes_effective_mode_check check (
    effective_at_mode is null or effective_at_mode in ('immediately','next_billing_date')
  ),
  add constraint subscription_changes_proration_mode_check check (
    proration_billing_mode is null or proration_billing_mode in (
      'prorated_immediately','full_immediately','difference_immediately','do_not_bill'
    )
  ),
  add constraint subscription_changes_on_payment_failure_check check (
    on_payment_failure is null or on_payment_failure in ('prevent_change','apply_change')
  ),
  add constraint subscription_changes_target_product_business_fk
    foreign key (target_product_id, business_id)
    references public.products(id, business_id)
    on delete restrict;

create table if not exists public.subscription_change_addons (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete restrict,
  subscription_change_id uuid not null references public.subscription_changes(id) on delete cascade,
  addon_id uuid not null,
  quantity integer not null default 1,
  created_at timestamptz not null default now(),
  constraint subscription_change_addons_quantity_check check (quantity > 0),
  constraint subscription_change_addons_addon_business_fk
    foreign key (addon_id, business_id)
    references public.addons(id, business_id)
    on delete restrict,
  unique (subscription_change_id, addon_id)
);

alter table public.subscription_charges
  add column if not exists product_price_minor bigint,
  add column if not exists product_currency character varying(3),
  add column if not exists product_description text,
  add column if not exists adaptive_currency_fees_inclusive boolean,
  add column if not exists customer_balance_config jsonb;

alter table public.subscription_charges
  add constraint subscription_charges_product_price_check check (product_price_minor is null or product_price_minor >= 0),
  add constraint subscription_charges_product_currency_check check (
    product_currency is null or product_currency ~ '^[A-Z]{3}$'
  ),
  add constraint subscription_charges_customer_balance_config_check check (
    customer_balance_config is null or jsonb_typeof(customer_balance_config) = 'object'
  );

-- ---------------------------------------------------------------------------
-- 15. Entitlements exact integration types and grant lifecycle
-- ---------------------------------------------------------------------------

alter table public.entitlements
  drop constraint if exists entitlements_type_check;

-- Normalize old generic types only if they exist from pre-alignment development.
update public.entitlements set entitlement_type = 'digital_files' where entitlement_type = 'file';
update public.entitlements set entitlement_type = 'feature_flag' where entitlement_type = 'feature';
update public.entitlements set entitlement_type = 'digital_files' where entitlement_type = 'url';
update public.entitlements set entitlement_type = 'feature_flag' where entitlement_type = 'custom';

alter table public.entitlements
  add constraint entitlements_type_check check (
    entitlement_type in (
      'discord','telegram','github','figma','framer','notion','digital_files','license_key','feature_flag'
    )
  );

-- Grant response uses Pending/Delivered/Failed/Revoked exactly.
alter table public.entitlement_grants
  drop constraint if exists entitlement_grants_status_check;

update public.entitlement_grants
set status = case status
  when 'active' then 'Delivered'
  when 'expired' then 'Revoked'
  when 'revoked' then 'Revoked'
  else status
end;

alter table public.entitlement_grants
  alter column status set default 'Pending';

alter table public.entitlement_grants
  add constraint entitlement_grants_status_check check (status in ('Pending','Delivered','Failed','Revoked'));

alter table public.entitlement_grants
  add column if not exists brand_id uuid,
  add column if not exists delivered_at timestamptz,
  add column if not exists error_code character varying(128),
  add column if not exists error_message text,
  add column if not exists oauth_url text,
  add column if not exists oauth_expires_at timestamptz,
  add column if not exists revocation_reason text,
  add column if not exists updated_at timestamptz not null default now();

alter table public.entitlement_grants
  add constraint entitlement_grants_brand_business_fk
  foreign key (brand_id, business_id)
  references public.business_brands(id, business_id)
  on delete restrict;

-- ---------------------------------------------------------------------------
-- 16. License keys exact contract
-- ---------------------------------------------------------------------------

alter table public.license_keys
  drop constraint if exists license_keys_source_check,
  drop constraint if exists license_keys_status_check;

update public.license_keys set source = 'import' where source = 'imported';
update public.license_keys set status = 'disabled' where status = 'revoked';

alter table public.license_keys
  add constraint license_keys_source_check check (source in ('auto','import','manual')),
  add constraint license_keys_status_check check (status in ('active','expired','disabled'));

alter table public.license_keys
  alter column activation_limit drop not null,
  alter column activation_limit drop default,
  add column if not exists brand_id uuid,
  add column if not exists payment_id uuid;

alter table public.license_keys
  drop constraint if exists license_keys_activation_limit_check;

alter table public.license_keys
  add constraint license_keys_activation_limit_check check (activation_limit is null or activation_limit >= 0),
  add constraint license_keys_brand_business_fk
    foreign key (brand_id, business_id)
    references public.business_brands(id, business_id)
    on delete restrict,
  add constraint license_keys_payment_business_fk
    foreign key (payment_id, business_id)
    references public.payments(id, business_id)
    on delete restrict;

alter table public.license_key_instances
  add column if not exists created_at timestamptz not null default now();

update public.license_key_instances
set instance_name = coalesce(instance_name, 'Unnamed instance')
where instance_name is null;

alter table public.license_key_instances alter column instance_name set not null;

-- ---------------------------------------------------------------------------
-- 17. Business-facing balance ledger exact API contract
-- ---------------------------------------------------------------------------

create table if not exists public.balance_ledger_entries (
  id uuid primary key default gen_random_uuid(),
  public_id character varying(40) not null unique default public.hakede_public_id('ble'),
  business_id uuid not null references public.businesses(id) on delete restrict,
  ledger_transaction_id uuid references public.ledger_transactions(id) on delete restrict,
  event_type character varying(48) not null,
  amount_minor bigint not null,
  currency character varying(3) not null,
  is_credit boolean not null,
  before_balance_minor bigint,
  after_balance_minor bigint,
  usd_equivalent_amount_minor bigint not null,
  payout_id uuid,
  reference_object_id text,
  description text,
  created_at timestamptz not null default now(),
  constraint balance_ledger_entries_event_type_check check (
    event_type in (
      'payment','refund','refund_reversal','dispute','dispute_reversal','tax','tax_reversal',
      'payment_fees','refund_fees','refund_fees_reversal','dispute_fees','payout','payout_fees',
      'payout_reversal','payout_fees_reversal','dodo_credits','adjustment','currency_conversion',
      'abandoned_cart_recovery_fee','dunning_fees','payment_retry_fee','byop_fee'
    )
  ),
  constraint balance_ledger_entries_currency_check check (currency ~ '^[A-Z]{3}$'),
  unique (id, business_id)
);

create index if not exists balance_ledger_entries_business_time_idx
  on public.balance_ledger_entries (business_id, created_at desc);

-- payout FK is added after payouts already exists in v2.
alter table public.balance_ledger_entries
  add constraint balance_ledger_entries_payout_business_fk
  foreign key (payout_id, business_id)
  references public.payouts(id, business_id)
  on delete set null;

-- ---------------------------------------------------------------------------
-- 18. Payout exact contract + breakup documents
-- ---------------------------------------------------------------------------

alter table public.payouts
  add column if not exists payment_method character varying(64) not null default 'bank_transfer',
  add column if not exists name text,
  add column if not exists remarks text,
  add column if not exists tax_amount_minor bigint not null default 0,
  add column if not exists refunds_amount_minor bigint not null default 0,
  add column if not exists chargebacks_amount_minor bigint not null default 0,
  add column if not exists payout_document_object_key text;

alter table public.payouts
  add constraint payouts_api_aggregate_amounts_check check (
    tax_amount_minor >= 0 and refunds_amount_minor >= 0 and chargebacks_amount_minor >= 0
  );

-- Preserve richer internal status while exposeable public_status exactly matches PayoutStatus.
alter table public.payouts
  add column if not exists public_status character varying(24);

update public.payouts
set public_status = case status
  when 'pending' then 'not_initiated'
  when 'processing' then 'in_progress'
  when 'paid' then 'success'
  when 'failed' then 'failed'
  when 'cancelled' then 'failed'
  when 'reversed' then 'on_hold'
  else 'not_initiated'
end
where public_status is null;

alter table public.payouts
  alter column public_status set default 'not_initiated',
  alter column public_status set not null,
  add constraint payouts_public_status_check
  check (public_status in ('not_initiated','in_progress','on_hold','failed','success'));

create table if not exists public.payout_documents (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  payout_id uuid not null,
  document_type character varying(24) not null default 'invoice',
  object_key text not null,
  content_type character varying(160) not null default 'application/pdf',
  created_at timestamptz not null default now(),
  constraint payout_documents_payout_business_fk
    foreign key (payout_id, business_id)
    references public.payouts(id, business_id)
    on delete cascade
);

-- Exact payout breakup details, including USD-equivalent and payout-currency amounts.
alter table public.payout_items
  add column if not exists balance_ledger_entry_id uuid,
  add column if not exists original_amount_minor bigint,
  add column if not exists original_currency character varying(3),
  add column if not exists usd_equivalent_amount_minor bigint,
  add column if not exists payout_currency_amount_minor bigint,
  add column if not exists description text,
  add column if not exists reference_object_id text;

alter table public.payout_items
  add constraint payout_items_original_currency_check check (
    original_currency is null or original_currency ~ '^[A-Z]{3}$'
  ),
  add constraint payout_items_balance_ledger_entry_fk
    foreign key (balance_ledger_entry_id)
    references public.balance_ledger_entries(id)
    on delete restrict;

-- ---------------------------------------------------------------------------
-- 19. Webhook exact contract
-- ---------------------------------------------------------------------------

alter table public.webhook_endpoints
  add column if not exists rate_limit integer;

alter table public.webhook_endpoints
  add constraint webhook_endpoints_rate_limit_check check (rate_limit is null or rate_limit >= 0);

-- API uses `disabled`; DB keeps `enabled` as authoritative. View provides exact shape.
create or replace view public.api_webhook_details as
select
  public_id as id,
  business_id,
  coalesce(description, '') as description,
  not enabled as disabled,
  subscribed_events as filter_types,
  metadata,
  rate_limit,
  url,
  created_at,
  updated_at
from public.webhook_endpoints;

-- ---------------------------------------------------------------------------
-- 20. Provider/webhook event envelope support
-- ---------------------------------------------------------------------------

-- Outgoing EventType is already carried by outbox_events.event_type. Add canonical
-- timestamp/business envelope fields for exact webhook rendering/replay.
alter table public.outbox_events
  add column if not exists event_timestamp timestamptz not null default now();

-- Abandoned checkout and dunning events are event types, not separate money states.
-- Store lifecycle detail without widening checkout/payment state machines.
create table if not exists public.checkout_abandonment_events (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete restrict,
  checkout_session_id uuid not null,
  status character varying(16) not null,
  reason character varying(64),
  detected_at timestamptz not null default now(),
  recovered_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  constraint checkout_abandonment_events_status_check check (status in ('detected','recovered')),
  constraint checkout_abandonment_events_metadata_check check (public.hakede_metadata_valid(metadata)),
  constraint checkout_abandonment_events_checkout_business_fk
    foreign key (checkout_session_id, business_id)
    references public.checkout_sessions(id, business_id)
    on delete cascade
);

create table if not exists public.subscription_dunning_attempts (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete restrict,
  subscription_id uuid not null,
  payment_id uuid,
  attempt_number integer not null,
  status character varying(24) not null,
  email_sequence_type character varying(64),
  failure_code character varying(128),
  scheduled_at timestamptz,
  attempted_at timestamptz,
  recovered_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint subscription_dunning_attempts_number_check check (attempt_number > 0),
  constraint subscription_dunning_attempts_metadata_check check (public.hakede_metadata_valid(metadata)),
  constraint subscription_dunning_attempts_subscription_business_fk
    foreign key (subscription_id, business_id)
    references public.subscriptions(id, business_id)
    on delete cascade,
  constraint subscription_dunning_attempts_payment_business_fk
    foreign key (payment_id, business_id)
    references public.payments(id, business_id)
    on delete restrict,
  unique (subscription_id, attempt_number)
);

-- ---------------------------------------------------------------------------
-- 21. Indexes for OpenAPI list/filter endpoints
-- ---------------------------------------------------------------------------

create index if not exists license_keys_api_list_idx
  on public.license_keys (business_id, status, source, created_at desc);

create index if not exists license_key_instances_api_list_idx
  on public.license_key_instances (business_id, license_key_id, created_at desc);

create index if not exists discounts_api_list_idx
  on public.discounts (business_id, created_at desc);

create index if not exists credit_entitlements_api_list_idx
  on public.credit_entitlements (business_id, deleted_at, created_at desc);

create index if not exists localized_prices_product_active_idx
  on public.localized_prices (business_id, product_id, archived_at, created_at desc);

create index if not exists product_collection_groups_collection_order_idx
  on public.product_collection_groups (business_id, collection_id, sort_order);

create index if not exists product_collection_items_group_order_idx
  on public.product_collection_items (business_id, group_id, sort_order);

create index if not exists webhook_endpoints_api_list_idx
  on public.webhook_endpoints (business_id, created_at desc);

create index if not exists balance_ledger_entries_api_list_idx
  on public.balance_ledger_entries (business_id, event_type, created_at desc);

-- ---------------------------------------------------------------------------
-- 22. updated_at triggers for new mutable API tables
-- ---------------------------------------------------------------------------

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'discount_currency_options',
    'subscription_addons',
    'subscription_discounts'
  ]
  loop
    execute format(
      'drop trigger if exists %I on public.%I',
      table_name || '_touch_updated_at', table_name
    );
    execute format(
      'create trigger %I before update on public.%I for each row execute function public.hakede_touch_updated_at()',
      table_name || '_touch_updated_at', table_name
    );
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- 23. Security: API/financial tables are backend-only
-- ---------------------------------------------------------------------------

revoke all on table public.brand_assets from anon, authenticated;
revoke all on table public.product_price_meters from anon, authenticated;
revoke all on table public.addon_assets from anon, authenticated;
revoke all on table public.product_collection_assets from anon, authenticated;
revoke all on table public.discount_currency_options from anon, authenticated;
revoke all on table public.payment_custom_field_responses from anon, authenticated;
revoke all on table public.refund_items from anon, authenticated;
revoke all on table public.refund_documents from anon, authenticated;
revoke all on table public.subscription_addons from anon, authenticated;
revoke all on table public.subscription_discounts from anon, authenticated;
revoke all on table public.subscription_custom_field_responses from anon, authenticated;
revoke all on table public.subscription_one_time_items from anon, authenticated;
revoke all on table public.subscription_change_addons from anon, authenticated;
revoke all on table public.balance_ledger_entries from anon, authenticated;
revoke all on table public.payout_documents from anon, authenticated;
revoke all on table public.checkout_abandonment_events from anon, authenticated;
revoke all on table public.subscription_dunning_attempts from anon, authenticated;
revoke all on table public.api_webhook_details from anon, authenticated;

revoke all on function public.hakede_json_object(jsonb) from public, anon, authenticated;

grant select, insert, update, delete on table public.brand_assets to service_role;
grant select, insert, update, delete on table public.product_price_meters to service_role;
grant select, insert, update, delete on table public.addon_assets to service_role;
grant select, insert, update, delete on table public.product_collection_assets to service_role;
grant select, insert, update, delete on table public.discount_currency_options to service_role;
grant select, insert, update, delete on table public.payment_custom_field_responses to service_role;
grant select, insert, update, delete on table public.refund_items to service_role;
grant select, insert, update, delete on table public.refund_documents to service_role;
grant select, insert, update, delete on table public.subscription_addons to service_role;
grant select, insert, update, delete on table public.subscription_discounts to service_role;
grant select, insert, update, delete on table public.subscription_custom_field_responses to service_role;
grant select, insert, update, delete on table public.subscription_one_time_items to service_role;
grant select, insert, update, delete on table public.subscription_change_addons to service_role;
grant select, insert, update, delete on table public.balance_ledger_entries to service_role;
grant select, insert, update, delete on table public.payout_documents to service_role;
grant select, insert, update, delete on table public.checkout_abandonment_events to service_role;
grant select, insert, update, delete on table public.subscription_dunning_attempts to service_role;
grant select on table public.api_webhook_details to service_role;
grant execute on function public.hakede_json_object(jsonb) to service_role;


-- ============================================================================
-- Hakede Merchant Contract Parity v4
-- Target: Supabase PostgreSQL 17+
-- Base:   hakede_schema(1).sql (existing schema; additive migration only)
-- Source contract priority:
--   1) https://github.com/dodopayments/dodopayments-go (merchant-facing Go SDK)
--   2) Dodo generated OpenAPI contract used by that SDK for field semantics
--
-- IMPORTANT
-- ---------
-- dodopayments-go is a client SDK, not Dodo's private database source code.
-- Therefore "1:1" in this migration means: Hakede can persist/derive every
-- merchant-facing resource shape and nested state exposed by the SDK without
-- pretending to know Dodo's private internal database layout.
--
-- This migration is intentionally ADDITIVE:
--   * no DROP TABLE
--   * no DROP COLUMN
--   * no column rename
--   * no destructive type rewrite
--   * no raw PAN/CVV storage
--   * existing Hakede ledger/KYC/KYB/provider model remains authoritative
--
-- Main parity deltas covered here:
--   * stable public ids for payment line items
--   * subscription product-name snapshot
--   * scheduled plan change product/addon snapshots
--   * subscription credit-entitlement cart snapshots
--   * subscription meter-credit mappings
--   * subscription usage-meter cart snapshots
--   * API-oriented compatibility views for nested SDK response models
--   * indexes required for merchant-scoped API reads
-- ============================================================================


-- ---------------------------------------------------------------------------
-- Dodo SDK parity additions merged after core schema creation
-- ---------------------------------------------------------------------------

do $$
begin
  if to_regclass('public.businesses') is null
     or to_regclass('public.products') is null
     or to_regclass('public.payments') is null
     or to_regclass('public.subscriptions') is null
     or to_regclass('public.credit_entitlements') is null
     or to_regclass('public.meters') is null then
    raise exception 'Hakede commerce base schema is missing; apply the existing Hakede schema before 004_dodopayments_go_merchant_parity.sql';
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- 01. Payment line items
-- SDK PaymentLineItem exposes a stable items_id. Internal UUIDs should not be
-- forced into the public API contract, so add a Hakede public id.
-- ---------------------------------------------------------------------------

alter table public.payment_line_items
  add column if not exists public_id character varying(40)
  default public.hakede_public_id('pli'::text);

update public.payment_line_items
set public_id = public.hakede_public_id('pli'::text)
where public_id is null;

alter table public.payment_line_items
  alter column public_id set not null;

create unique index if not exists payment_line_items_public_id_idx
  on public.payment_line_items(public_id);

create index if not exists payment_line_items_business_payment_idx
  on public.payment_line_items(business_id, payment_id, created_at, id);

comment on column public.payment_line_items.public_id is
  'Merchant-facing line item id corresponding to the SDK PaymentLineItem.items_id field.';

-- ---------------------------------------------------------------------------
-- 02. Subscription top-level response snapshots
-- Subscription responses expose product_id plus optional product_name. Product
-- names can change after subscription creation, so persist the original name.
-- ---------------------------------------------------------------------------

alter table public.subscriptions
  add column if not exists primary_product_name_snapshot character varying(255);

update public.subscriptions s
set primary_product_name_snapshot = p.name
from public.products p
where s.primary_product_name_snapshot is null
  and s.primary_product_id = p.id
  and s.business_id = p.business_id;

create index if not exists subscriptions_business_product_idx
  on public.subscriptions(business_id, primary_product_id, created_at desc);

comment on column public.subscriptions.primary_product_name_snapshot is
  'Product-name snapshot for merchant-facing subscription list/detail responses.';

-- ---------------------------------------------------------------------------
-- 03. Scheduled plan change snapshots
-- SDK ScheduledPlanChange includes product_name/product_description and addon
-- names. Preserve those values so later product/addon edits do not rewrite
-- historical scheduled-change responses.
-- ---------------------------------------------------------------------------

alter table public.subscription_changes
  add column if not exists target_product_name_snapshot character varying(255),
  add column if not exists target_product_description_snapshot text;

update public.subscription_changes sc
set target_product_name_snapshot = coalesce(sc.target_product_name_snapshot, p.name),
    target_product_description_snapshot = coalesce(sc.target_product_description_snapshot, p.description)
from public.products p
where sc.target_product_id = p.id
  and sc.business_id = p.business_id
  and (
    sc.target_product_name_snapshot is null
    or sc.target_product_description_snapshot is null
  );

alter table public.subscription_change_addons
  add column if not exists addon_name_snapshot character varying(255);

update public.subscription_change_addons sca
set addon_name_snapshot = a.name
from public.addons a
where sca.addon_name_snapshot is null
  and sca.addon_id = a.id
  and sca.business_id = a.business_id;

create index if not exists subscription_changes_business_subscription_status_idx
  on public.subscription_changes(business_id, subscription_id, status, created_at desc);

create index if not exists subscription_change_addons_change_idx
  on public.subscription_change_addons(business_id, subscription_change_id, created_at, id);

comment on column public.subscription_changes.target_product_name_snapshot is
  'ScheduledPlanChange.product_name snapshot.';
comment on column public.subscription_changes.target_product_description_snapshot is
  'ScheduledPlanChange.product_description snapshot.';
comment on column public.subscription_change_addons.addon_name_snapshot is
  'ScheduledPlanChangeAddon.name snapshot.';

-- ---------------------------------------------------------------------------
-- 04. Subscription credit-entitlement cart
-- SDK CreditEntitlementCartResponse contains plan-time entitlement settings plus
-- dynamic remaining/overage balances. Plan-time settings live here; balances
-- remain authoritative in public.credit_balances and are joined by API views.
-- ---------------------------------------------------------------------------

create table if not exists public.subscription_credit_entitlements (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  subscription_id uuid not null,
  product_id uuid not null,
  credit_entitlement_id uuid not null,

  credit_entitlement_name_snapshot character varying(255) not null,
  unit_snapshot character varying(80) not null,
  credits_amount numeric(38,28) not null,

  expires_after_days integer,
  low_balance_threshold_percent integer,
  max_rollover_count integer,

  rollover_enabled boolean not null default false,
  rollover_percentage integer,
  rollover_timeframe_count integer,
  rollover_timeframe_interval character varying(16),

  overage_enabled boolean not null default false,
  overage_behavior character varying(40) not null default 'forgive_at_reset',
  overage_limit numeric(38,28),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint subscription_credit_entitlements_credits_check
    check (credits_amount >= 0),
  constraint subscription_credit_entitlements_expiry_check
    check (expires_after_days is null or expires_after_days >= 0),
  constraint subscription_credit_entitlements_low_balance_check
    check (low_balance_threshold_percent is null or low_balance_threshold_percent between 0 and 100),
  constraint subscription_credit_entitlements_max_rollover_check
    check (max_rollover_count is null or max_rollover_count >= 0),
  constraint subscription_credit_entitlements_rollover_percentage_check
    check (rollover_percentage is null or rollover_percentage between 0 and 100),
  constraint subscription_credit_entitlements_rollover_timeframe_count_check
    check (rollover_timeframe_count is null or rollover_timeframe_count > 0),
  constraint subscription_credit_entitlements_rollover_timeframe_interval_check
    check (
      rollover_timeframe_interval is null
      or rollover_timeframe_interval in ('Day','Week','Month','Year')
    ),
  constraint subscription_credit_entitlements_overage_limit_check
    check (overage_limit is null or overage_limit >= 0),

  constraint subscription_credit_entitlements_business_fk
    foreign key (business_id)
    references public.businesses(id)
    on delete cascade,
  constraint subscription_credit_entitlements_subscription_business_fk
    foreign key (subscription_id, business_id)
    references public.subscriptions(id, business_id)
    on delete cascade,
  constraint subscription_credit_entitlements_product_business_fk
    foreign key (product_id, business_id)
    references public.products(id, business_id)
    on delete restrict,
  constraint subscription_credit_entitlements_credit_business_fk
    foreign key (credit_entitlement_id, business_id)
    references public.credit_entitlements(id, business_id)
    on delete restrict,

  unique (subscription_id, credit_entitlement_id)
);

create index if not exists subscription_credit_entitlements_business_subscription_idx
  on public.subscription_credit_entitlements(business_id, subscription_id, id);
create index if not exists subscription_credit_entitlements_business_credit_idx
  on public.subscription_credit_entitlements(business_id, credit_entitlement_id, subscription_id);

comment on table public.subscription_credit_entitlements is
  'Plan-time snapshot backing the SDK Subscription.credit_entitlement_cart response. Dynamic balances come from credit_balances.';

-- ---------------------------------------------------------------------------
-- 05. Subscription meter-credit entitlement cart
-- SDK MeterCreditEntitlementCartResponse maps a meter to a credit entitlement
-- and meter_units_per_credit. Persist the mapping at subscription plan time.
-- ---------------------------------------------------------------------------

create table if not exists public.subscription_meter_credit_entitlements (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  subscription_id uuid not null,
  product_id uuid not null,
  meter_id uuid not null,
  credit_entitlement_id uuid not null,
  meter_name_snapshot character varying(255) not null,
  meter_units_per_credit numeric(38,28) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint subscription_meter_credit_ratio_check
    check (meter_units_per_credit > 0),
  constraint subscription_meter_credit_business_fk
    foreign key (business_id)
    references public.businesses(id)
    on delete cascade,
  constraint subscription_meter_credit_subscription_business_fk
    foreign key (subscription_id, business_id)
    references public.subscriptions(id, business_id)
    on delete cascade,
  constraint subscription_meter_credit_product_business_fk
    foreign key (product_id, business_id)
    references public.products(id, business_id)
    on delete restrict,
  constraint subscription_meter_credit_meter_business_fk
    foreign key (meter_id, business_id)
    references public.meters(id, business_id)
    on delete restrict,
  constraint subscription_meter_credit_entitlement_business_fk
    foreign key (credit_entitlement_id, business_id)
    references public.credit_entitlements(id, business_id)
    on delete restrict,

  unique (subscription_id, meter_id, credit_entitlement_id)
);

create index if not exists subscription_meter_credit_business_subscription_idx
  on public.subscription_meter_credit_entitlements(business_id, subscription_id, id);

comment on table public.subscription_meter_credit_entitlements is
  'Snapshot backing the SDK Subscription.meter_credit_entitlement_cart response.';

-- ---------------------------------------------------------------------------
-- 06. Subscription usage-meter cart
-- SDK MeterCartResponseItem exposes meter identity and price terms. Persist
-- subscription-time terms instead of reconstructing them from mutable products.
-- ---------------------------------------------------------------------------

create table if not exists public.subscription_meters (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  subscription_id uuid not null,
  product_id uuid not null,
  price_id uuid,
  meter_id uuid not null,

  meter_name_snapshot character varying(255) not null,
  meter_description_snapshot text,
  measurement_unit_snapshot character varying(80) not null,
  currency character varying(3) not null,
  free_threshold bigint not null default 0,
  price_per_unit numeric(38,28),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint subscription_meters_currency_check
    check (currency ~ '^[A-Z]{3}$'),
  constraint subscription_meters_free_threshold_check
    check (free_threshold >= 0),
  constraint subscription_meters_price_per_unit_check
    check (price_per_unit is null or price_per_unit >= 0),
  constraint subscription_meters_business_fk
    foreign key (business_id)
    references public.businesses(id)
    on delete cascade,
  constraint subscription_meters_subscription_business_fk
    foreign key (subscription_id, business_id)
    references public.subscriptions(id, business_id)
    on delete cascade,
  constraint subscription_meters_product_business_fk
    foreign key (product_id, business_id)
    references public.products(id, business_id)
    on delete restrict,
  constraint subscription_meters_price_business_fk
    foreign key (price_id, business_id)
    references public.product_prices(id, business_id)
    on delete restrict,
  constraint subscription_meters_meter_business_fk
    foreign key (meter_id, business_id)
    references public.meters(id, business_id)
    on delete restrict,

  unique (subscription_id, meter_id)
);

create index if not exists subscription_meters_business_subscription_idx
  on public.subscription_meters(business_id, subscription_id, id);
create index if not exists subscription_meters_business_meter_idx
  on public.subscription_meters(business_id, meter_id, subscription_id);

comment on table public.subscription_meters is
  'Subscription-time usage meter/price snapshot backing the SDK Subscription.meters response.';

-- ---------------------------------------------------------------------------
-- 07. API compatibility views for exact nested SDK models
-- These views do not replace application authorization. Every API query must
-- still be business-scoped by authenticated business_id.
-- ---------------------------------------------------------------------------

create or replace view public.api_payment_line_items as
select
  pli.public_id as items_id,
  pli.payment_id,
  pli.business_id,
  pli.total_amount_minor as amount,
  pli.tax_amount_minor as tax,
  pli.refundable_amount_minor as refundable_amount,
  pli.description_snapshot as description,
  pli.name_snapshot as name,
  pli.created_at
from public.payment_line_items pli;

comment on view public.api_payment_line_items is
  'Read model matching the SDK PaymentLineItem field names. Authorization remains application-side/business-scoped.';

create or replace view public.api_subscription_credit_entitlement_cart as
select
  sce.business_id,
  sce.subscription_id,
  ce.public_id as credit_entitlement_id,
  sce.credit_entitlement_name_snapshot as credit_entitlement_name,
  sce.unit_snapshot as unit,
  p.public_id as product_id,
  sce.credits_amount,
  sce.expires_after_days,
  sce.low_balance_threshold_percent,
  sce.max_rollover_count,
  sce.rollover_enabled,
  sce.rollover_percentage,
  sce.rollover_timeframe_count,
  sce.rollover_timeframe_interval,
  sce.overage_enabled,
  sce.overage_behavior,
  sce.overage_limit,
  coalesce(cb.balance, 0::numeric) as remaining_balance,
  coalesce(cb.overage, 0::numeric) as overage_balance,
  sce.created_at,
  sce.updated_at
from public.subscription_credit_entitlements sce
join public.subscriptions s
  on s.id = sce.subscription_id
 and s.business_id = sce.business_id
join public.credit_entitlements ce
  on ce.id = sce.credit_entitlement_id
 and ce.business_id = sce.business_id
join public.products p
  on p.id = sce.product_id
 and p.business_id = sce.business_id
left join public.credit_balances cb
  on cb.business_id = sce.business_id
 and cb.customer_id = s.customer_id
 and cb.credit_entitlement_id = sce.credit_entitlement_id;

comment on view public.api_subscription_credit_entitlement_cart is
  'Read model matching SDK CreditEntitlementCartResponse, including dynamic customer balances.';

create or replace view public.api_subscription_meter_credit_entitlement_cart as
select
  smce.business_id,
  smce.subscription_id,
  m.public_id as meter_id,
  smce.meter_name_snapshot as meter_name,
  ce.public_id as credit_entitlement_id,
  p.public_id as product_id,
  smce.meter_units_per_credit,
  smce.created_at,
  smce.updated_at
from public.subscription_meter_credit_entitlements smce
join public.meters m
  on m.id = smce.meter_id
 and m.business_id = smce.business_id
join public.credit_entitlements ce
  on ce.id = smce.credit_entitlement_id
 and ce.business_id = smce.business_id
join public.products p
  on p.id = smce.product_id
 and p.business_id = smce.business_id;

comment on view public.api_subscription_meter_credit_entitlement_cart is
  'Read model matching SDK MeterCreditEntitlementCartResponse.';

create or replace view public.api_subscription_meter_cart as
select
  sm.business_id,
  sm.subscription_id,
  m.public_id as meter_id,
  sm.free_threshold,
  sm.currency,
  sm.meter_name_snapshot as name,
  sm.meter_description_snapshot as description,
  sm.measurement_unit_snapshot as measurement_unit,
  sm.price_per_unit,
  sm.created_at,
  sm.updated_at
from public.subscription_meters sm
join public.meters m
  on m.id = sm.meter_id
 and m.business_id = sm.business_id;

comment on view public.api_subscription_meter_cart is
  'Read model matching SDK MeterCartResponseItem.';

-- DiscountDetail is contextual: position and cycles_remaining belong to the
-- payment/subscription application, not the discount definition itself.
create or replace view public.api_payment_discounts as
select
  dr.business_id,
  dr.payment_id,
  dr.position,
  d.public_id as discount_id,
  b.public_id as business_public_id,
  d.discount_type as type,
  d.code,
  d.amount_bps as amount,
  d.times_used,
  coalesce((
    select array_agg(p.public_id order by p.public_id)
    from public.discount_products dp
    join public.products p
      on p.id = dp.product_id
     and p.business_id = dp.business_id
    where dp.business_id = d.business_id
      and dp.discount_id = d.id
  ), '{}'::text[]) as restricted_to,
  d.created_at,
  d.preserve_on_plan_change,
  d.metadata,
  dr.cycles_remaining,
  d.ends_at as expires_at,
  d.name,
  d.subscription_cycles,
  d.usage_limit
from public.discount_redemptions dr
join public.discounts d
  on d.id = dr.discount_id
 and d.business_id = dr.business_id
join public.businesses b
  on b.id = dr.business_id
where dr.payment_id is not null
  and dr.status = 'applied';

comment on view public.api_payment_discounts is
  'Contextual DiscountDetail read model for Payment.discounts. Position/cycles are taken from discount_redemptions.';

create or replace view public.api_subscription_discounts as
select
  sd.business_id,
  sd.subscription_id,
  sd.position,
  d.public_id as discount_id,
  b.public_id as business_public_id,
  d.discount_type as type,
  d.code,
  d.amount_bps as amount,
  d.times_used,
  coalesce((
    select array_agg(p.public_id order by p.public_id)
    from public.discount_products dp
    join public.products p
      on p.id = dp.product_id
     and p.business_id = dp.business_id
    where dp.business_id = d.business_id
      and dp.discount_id = d.id
  ), '{}'::text[]) as restricted_to,
  d.created_at,
  d.preserve_on_plan_change,
  d.metadata,
  sd.cycles_remaining,
  d.ends_at as expires_at,
  d.name,
  d.subscription_cycles,
  d.usage_limit
from public.subscription_discounts sd
join public.discounts d
  on d.id = sd.discount_id
 and d.business_id = sd.business_id
join public.businesses b
  on b.id = sd.business_id;

comment on view public.api_subscription_discounts is
  'Contextual DiscountDetail read model for Subscription discounts.';

create or replace view public.api_subscription_scheduled_changes as
select
  sc.business_id,
  sc.subscription_id,
  sc.public_id as id,
  p.public_id as product_id,
  sc.target_quantity as quantity,
  sc.effective_at,
  sc.created_at,
  sc.target_product_name_snapshot as product_name,
  sc.target_product_description_snapshot as product_description,
  coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'addon_id', a.public_id,
        'name', coalesce(sca.addon_name_snapshot, a.name),
        'quantity', sca.quantity
      )
      order by sca.created_at, sca.id
    )
    from public.subscription_change_addons sca
    join public.addons a
      on a.id = sca.addon_id
     and a.business_id = sca.business_id
    where sca.subscription_change_id = sc.id
      and sca.business_id = sc.business_id
  ), '[]'::jsonb) as addons
from public.subscription_changes sc
join public.products p
  on p.id = sc.target_product_id
 and p.business_id = sc.business_id
where sc.status = 'pending';

comment on view public.api_subscription_scheduled_changes is
  'Read model matching the SDK ScheduledPlanChange response shape.';

create or replace view public.api_payout_breakup_details as
select
  pi.business_id,
  pi.payout_id,
  coalesce(ble.public_id, pi.id::text) as id,
  pi.event_type,
  coalesce(pi.original_amount_minor, pi.amount_minor) as original_amount,
  coalesce(pi.original_currency, pi.currency) as original_currency,
  pi.created_at,
  coalesce(pi.usd_equivalent_amount_minor, 0) as usd_equivalent_amount,
  coalesce(pi.payout_currency_amount_minor, pi.amount_minor) as payout_currency_amount,
  pi.reference_object_id,
  pi.description
from public.payout_items pi
left join public.balance_ledger_entries ble
  on ble.id = pi.balance_ledger_entry_id
 and ble.business_id = pi.business_id;

comment on view public.api_payout_breakup_details is
  'Read model matching the SDK payout breakup detail row shape.';

-- ---------------------------------------------------------------------------
-- 08. Additional merchant query indexes
-- ---------------------------------------------------------------------------

create index if not exists discount_redemptions_business_payment_position_idx
  on public.discount_redemptions(business_id, payment_id, position, redeemed_at)
  where payment_id is not null;

create index if not exists subscription_discounts_business_subscription_position_idx
  on public.subscription_discounts(business_id, subscription_id, position);

create index if not exists credit_balances_business_customer_entitlement_idx
  on public.credit_balances(business_id, customer_id, credit_entitlement_id);

create index if not exists payout_items_business_payout_created_idx
  on public.payout_items(business_id, payout_id, created_at, id);

create index if not exists usage_events_business_subscription_occurred_idx
  on public.usage_events(business_id, subscription_id, occurred_at desc, id)
  where subscription_id is not null;

-- ---------------------------------------------------------------------------
-- 09. Touch triggers for newly introduced snapshot tables
-- Existing public.hakede_touch_updated_at() is reused.
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1 from pg_trigger
    where tgname = 'subscription_credit_entitlements_touch_updated_at'
      and tgrelid = 'public.subscription_credit_entitlements'::regclass
      and not tgisinternal
  ) then
    create trigger subscription_credit_entitlements_touch_updated_at
    before update on public.subscription_credit_entitlements
    for each row execute function public.hakede_touch_updated_at();
  end if;
end
$$;

do $$
begin
  if not exists (
    select 1 from pg_trigger
    where tgname = 'subscription_meter_credit_entitlements_touch_updated_at'
      and tgrelid = 'public.subscription_meter_credit_entitlements'::regclass
      and not tgisinternal
  ) then
    create trigger subscription_meter_credit_entitlements_touch_updated_at
    before update on public.subscription_meter_credit_entitlements
    for each row execute function public.hakede_touch_updated_at();
  end if;
end
$$;

do $$
begin
  if not exists (
    select 1 from pg_trigger
    where tgname = 'subscription_meters_touch_updated_at'
      and tgrelid = 'public.subscription_meters'::regclass
      and not tgisinternal
  ) then
    create trigger subscription_meters_touch_updated_at
    before update on public.subscription_meters
    for each row execute function public.hakede_touch_updated_at();
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- 10. Contract notes kept inside DB comments
-- ---------------------------------------------------------------------------

comment on view public.api_webhook_details is
  'Merchant-facing webhook read model. Secret material remains encrypted in webhook_endpoints and is never exposed by this view.';

comment on table public.products is
  'Hakede product persistence. Merchant-facing Product response is assembled from products + product_prices + product_addons + product_entitlements + product_credit_entitlements + product assets/collections.';

comment on table public.payments is
  'Hakede payment persistence. Merchant-facing Payment response is assembled with payment_line_items, refunds, disputes, discount_redemptions, invoices, and customer/billing snapshots.';

comment on table public.subscriptions is
  'Hakede subscription persistence. Merchant-facing Subscription response additionally uses subscription_addons, subscription_discounts, subscription_credit_entitlements, subscription_meter_credit_entitlements, subscription_meters, custom fields and scheduled changes.';


-- ============================================================================
-- APPLICATION-LAYER DERIVED / TRANSIENT FIELDS (intentionally NOT stored raw)
-- ============================================================================
-- The following SDK fields should be produced by the Go API layer rather than
-- persisted as long-lived raw values:
--
-- * product.image / brand.image / collection.image
--     -> signed/public URL built from object storage asset records.
-- * digital_product_delivery.files[].download_url / expires_in
--     -> short-lived signed URL built from entitlement_files.
-- * payment.invoice_url / payout.payout_document_url
--     -> signed URL built from invoice/payout document object keys.
-- * payment.refund_status
--     -> deterministic summary of succeeded/partial refunds.
-- * payment.discounts / subscription discounts
--     -> normalized discount application tables/views above.
-- * customer.blocklist_entry_id
--     -> derived from customer_blocklist_entries.
-- * license_key.key
--     -> decrypt only in an authorized server context; DB stores ciphertext/hash.
-- * webhook secret/header plaintext
--     -> decrypt only in an authorized server context; DB stores ciphertext.
-- * provider/card sensitive data
--     -> never store PAN/CVV; only provider token/reference + allowed card summary.
-- ============================================================================

-- ============================================================================
-- Final migration marker
-- ============================================================================
comment on table public.products is
  'Hakede merchant catalog persistence aligned to the dodopayments-go merchant-facing contract.';

commit;
