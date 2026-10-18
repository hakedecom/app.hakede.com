--
-- PostgreSQL database dump
--

\restrict HjhZlNMOkWqskRtGx7y3CwiLb6xIQPnjPhwOe92sJyP3Kz7JUYCkmtIZCtRmn15

-- Dumped from database version 17.6
-- Dumped by pg_dump version 17.11

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA public;


--
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON SCHEMA public IS 'standard public schema';


--
-- Name: bank_payout_currency; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.bank_payout_currency AS ENUM (
    'try',
    'eur',
    'usd'
);


--
-- Name: bank_transfer_method; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.bank_transfer_method AS ENUM (
    'local',
    'swift'
);


--
-- Name: business_verification_director_role; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.business_verification_director_role AS ENUM (
    'director',
    'ubo',
    'director_and_ubo'
);


--
-- Name: business_verification_document_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.business_verification_document_type AS ENUM (
    'incorporation_certificate',
    'tax_registration_certificate',
    'director_identity_document'
);


--
-- Name: product_information_option_group; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.product_information_option_group AS ENUM (
    'fulfilment',
    'risk_flag',
    'integration',
    'acquisition'
);


--
-- Name: product_information_url_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.product_information_url_type AS ENUM (
    'website',
    'social_profile'
);


--
-- Name: totp_factor_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.totp_factor_status AS ENUM (
    'pending',
    'enabled'
);


--
-- Name: verification_event; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.verification_event AS ENUM (
    'draft_saved',
    'draft_cleared',
    'submitted',
    'changes_requested',
    'approved',
    'rejected',
    'withdrawn'
);


--
-- Name: verification_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.verification_status AS ENUM (
    'draft',
    'pending',
    'changes_requested',
    'approved',
    'rejected',
    'withdrawn',
    'superseded',
    'disabled'
);


--
-- Name: verification_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.verification_type AS ENUM (
    'product_information',
    'identity',
    'business',
    'bank'
);


--
-- Name: hakede_json_object(jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.hakede_json_object(v jsonb) RETURNS boolean
    LANGUAGE sql IMMUTABLE PARALLEL SAFE
    AS $$
  select v is not null and jsonb_typeof(v) = 'object';
$$;


--
-- Name: hakede_metadata_valid(jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.hakede_metadata_valid(m jsonb) RETURNS boolean
    LANGUAGE sql IMMUTABLE PARALLEL SAFE
    AS $_$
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
$_$;


--
-- Name: hakede_protect_posted_ledger_entries(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.hakede_protect_posted_ledger_entries() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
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


--
-- Name: hakede_public_id(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.hakede_public_id(prefix text) RETURNS text
    LANGUAGE sql
    AS $$
  select prefix || '_' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 24);
$$;


--
-- Name: hakede_touch_updated_at(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.hakede_touch_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
begin
  new.updated_at = now();
  return new;
end;
$$;


--
-- Name: hakede_validate_ledger_posting(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.hakede_validate_ledger_posting() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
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


--
-- Name: hakede_validate_payout_account_submission(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.hakede_validate_payout_account_submission() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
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


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: addon_assets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.addon_assets (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    addon_id uuid NOT NULL,
    object_key text NOT NULL,
    file_name text,
    mime_type character varying(160),
    size_bytes bigint,
    checksum_sha256 character varying(64),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT addon_assets_size_check CHECK (((size_bytes IS NULL) OR (size_bytes >= 0)))
);


--
-- Name: addons; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.addons (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('adn'::text) NOT NULL,
    business_id uuid NOT NULL,
    name character varying(255) NOT NULL,
    description text,
    price_minor bigint NOT NULL,
    currency character varying(3) NOT NULL,
    tax_category character varying(64) DEFAULT 'digital_products'::character varying NOT NULL,
    image_object_key text,
    status character varying(16) DEFAULT 'active'::character varying NOT NULL,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    api_extensions jsonb DEFAULT '{}'::jsonb NOT NULL,
    primary_image_asset_id uuid,
    CONSTRAINT addons_currency_check CHECK (((currency)::text ~ '^[A-Z]{3}$'::text)),
    CONSTRAINT addons_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT addons_price_check CHECK ((price_minor >= 0)),
    CONSTRAINT addons_status_check CHECK (((status)::text = ANY ((ARRAY['active'::character varying, 'archived'::character varying])::text[]))),
    CONSTRAINT addons_tax_category_api_check CHECK (((tax_category)::text = ANY ((ARRAY['digital_products'::character varying, 'saas'::character varying, 'e_book'::character varying, 'edtech'::character varying, 'live_tutoring'::character varying])::text[])))
);


--
-- Name: webhook_endpoints; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.webhook_endpoints (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('whk'::text) NOT NULL,
    business_id uuid NOT NULL,
    url text NOT NULL,
    description text,
    enabled boolean DEFAULT true NOT NULL,
    subscribed_events text[] DEFAULT '{}'::text[] NOT NULL,
    signing_secret_ciphertext text NOT NULL,
    signing_secret_hash character varying(128) NOT NULL,
    encryption_key_version character varying(32) NOT NULL,
    encryption_iv character varying(64) NOT NULL,
    encryption_tag character varying(64) NOT NULL,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    api_extensions jsonb DEFAULT '{}'::jsonb NOT NULL,
    rate_limit integer,
    CONSTRAINT webhook_endpoints_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT webhook_endpoints_rate_limit_check CHECK (((rate_limit IS NULL) OR (rate_limit >= 0)))
);


--
-- Name: api_webhook_details; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.api_webhook_details AS
 SELECT public_id AS id,
    business_id,
    COALESCE(description, ''::text) AS description,
    (NOT enabled) AS disabled,
    subscribed_events AS filter_types,
    metadata,
    rate_limit,
    url,
    created_at,
    updated_at
   FROM public.webhook_endpoints;


--
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.audit_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('aud'::text) NOT NULL,
    business_id uuid,
    actor_type character varying(16) NOT NULL,
    actor_user_id uuid,
    actor_api_key_id uuid,
    action character varying(160) NOT NULL,
    resource_type character varying(64),
    resource_id uuid,
    request_id character varying(160),
    ip_address inet,
    user_agent text,
    before_snapshot jsonb,
    after_snapshot jsonb,
    details jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT audit_logs_actor_type_check CHECK (((actor_type)::text = ANY ((ARRAY['user'::character varying, 'api_key'::character varying, 'system'::character varying, 'provider'::character varying])::text[])))
);


--
-- Name: auth_rate_limits; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.auth_rate_limits (
    scope character varying(64) NOT NULL,
    key_hash character varying(64) NOT NULL,
    window_started_at timestamp with time zone NOT NULL,
    request_count integer DEFAULT 0 NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: balance_ledger_entries; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.balance_ledger_entries (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('ble'::text) NOT NULL,
    business_id uuid NOT NULL,
    ledger_transaction_id uuid,
    event_type character varying(48) NOT NULL,
    amount_minor bigint NOT NULL,
    currency character varying(3) NOT NULL,
    is_credit boolean NOT NULL,
    before_balance_minor bigint,
    after_balance_minor bigint,
    usd_equivalent_amount_minor bigint NOT NULL,
    payout_id uuid,
    reference_object_id text,
    description text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT balance_ledger_entries_currency_check CHECK (((currency)::text ~ '^[A-Z]{3}$'::text)),
    CONSTRAINT balance_ledger_entries_event_type_check CHECK (((event_type)::text = ANY ((ARRAY['payment'::character varying, 'refund'::character varying, 'refund_reversal'::character varying, 'dispute'::character varying, 'dispute_reversal'::character varying, 'tax'::character varying, 'tax_reversal'::character varying, 'payment_fees'::character varying, 'refund_fees'::character varying, 'refund_fees_reversal'::character varying, 'dispute_fees'::character varying, 'payout'::character varying, 'payout_fees'::character varying, 'payout_reversal'::character varying, 'payout_fees_reversal'::character varying, 'dodo_credits'::character varying, 'adjustment'::character varying, 'currency_conversion'::character varying, 'abandoned_cart_recovery_fee'::character varying, 'dunning_fees'::character varying, 'payment_retry_fee'::character varying, 'byop_fee'::character varying])::text[])))
);


--
-- Name: bank_verification_submissions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.bank_verification_submissions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    verification_case_id uuid NOT NULL,
    version integer NOT NULL,
    status public.verification_status DEFAULT 'draft'::public.verification_status NOT NULL,
    submitted_by_user_id uuid,
    phone_country_code character varying(2) NOT NULL,
    phone_e164 character varying(16) NOT NULL,
    registered_address_line_1 character varying(255) NOT NULL,
    registered_address_city character varying(100) NOT NULL,
    registered_address_state character varying(100) NOT NULL,
    registered_address_postal_code character varying(20) NOT NULL,
    bank_account_country character varying(2) DEFAULT 'TR'::character varying NOT NULL,
    payout_currency public.bank_payout_currency NOT NULL,
    transfer_method public.bank_transfer_method DEFAULT 'local'::public.bank_transfer_method NOT NULL,
    account_holder_name character varying(200) NOT NULL,
    submitted_at timestamp with time zone,
    reviewed_at timestamp with time zone,
    reviewed_by_user_id uuid,
    review_note text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    iban_ciphertext text NOT NULL,
    iban_blind_index character varying(64) NOT NULL,
    iban_last_four character varying(4) NOT NULL,
    swift_bic_ciphertext text,
    registered_address_country character varying(2) DEFAULT 'TR'::character varying NOT NULL,
    bank_address_country character varying(2) DEFAULT 'TR'::character varying NOT NULL,
    bank_address_line_1 character varying(255) NOT NULL,
    bank_city character varying(100) NOT NULL,
    bank_state character varying(100) NOT NULL,
    bank_postal_code character varying(20) NOT NULL
);


--
-- Name: brand_assets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.brand_assets (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    brand_id uuid NOT NULL,
    object_key text NOT NULL,
    file_name text,
    mime_type character varying(160),
    size_bytes bigint,
    checksum_sha256 character varying(64),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT brand_assets_size_check CHECK (((size_bytes IS NULL) OR (size_bytes >= 0)))
);


--
-- Name: business_api_keys; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.business_api_keys (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('apk'::text) NOT NULL,
    business_id uuid NOT NULL,
    name character varying(120) NOT NULL,
    environment character varying(8) DEFAULT 'live'::character varying NOT NULL,
    write_enabled boolean DEFAULT true NOT NULL,
    scopes text[] DEFAULT '{}'::text[] NOT NULL,
    permissions jsonb DEFAULT '{}'::jsonb NOT NULL,
    key_prefix character varying(32) NOT NULL,
    key_hash character varying(128) NOT NULL,
    key_last_four character varying(4),
    last_used_at timestamp with time zone,
    expires_at timestamp with time zone,
    revoked_at timestamp with time zone,
    created_by_user_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT business_api_keys_environment_check CHECK (((environment)::text = ANY ((ARRAY['test'::character varying, 'live'::character varying])::text[])))
);


--
-- Name: business_archive_otp_challenges; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.business_archive_otp_challenges (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    clerk_user_id character varying(255) NOT NULL,
    code_hash character varying(64) NOT NULL,
    attempts integer DEFAULT 0 NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    consumed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: ledger_accounts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ledger_accounts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('lac'::text) NOT NULL,
    business_id uuid,
    code character varying(80) NOT NULL,
    name character varying(255) NOT NULL,
    account_type character varying(16) NOT NULL,
    normal_balance character varying(8) NOT NULL,
    currency character varying(3) NOT NULL,
    status character varying(16) DEFAULT 'active'::character varying NOT NULL,
    details jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT ledger_accounts_currency_check CHECK (((currency)::text ~ '^[A-Z]{3}$'::text)),
    CONSTRAINT ledger_accounts_normal_balance_check CHECK (((normal_balance)::text = ANY ((ARRAY['debit'::character varying, 'credit'::character varying])::text[]))),
    CONSTRAINT ledger_accounts_status_check CHECK (((status)::text = ANY ((ARRAY['active'::character varying, 'closed'::character varying])::text[]))),
    CONSTRAINT ledger_accounts_type_check CHECK (((account_type)::text = ANY ((ARRAY['asset'::character varying, 'liability'::character varying, 'revenue'::character varying, 'expense'::character varying, 'equity'::character varying])::text[])))
);


--
-- Name: ledger_entries; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ledger_entries (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    transaction_id uuid NOT NULL,
    account_id uuid NOT NULL,
    direction character varying(8) NOT NULL,
    amount_minor bigint NOT NULL,
    currency character varying(3) NOT NULL,
    memo text,
    details jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT ledger_entries_amount_check CHECK ((amount_minor > 0)),
    CONSTRAINT ledger_entries_currency_check CHECK (((currency)::text ~ '^[A-Z]{3}$'::text)),
    CONSTRAINT ledger_entries_direction_check CHECK (((direction)::text = ANY ((ARRAY['debit'::character varying, 'credit'::character varying])::text[])))
);


--
-- Name: ledger_transactions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ledger_transactions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('txn'::text) NOT NULL,
    business_id uuid,
    event_type character varying(80) NOT NULL,
    reference_type character varying(64),
    reference_id uuid,
    idempotency_key character varying(200),
    description text,
    status character varying(16) DEFAULT 'draft'::character varying NOT NULL,
    reverses_transaction_id uuid,
    details jsonb DEFAULT '{}'::jsonb NOT NULL,
    occurred_at timestamp with time zone DEFAULT now() NOT NULL,
    posted_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT ledger_transactions_status_check CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'posted'::character varying, 'voided'::character varying])::text[])))
);


--
-- Name: business_balance_ledger; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.business_balance_ledger AS
 SELECT lt.id AS transaction_id,
    lt.public_id AS transaction_public_id,
    la.business_id,
    la.code AS balance_bucket,
    lt.event_type,
    lt.reference_type,
    lt.reference_id,
    le.currency,
        CASE
            WHEN ((le.direction)::text = 'credit'::text) THEN le.amount_minor
            ELSE (- le.amount_minor)
        END AS amount_minor,
    lt.occurred_at,
    le.created_at
   FROM ((public.ledger_entries le
     JOIN public.ledger_transactions lt ON ((lt.id = le.transaction_id)))
     JOIN public.ledger_accounts la ON ((la.id = le.account_id)))
  WHERE (((lt.status)::text = 'posted'::text) AND (la.business_id IS NOT NULL) AND ((la.code)::text = ANY ((ARRAY['supplier_payable_available'::character varying, 'supplier_payable_reserve'::character varying])::text[])));


--
-- Name: business_balance_summary; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.business_balance_summary AS
 SELECT la.business_id,
    le.currency,
    la.code AS balance_bucket,
    (sum(
        CASE
            WHEN ((le.direction)::text = 'credit'::text) THEN le.amount_minor
            ELSE (- le.amount_minor)
        END))::bigint AS balance_minor
   FROM ((public.ledger_entries le
     JOIN public.ledger_transactions lt ON ((lt.id = le.transaction_id)))
     JOIN public.ledger_accounts la ON ((la.id = le.account_id)))
  WHERE (((lt.status)::text = 'posted'::text) AND (la.business_id IS NOT NULL) AND ((la.code)::text = ANY ((ARRAY['supplier_payable_available'::character varying, 'supplier_payable_reserve'::character varying])::text[])))
  GROUP BY la.business_id, le.currency, la.code;


--
-- Name: business_brands; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.business_brands (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    name character varying(120) NOT NULL,
    support_email character varying(255),
    description text,
    website_url text,
    logo_data_url text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    archived_at timestamp with time zone,
    clerk_org_id character varying(255),
    public_id character varying(40) NOT NULL,
    statement_descriptor character varying(22) DEFAULT 'HAKEDE'::character varying NOT NULL,
    enabled boolean DEFAULT true NOT NULL,
    verification_enabled boolean DEFAULT true NOT NULL,
    verification_status character varying(16) DEFAULT 'Review'::character varying NOT NULL,
    reason_for_hold text,
    logo_object_key text,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    primary_image_asset_id uuid,
    CONSTRAINT business_brands_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT business_brands_verification_status_check CHECK (((verification_status)::text = ANY ((ARRAY['Success'::character varying, 'Fail'::character varying, 'Review'::character varying, 'Hold'::character varying])::text[])))
);


--
-- Name: business_checkout_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.business_checkout_settings (
    business_id uuid NOT NULL,
    adaptive_currency_enabled boolean DEFAULT false NOT NULL,
    adaptive_currency_fees_inclusive boolean DEFAULT false NOT NULL,
    charm_pricing_enabled boolean DEFAULT false NOT NULL,
    charm_pricing_mode character varying(16) DEFAULT 'nearest'::character varying NOT NULL,
    charm_pricing_steps jsonb DEFAULT '{"1-9": 1, "10-99": 10, "10000+": 10000, "100-999": 100, "1000-9999": 1000}'::jsonb NOT NULL,
    three_d_secure_enabled boolean DEFAULT false NOT NULL,
    visa_rapid_dispute_resolution_enabled boolean DEFAULT false NOT NULL,
    visa_rapid_dispute_threshold_cents integer DEFAULT 10000 NOT NULL,
    google_analytics_enabled boolean DEFAULT false NOT NULL,
    google_analytics_measurement_id character varying(32),
    google_tag_manager_enabled boolean DEFAULT false NOT NULL,
    google_tag_manager_container_id character varying(32),
    meta_pixel_enabled boolean DEFAULT false NOT NULL,
    meta_pixel_id character varying(32),
    customer_portal_return_url text,
    timezone character varying(64) DEFAULT 'Europe/Istanbul'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    allow_multiple_subscriptions boolean DEFAULT true NOT NULL,
    prevent_trial_misuse boolean DEFAULT false NOT NULL,
    allow_subscription_updates boolean DEFAULT false NOT NULL,
    collect_plan_change_by_payment_link boolean DEFAULT false NOT NULL,
    allow_immediate_cancellation boolean DEFAULT true NOT NULL,
    allow_cancellation_at_next_billing_date boolean DEFAULT true NOT NULL,
    allow_subscription_pause boolean DEFAULT false NOT NULL,
    bill_usage_at_pause boolean DEFAULT true NOT NULL,
    subscription_grace_period boolean DEFAULT false NOT NULL
);


--
-- Name: business_communication_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.business_communication_settings (
    business_id uuid NOT NULL,
    recipients jsonb DEFAULT '[]'::jsonb NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: business_members; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.business_members (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    user_id uuid NOT NULL,
    role text DEFAULT 'member'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    clerk_membership_id character varying(255)
);


--
-- Name: business_payment_methods; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.business_payment_methods (
    business_id uuid NOT NULL,
    method_id character varying(64) NOT NULL,
    enabled boolean DEFAULT true NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: business_payout_accounts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.business_payout_accounts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('pba'::text) NOT NULL,
    business_id uuid NOT NULL,
    bank_verification_submission_id uuid NOT NULL,
    provider character varying(32),
    provider_transfer_instrument_id text,
    payout_currency public.bank_payout_currency NOT NULL,
    transfer_method public.bank_transfer_method DEFAULT 'local'::public.bank_transfer_method NOT NULL,
    status character varying(24) DEFAULT 'pending'::character varying NOT NULL,
    is_default boolean DEFAULT false NOT NULL,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT business_payout_accounts_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT business_payout_accounts_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'active'::character varying, 'disabled'::character varying, 'blocked'::character varying])::text[])))
);


--
-- Name: business_ppp_prices; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.business_ppp_prices (
    business_id uuid NOT NULL,
    country_code character varying(2) NOT NULL,
    percentage integer NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: business_provider_accounts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.business_provider_accounts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('bpa'::text) NOT NULL,
    business_id uuid NOT NULL,
    provider character varying(32) NOT NULL,
    provider_legal_entity_id text,
    provider_account_holder_id text,
    provider_balance_account_id text,
    status character varying(24) DEFAULT 'pending'::character varying NOT NULL,
    capabilities jsonb DEFAULT '{}'::jsonb NOT NULL,
    last_synced_at timestamp with time zone,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT business_provider_accounts_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT business_provider_accounts_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'active'::character varying, 'restricted'::character varying, 'suspended'::character varying, 'closed'::character varying])::text[])))
);


--
-- Name: business_recovery_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.business_recovery_settings (
    business_id uuid NOT NULL,
    settings jsonb DEFAULT '{}'::jsonb NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: business_verification_directors; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.business_verification_directors (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    submission_id uuid NOT NULL,
    full_name character varying(200) NOT NULL,
    identity_number_ciphertext text NOT NULL,
    identity_number_last_four character varying(4) NOT NULL,
    role public.business_verification_director_role NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: business_verification_documents; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.business_verification_documents (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    submission_id uuid NOT NULL,
    director_id uuid,
    type public.business_verification_document_type NOT NULL,
    object_key text NOT NULL,
    content_type character varying(100) NOT NULL,
    size_bytes integer NOT NULL,
    sha256 character varying(64) NOT NULL,
    encryption_key_version character varying(32) NOT NULL,
    encryption_iv character varying(32) NOT NULL,
    encryption_tag character varying(32) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: business_verification_submissions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.business_verification_submissions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    verification_case_id uuid NOT NULL,
    version integer NOT NULL,
    status public.verification_status DEFAULT 'draft'::public.verification_status NOT NULL,
    submitted_by_user_id uuid,
    registered_name character varying(255) NOT NULL,
    registration_number_ciphertext text NOT NULL,
    registration_number_last_four character varying(4) NOT NULL,
    tax_country_code character varying(2) NOT NULL,
    tax_registration_number_ciphertext text NOT NULL,
    tax_registration_number_last_four character varying(4) NOT NULL,
    declaration_confirmed_at timestamp with time zone NOT NULL,
    declaration_confirmed_by_user_id uuid,
    submitted_at timestamp with time zone,
    reviewed_at timestamp with time zone,
    reviewed_by_user_id uuid,
    review_note text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: businesses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.businesses (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    clerk_id character varying(255) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    website_url text,
    product_category character varying(255),
    country_code character varying(2),
    business_type character varying(32),
    archived_at timestamp with time zone,
    primary_brand_support_email character varying(255),
    primary_brand_description text,
    primary_brand_logo_data_url text,
    public_id character varying(24) NOT NULL,
    operational_status character varying(24) DEFAULT 'onboarding'::character varying NOT NULL,
    risk_status character varying(24) DEFAULT 'normal'::character varying NOT NULL,
    default_currency character varying(3) DEFAULT 'TRY'::character varying NOT NULL,
    api_rate_limit_tier smallint DEFAULT 0 NOT NULL,
    CONSTRAINT businesses_api_rate_limit_tier_check CHECK (((api_rate_limit_tier >= 0) AND (api_rate_limit_tier <= 2))),
    CONSTRAINT businesses_default_currency_check CHECK (((default_currency)::text ~ '^[A-Z]{3}$'::text)),
    CONSTRAINT businesses_operational_status_check CHECK (((operational_status)::text = ANY ((ARRAY['onboarding'::character varying, 'active'::character varying, 'restricted'::character varying, 'suspended'::character varying, 'closed'::character varying])::text[]))),
    CONSTRAINT businesses_risk_status_check CHECK (((risk_status)::text = ANY ((ARRAY['normal'::character varying, 'review'::character varying, 'high'::character varying, 'blocked'::character varying])::text[])))
);


--
-- Name: checkout_abandonment_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.checkout_abandonment_events (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    checkout_session_id uuid NOT NULL,
    status character varying(16) NOT NULL,
    reason character varying(64),
    detected_at timestamp with time zone DEFAULT now() NOT NULL,
    recovered_at timestamp with time zone,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    CONSTRAINT checkout_abandonment_events_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT checkout_abandonment_events_status_check CHECK (((status)::text = ANY ((ARRAY['detected'::character varying, 'recovered'::character varying])::text[])))
);


--
-- Name: checkout_custom_field_responses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.checkout_custom_field_responses (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    checkout_session_id uuid NOT NULL,
    field_key character varying(80) NOT NULL,
    field_label character varying(255),
    field_type character varying(16) NOT NULL,
    value jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT checkout_custom_field_type_check CHECK (((field_type)::text = ANY ((ARRAY['text'::character varying, 'number'::character varying, 'email'::character varying, 'url'::character varying, 'date'::character varying, 'dropdown'::character varying, 'boolean'::character varying])::text[])))
);


--
-- Name: checkout_discount_applications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.checkout_discount_applications (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    checkout_session_id uuid NOT NULL,
    discount_id uuid NOT NULL,
    code_snapshot character varying(80),
    amount_minor bigint NOT NULL,
    sequence_no integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT checkout_discount_amount_check CHECK ((amount_minor >= 0))
);


--
-- Name: checkout_item_addons; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.checkout_item_addons (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    checkout_item_id uuid NOT NULL,
    addon_id uuid NOT NULL,
    quantity integer NOT NULL,
    addon_name_snapshot character varying(255) NOT NULL,
    unit_amount_minor_snapshot bigint NOT NULL,
    currency_snapshot character varying(3) NOT NULL,
    subtotal_amount_minor bigint NOT NULL,
    tax_amount_minor bigint DEFAULT 0 NOT NULL,
    total_amount_minor bigint NOT NULL,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT checkout_item_addons_amounts_check CHECK (((unit_amount_minor_snapshot >= 0) AND (subtotal_amount_minor >= 0) AND (tax_amount_minor >= 0) AND (total_amount_minor >= 0))),
    CONSTRAINT checkout_item_addons_currency_check CHECK (((currency_snapshot)::text ~ '^[A-Z]{3}$'::text)),
    CONSTRAINT checkout_item_addons_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT checkout_item_addons_quantity_check CHECK ((quantity > 0))
);


--
-- Name: checkout_item_credit_entitlements; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.checkout_item_credit_entitlements (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    checkout_item_id uuid NOT NULL,
    credit_entitlement_id uuid NOT NULL,
    credits_amount numeric(30,12) NOT NULL,
    entitlement_name_snapshot character varying(255) NOT NULL,
    entitlement_unit_snapshot character varying(80) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT checkout_item_credit_amount_check CHECK ((credits_amount >= (0)::numeric))
);


--
-- Name: checkout_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.checkout_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    checkout_session_id uuid NOT NULL,
    product_id uuid NOT NULL,
    price_id uuid,
    quantity integer NOT NULL,
    product_name_snapshot character varying(255) NOT NULL,
    product_description_snapshot text,
    product_tax_category_snapshot character varying(64),
    unit_amount_minor_snapshot bigint NOT NULL,
    currency_snapshot character varying(3) NOT NULL,
    price_snapshot jsonb DEFAULT '{}'::jsonb NOT NULL,
    subtotal_amount_minor bigint NOT NULL,
    discount_amount_minor bigint DEFAULT 0 NOT NULL,
    tax_amount_minor bigint DEFAULT 0 NOT NULL,
    total_amount_minor bigint NOT NULL,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT checkout_items_amounts_check CHECK (((unit_amount_minor_snapshot >= 0) AND (subtotal_amount_minor >= 0) AND (discount_amount_minor >= 0) AND (tax_amount_minor >= 0) AND (total_amount_minor >= 0))),
    CONSTRAINT checkout_items_currency_check CHECK (((currency_snapshot)::text ~ '^[A-Z]{3}$'::text)),
    CONSTRAINT checkout_items_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT checkout_items_price_snapshot_check CHECK ((jsonb_typeof(price_snapshot) = 'object'::text)),
    CONSTRAINT checkout_items_quantity_check CHECK ((quantity > 0))
);


--
-- Name: checkout_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.checkout_sessions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('cks'::text) NOT NULL,
    short_code character varying(32),
    business_id uuid NOT NULL,
    brand_id uuid,
    product_collection_id uuid,
    customer_id uuid,
    customer_email character varying(320),
    customer_name character varying(255),
    customer_phone character varying(32),
    customer_business_name character varying(255),
    status character varying(24) DEFAULT 'created'::character varying NOT NULL,
    currency character varying(3) NOT NULL,
    subtotal_amount_minor bigint DEFAULT 0 NOT NULL,
    discount_amount_minor bigint DEFAULT 0 NOT NULL,
    tax_amount_minor bigint DEFAULT 0 NOT NULL,
    total_amount_minor bigint DEFAULT 0 NOT NULL,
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
    force_3ds boolean DEFAULT false NOT NULL,
    minimal_address boolean DEFAULT false NOT NULL,
    show_saved_payment_methods boolean DEFAULT false NOT NULL,
    confirm_requested boolean DEFAULT false NOT NULL,
    customization jsonb DEFAULT '{}'::jsonb NOT NULL,
    feature_flags jsonb DEFAULT '{}'::jsonb NOT NULL,
    custom_fields_definition jsonb DEFAULT '[]'::jsonb NOT NULL,
    risk_snapshot jsonb DEFAULT '{}'::jsonb NOT NULL,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    confirmed_at timestamp with time zone,
    completed_at timestamp with time zone,
    cancelled_at timestamp with time zone,
    expired_at timestamp with time zone,
    failed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    api_extensions jsonb DEFAULT '{}'::jsonb NOT NULL,
    mandate_min_amount_inr_paise bigint,
    short_link_requested boolean DEFAULT false NOT NULL,
    subscription_data jsonb,
    adaptive_currency_fees_inclusive boolean,
    redirect_immediately boolean,
    require_phone_number boolean,
    CONSTRAINT checkout_sessions_amounts_check CHECK (((subtotal_amount_minor >= 0) AND (discount_amount_minor >= 0) AND (tax_amount_minor >= 0) AND (total_amount_minor >= 0))),
    CONSTRAINT checkout_sessions_billing_country_check CHECK (((billing_country_code IS NULL) OR ((billing_country_code)::text ~ '^[A-Z]{2}$'::text))),
    CONSTRAINT checkout_sessions_currency_check CHECK (((currency)::text ~ '^[A-Z]{3}$'::text)),
    CONSTRAINT checkout_sessions_custom_fields_check CHECK (((jsonb_typeof(custom_fields_definition) = 'array'::text) AND (jsonb_array_length(custom_fields_definition) <= 5))),
    CONSTRAINT checkout_sessions_customization_check CHECK ((jsonb_typeof(customization) = 'object'::text)),
    CONSTRAINT checkout_sessions_feature_flags_check CHECK ((jsonb_typeof(feature_flags) = 'object'::text)),
    CONSTRAINT checkout_sessions_mandate_floor_check CHECK (((mandate_min_amount_inr_paise IS NULL) OR (mandate_min_amount_inr_paise >= 0))),
    CONSTRAINT checkout_sessions_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT checkout_sessions_risk_snapshot_check CHECK ((jsonb_typeof(risk_snapshot) = 'object'::text)),
    CONSTRAINT checkout_sessions_status_check CHECK (((status)::text = ANY ((ARRAY['created'::character varying, 'open'::character varying, 'confirming'::character varying, 'payment_pending'::character varying, 'completed'::character varying, 'expired'::character varying, 'cancelled'::character varying, 'failed'::character varying])::text[]))),
    CONSTRAINT checkout_sessions_subscription_data_check CHECK (((subscription_data IS NULL) OR (jsonb_typeof(subscription_data) = 'object'::text))),
    CONSTRAINT checkout_sessions_tax_country_check CHECK (((tax_country_code IS NULL) OR ((tax_country_code)::text ~ '^[A-Z]{2}$'::text)))
);


--
-- Name: credit_balances; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.credit_balances (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('cbal'::text) NOT NULL,
    business_id uuid NOT NULL,
    customer_id uuid NOT NULL,
    credit_entitlement_id uuid NOT NULL,
    balance numeric(38,28) DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    overage numeric(38,28) DEFAULT 0 NOT NULL,
    last_transaction_at timestamp with time zone,
    CONSTRAINT credit_balances_overage_check CHECK ((overage >= (0)::numeric))
);


--
-- Name: credit_entitlements; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.credit_entitlements (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('cent'::text) NOT NULL,
    business_id uuid NOT NULL,
    name character varying(255) NOT NULL,
    unit character varying(80) NOT NULL,
    description text,
    status character varying(16) DEFAULT 'active'::character varying NOT NULL,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    deleted_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    api_extensions jsonb DEFAULT '{}'::jsonb NOT NULL,
    precision_scale integer DEFAULT 0 NOT NULL,
    currency character varying(3),
    expires_after_days integer,
    max_rollover_count integer,
    rollover_enabled boolean DEFAULT false NOT NULL,
    rollover_percentage integer,
    rollover_timeframe_count integer,
    rollover_timeframe_interval character varying(16),
    overage_enabled boolean DEFAULT false NOT NULL,
    overage_behavior character varying(40) DEFAULT 'forgive_at_reset'::character varying NOT NULL,
    overage_limit bigint,
    price_per_unit numeric(38,28),
    CONSTRAINT credit_entitlements_currency_check CHECK (((currency IS NULL) OR ((currency)::text ~ '^[A-Z]{3}$'::text))),
    CONSTRAINT credit_entitlements_expiry_check CHECK (((expires_after_days IS NULL) OR (expires_after_days >= 0))),
    CONSTRAINT credit_entitlements_max_rollover_check CHECK (((max_rollover_count IS NULL) OR (max_rollover_count >= 0))),
    CONSTRAINT credit_entitlements_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT credit_entitlements_overage_behavior_check CHECK (((overage_behavior)::text = ANY ((ARRAY['forgive_at_reset'::character varying, 'invoice_at_billing'::character varying, 'carry_deficit'::character varying, 'carry_deficit_auto_repay'::character varying])::text[]))),
    CONSTRAINT credit_entitlements_overage_limit_check CHECK (((overage_limit IS NULL) OR (overage_limit >= 0))),
    CONSTRAINT credit_entitlements_precision_check CHECK (((precision_scale >= 0) AND (precision_scale <= 10))),
    CONSTRAINT credit_entitlements_price_currency_shape_check CHECK (((price_per_unit IS NULL) OR (currency IS NOT NULL))),
    CONSTRAINT credit_entitlements_price_per_unit_check CHECK (((price_per_unit IS NULL) OR (price_per_unit >= (0)::numeric))),
    CONSTRAINT credit_entitlements_rollover_percentage_check CHECK (((rollover_percentage IS NULL) OR ((rollover_percentage >= 0) AND (rollover_percentage <= 100)))),
    CONSTRAINT credit_entitlements_rollover_timeframe_count_check CHECK (((rollover_timeframe_count IS NULL) OR (rollover_timeframe_count > 0))),
    CONSTRAINT credit_entitlements_rollover_timeframe_interval_check CHECK (((rollover_timeframe_interval IS NULL) OR ((rollover_timeframe_interval)::text = ANY ((ARRAY['Day'::character varying, 'Week'::character varying, 'Month'::character varying, 'Year'::character varying])::text[])))),
    CONSTRAINT credit_entitlements_status_check CHECK (((status)::text = ANY ((ARRAY['active'::character varying, 'deleted'::character varying])::text[])))
);


--
-- Name: credit_grants; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.credit_grants (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('cgr'::text) NOT NULL,
    business_id uuid NOT NULL,
    customer_id uuid NOT NULL,
    credit_entitlement_id uuid NOT NULL,
    product_id uuid,
    payment_id uuid,
    subscription_id uuid,
    amount numeric(38,28) NOT NULL,
    remaining_amount numeric(38,28) NOT NULL,
    status character varying(16) DEFAULT 'active'::character varying NOT NULL,
    granted_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    api_extensions jsonb DEFAULT '{}'::jsonb NOT NULL,
    source_type character varying(24) DEFAULT 'api'::character varying NOT NULL,
    source_id uuid,
    parent_grant_id uuid,
    rollover_count integer DEFAULT 0 NOT NULL,
    is_expired boolean DEFAULT false NOT NULL,
    is_rolled_over boolean DEFAULT false NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT credit_grants_amount_check CHECK (((amount >= (0)::numeric) AND (remaining_amount >= (0)::numeric))),
    CONSTRAINT credit_grants_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT credit_grants_remaining_check CHECK ((remaining_amount <= amount)),
    CONSTRAINT credit_grants_rollover_count_check CHECK ((rollover_count >= 0)),
    CONSTRAINT credit_grants_source_type_check CHECK (((source_type)::text = ANY ((ARRAY['subscription'::character varying, 'one_time'::character varying, 'addon'::character varying, 'api'::character varying, 'rollover'::character varying])::text[]))),
    CONSTRAINT credit_grants_status_check CHECK (((status)::text = ANY ((ARRAY['active'::character varying, 'exhausted'::character varying, 'expired'::character varying, 'revoked'::character varying])::text[])))
);


--
-- Name: credit_ledger_entries; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.credit_ledger_entries (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('cle'::text) NOT NULL,
    business_id uuid NOT NULL,
    customer_id uuid NOT NULL,
    credit_entitlement_id uuid NOT NULL,
    credit_balance_id uuid NOT NULL,
    entry_type character varying(24) NOT NULL,
    amount numeric(38,28) NOT NULL,
    balance_after numeric(38,28),
    grant_id uuid,
    usage_event_id uuid,
    reference_type character varying(48),
    reference_id uuid,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    api_extensions jsonb DEFAULT '{}'::jsonb NOT NULL,
    brand_id uuid,
    transaction_type character varying(40),
    is_credit boolean,
    balance_before numeric(38,28),
    overage_before numeric(38,28) DEFAULT 0 NOT NULL,
    overage_after numeric(38,28) DEFAULT 0 NOT NULL,
    description text,
    reason text,
    CONSTRAINT credit_ledger_entry_type_check CHECK (((entry_type)::text = ANY ((ARRAY['grant'::character varying, 'usage'::character varying, 'adjustment'::character varying, 'expiration'::character varying, 'reversal'::character varying, 'overage'::character varying])::text[]))),
    CONSTRAINT credit_ledger_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT credit_ledger_transaction_type_check CHECK (((transaction_type IS NULL) OR ((transaction_type)::text = ANY ((ARRAY['credit_added'::character varying, 'credit_deducted'::character varying, 'credit_expired'::character varying, 'credit_rolled_over'::character varying, 'rollover_forfeited'::character varying, 'overage_charged'::character varying, 'overage_reset'::character varying, 'auto_top_up'::character varying, 'manual_adjustment'::character varying, 'refund'::character varying])::text[]))))
);


--
-- Name: customer_blocklist_entries; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.customer_blocklist_entries (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('blk'::text) NOT NULL,
    business_id uuid NOT NULL,
    customer_id uuid,
    identifier_type character varying(24) NOT NULL,
    identifier_hash character varying(128) NOT NULL,
    identifier_display text,
    reason text,
    source character varying(24) DEFAULT 'api'::character varying NOT NULL,
    blocked_by_user_id uuid,
    blocked_at timestamp with time zone DEFAULT now() NOT NULL,
    unblocked_at timestamp with time zone,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    subscriptions_swept boolean,
    cancelled_subscription_ids text[],
    remaining_subscription_ids text[],
    CONSTRAINT customer_blocklist_identifier_type_check CHECK (((identifier_type)::text = ANY ((ARRAY['customer_id'::character varying, 'email'::character varying, 'phone'::character varying, 'payment_method'::character varying, 'custom'::character varying])::text[]))),
    CONSTRAINT customer_blocklist_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT customer_blocklist_source_check CHECK (((source)::text = ANY ((ARRAY['blocklist_page'::character varying, 'customer_page'::character varying, 'payment_page'::character varying, 'dispute_page'::character varying, 'api'::character varying, 'system'::character varying])::text[])))
);


--
-- Name: customer_blocklist_notes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.customer_blocklist_notes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    blocklist_entry_id uuid NOT NULL,
    author_user_id uuid,
    note text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone
);


--
-- Name: customer_payment_methods; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.customer_payment_methods (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('pm'::text) NOT NULL,
    business_id uuid NOT NULL,
    customer_id uuid NOT NULL,
    provider character varying(32) NOT NULL,
    provider_customer_id text,
    provider_payment_method_id text NOT NULL,
    payment_method_type character varying(64),
    card_network character varying(32),
    card_last_four character varying(4),
    card_exp_month smallint,
    card_exp_year smallint,
    card_issuing_country character varying(2),
    recurring_enabled boolean DEFAULT false NOT NULL,
    is_default boolean DEFAULT false NOT NULL,
    status character varying(16) DEFAULT 'active'::character varying NOT NULL,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    payment_method character varying(32),
    card_holder_name text,
    card_type character varying(32),
    last_used_at timestamp with time zone,
    CONSTRAINT customer_payment_methods_country_check CHECK (((card_issuing_country IS NULL) OR ((card_issuing_country)::text ~ '^[A-Z]{2}$'::text))),
    CONSTRAINT customer_payment_methods_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT customer_payment_methods_month_check CHECK (((card_exp_month IS NULL) OR ((card_exp_month >= 1) AND (card_exp_month <= 12)))),
    CONSTRAINT customer_payment_methods_payment_method_check CHECK (((payment_method IS NULL) OR ((payment_method)::text = ANY ((ARRAY['card'::character varying, 'card_redirect'::character varying, 'pay_later'::character varying, 'wallet'::character varying, 'bank_redirect'::character varying, 'bank_transfer'::character varying, 'crypto'::character varying, 'bank_debit'::character varying, 'reward'::character varying, 'real_time_payment'::character varying, 'upi'::character varying, 'voucher'::character varying, 'gift_card'::character varying, 'open_banking'::character varying, 'mobile_payment'::character varying])::text[])))),
    CONSTRAINT customer_payment_methods_status_check CHECK (((status)::text = ANY ((ARRAY['active'::character varying, 'disabled'::character varying, 'expired'::character varying])::text[])))
);


--
-- Name: customer_portal_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.customer_portal_sessions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('cps'::text) NOT NULL,
    business_id uuid NOT NULL,
    customer_id uuid NOT NULL,
    token_hash character varying(128) NOT NULL,
    return_url text,
    expires_at timestamp with time zone NOT NULL,
    consumed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: customer_wallet_ledger_entries; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.customer_wallet_ledger_entries (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('wle'::text) NOT NULL,
    business_id uuid NOT NULL,
    wallet_id uuid NOT NULL,
    customer_id uuid NOT NULL,
    entry_type character varying(24) NOT NULL,
    amount_minor bigint NOT NULL,
    signed_amount_minor bigint NOT NULL,
    currency character varying(3) NOT NULL,
    balance_after_minor bigint,
    reference_type character varying(48),
    reference_id uuid,
    description text,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    event_type character varying(32),
    is_credit boolean,
    before_balance_minor bigint,
    after_balance_minor bigint,
    reason text,
    reference_object_id text,
    CONSTRAINT customer_wallet_ledger_amount_check CHECK ((amount_minor > 0)),
    CONSTRAINT customer_wallet_ledger_currency_check CHECK (((currency)::text ~ '^[A-Z]{3}$'::text)),
    CONSTRAINT customer_wallet_ledger_entry_type_check CHECK (((entry_type)::text = ANY ((ARRAY['credit'::character varying, 'debit'::character varying, 'adjustment'::character varying, 'refund'::character varying, 'reversal'::character varying])::text[]))),
    CONSTRAINT customer_wallet_ledger_event_type_check CHECK (((event_type IS NULL) OR ((event_type)::text = ANY ((ARRAY['payment'::character varying, 'payment_reversal'::character varying, 'refund'::character varying, 'refund_reversal'::character varying, 'dispute'::character varying, 'dispute_reversal'::character varying, 'merchant_adjustment'::character varying])::text[])))),
    CONSTRAINT customer_wallet_ledger_metadata_check CHECK (public.hakede_metadata_valid(metadata))
);


--
-- Name: customer_wallets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.customer_wallets (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('wal'::text) NOT NULL,
    business_id uuid NOT NULL,
    customer_id uuid NOT NULL,
    currency character varying(3) NOT NULL,
    balance_minor bigint DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT customer_wallets_currency_check CHECK (((currency)::text ~ '^[A-Z]{3}$'::text))
);


--
-- Name: customers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.customers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('cus'::text) NOT NULL,
    business_id uuid NOT NULL,
    name character varying(255) NOT NULL,
    email character varying(320) NOT NULL,
    phone_number character varying(32),
    status character varying(16) DEFAULT 'active'::character varying NOT NULL,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    blocked_at timestamp with time zone,
    deleted_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    api_extensions jsonb DEFAULT '{}'::jsonb NOT NULL,
    CONSTRAINT customers_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT customers_status_check CHECK (((status)::text = ANY ((ARRAY['active'::character varying, 'blocked'::character varying, 'deleted'::character varying])::text[])))
);


--
-- Name: discount_currency_options; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.discount_currency_options (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    discount_id uuid NOT NULL,
    currency character varying(3) NOT NULL,
    max_amount_possible bigint,
    minimum_subtotal bigint DEFAULT 0 NOT NULL,
    is_default boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT discount_currency_options_currency_check CHECK (((currency)::text ~ '^[A-Z]{3}$'::text)),
    CONSTRAINT discount_currency_options_max_check CHECK (((max_amount_possible IS NULL) OR (max_amount_possible > 0))),
    CONSTRAINT discount_currency_options_minimum_check CHECK ((minimum_subtotal >= 0))
);


--
-- Name: discount_customers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.discount_customers (
    business_id uuid NOT NULL,
    discount_id uuid NOT NULL,
    customer_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: discount_products; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.discount_products (
    business_id uuid NOT NULL,
    discount_id uuid NOT NULL,
    product_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: discount_redemptions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.discount_redemptions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('drd'::text) NOT NULL,
    business_id uuid NOT NULL,
    discount_id uuid NOT NULL,
    customer_id uuid,
    checkout_session_id uuid,
    payment_id uuid,
    amount_minor bigint NOT NULL,
    currency character varying(3) NOT NULL,
    status character varying(16) DEFAULT 'applied'::character varying NOT NULL,
    redeemed_at timestamp with time zone DEFAULT now() NOT NULL,
    reversed_at timestamp with time zone,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    "position" integer DEFAULT 0 NOT NULL,
    cycles_remaining integer,
    CONSTRAINT discount_redemptions_amount_check CHECK ((amount_minor >= 0)),
    CONSTRAINT discount_redemptions_currency_check CHECK (((currency)::text ~ '^[A-Z]{3}$'::text)),
    CONSTRAINT discount_redemptions_cycles_remaining_check CHECK (((cycles_remaining IS NULL) OR (cycles_remaining >= 0))),
    CONSTRAINT discount_redemptions_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT discount_redemptions_position_check CHECK (("position" >= 0)),
    CONSTRAINT discount_redemptions_status_check CHECK (((status)::text = ANY ((ARRAY['applied'::character varying, 'reversed'::character varying])::text[])))
);


--
-- Name: discounts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.discounts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('dsc'::text) NOT NULL,
    business_id uuid NOT NULL,
    code character varying(80) DEFAULT upper(substr(replace((gen_random_uuid())::text, '-'::text, ''::text), 1, 16)) NOT NULL,
    name character varying(255),
    discount_type character varying(16) NOT NULL,
    percentage_bps integer,
    amount_minor bigint,
    currency character varying(3),
    max_redemptions integer,
    max_redemptions_per_customer integer,
    starts_at timestamp with time zone,
    ends_at timestamp with time zone,
    status character varying(16) DEFAULT 'active'::character varying NOT NULL,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    api_extensions jsonb DEFAULT '{}'::jsonb NOT NULL,
    amount_bps integer NOT NULL,
    customer_eligibility character varying(24) DEFAULT 'any'::character varying NOT NULL,
    preserve_on_plan_change boolean DEFAULT false NOT NULL,
    subscription_cycles integer,
    usage_limit integer,
    per_customer_usage_limit integer,
    times_used integer DEFAULT 0 NOT NULL,
    CONSTRAINT discounts_amount_bps_check CHECK (((amount_bps >= 1) AND (amount_bps <= 10000))),
    CONSTRAINT discounts_amount_check CHECK (((amount_minor IS NULL) OR (amount_minor >= 0))),
    CONSTRAINT discounts_currency_check CHECK (((currency IS NULL) OR ((currency)::text ~ '^[A-Z]{3}$'::text))),
    CONSTRAINT discounts_customer_eligibility_check CHECK (((customer_eligibility)::text = ANY ((ARRAY['any'::character varying, 'first_time'::character varying, 'existing'::character varying, 'specific'::character varying])::text[]))),
    CONSTRAINT discounts_max_customer_redemptions_check CHECK (((max_redemptions_per_customer IS NULL) OR (max_redemptions_per_customer > 0))),
    CONSTRAINT discounts_max_redemptions_check CHECK (((max_redemptions IS NULL) OR (max_redemptions > 0))),
    CONSTRAINT discounts_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT discounts_per_customer_usage_limit_api_check CHECK (((per_customer_usage_limit IS NULL) OR (per_customer_usage_limit >= 1))),
    CONSTRAINT discounts_percentage_check CHECK (((percentage_bps IS NULL) OR ((percentage_bps >= 1) AND (percentage_bps <= 10000)))),
    CONSTRAINT discounts_status_check CHECK (((status)::text = ANY ((ARRAY['active'::character varying, 'disabled'::character varying, 'archived'::character varying])::text[]))),
    CONSTRAINT discounts_subscription_cycles_check CHECK (((subscription_cycles IS NULL) OR (subscription_cycles > 0))),
    CONSTRAINT discounts_times_used_check CHECK ((times_used >= 0)),
    CONSTRAINT discounts_type_check CHECK (((discount_type)::text = ANY ((ARRAY['percentage'::character varying, 'flat'::character varying])::text[]))),
    CONSTRAINT discounts_usage_limit_api_check CHECK (((usage_limit IS NULL) OR (usage_limit >= 1))),
    CONSTRAINT discounts_usage_limits_shape_check CHECK (((usage_limit IS NULL) OR (per_customer_usage_limit IS NULL) OR (per_customer_usage_limit <= usage_limit))),
    CONSTRAINT discounts_window_check CHECK (((starts_at IS NULL) OR (ends_at IS NULL) OR (starts_at < ends_at)))
);


--
-- Name: disputes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.disputes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('dsp'::text) NOT NULL,
    business_id uuid NOT NULL,
    payment_id uuid NOT NULL,
    provider character varying(32) NOT NULL,
    provider_dispute_id text,
    stage character varying(32) DEFAULT 'dispute'::character varying NOT NULL,
    status character varying(32) NOT NULL,
    reason character varying(128),
    amount_minor bigint NOT NULL,
    currency character varying(3) NOT NULL,
    is_resolved_by_rdr boolean,
    evidence_due_at timestamp with time zone,
    remarks text,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    opened_at timestamp with time zone DEFAULT now() NOT NULL,
    resolved_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    api_extensions jsonb DEFAULT '{}'::jsonb NOT NULL,
    CONSTRAINT disputes_amount_check CHECK ((amount_minor > 0)),
    CONSTRAINT disputes_currency_check CHECK (((currency)::text ~ '^[A-Z]{3}$'::text)),
    CONSTRAINT disputes_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT disputes_stage_check CHECK (((stage)::text = ANY ((ARRAY['pre_dispute'::character varying, 'dispute'::character varying, 'pre_arbitration'::character varying])::text[]))),
    CONSTRAINT disputes_status_check CHECK (((status)::text = ANY ((ARRAY['dispute_opened'::character varying, 'dispute_expired'::character varying, 'dispute_accepted'::character varying, 'dispute_cancelled'::character varying, 'dispute_challenged'::character varying, 'dispute_won'::character varying, 'dispute_lost'::character varying])::text[])))
);


--
-- Name: entitlement_files; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.entitlement_files (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('efile'::text) NOT NULL,
    business_id uuid NOT NULL,
    entitlement_id uuid NOT NULL,
    object_key text NOT NULL,
    file_name text NOT NULL,
    mime_type character varying(160),
    size_bytes bigint,
    checksum_sha256 character varying(64),
    encryption_key_version character varying(32),
    encryption_iv character varying(64),
    encryption_tag character varying(64),
    status character varying(16) DEFAULT 'active'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    CONSTRAINT entitlement_files_size_check CHECK (((size_bytes IS NULL) OR (size_bytes >= 0))),
    CONSTRAINT entitlement_files_status_check CHECK (((status)::text = ANY ((ARRAY['active'::character varying, 'deleted'::character varying])::text[])))
);


--
-- Name: entitlement_grants; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.entitlement_grants (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('grt'::text) NOT NULL,
    business_id uuid NOT NULL,
    entitlement_id uuid NOT NULL,
    customer_id uuid NOT NULL,
    product_id uuid,
    payment_id uuid,
    subscription_id uuid,
    status character varying(16) DEFAULT 'Pending'::character varying NOT NULL,
    granted_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone,
    revoked_at timestamp with time zone,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    api_extensions jsonb DEFAULT '{}'::jsonb NOT NULL,
    brand_id uuid,
    delivered_at timestamp with time zone,
    error_code character varying(128),
    error_message text,
    oauth_url text,
    oauth_expires_at timestamp with time zone,
    revocation_reason text,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT entitlement_grants_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT entitlement_grants_status_check CHECK (((status)::text = ANY ((ARRAY['Pending'::character varying, 'Delivered'::character varying, 'Failed'::character varying, 'Revoked'::character varying])::text[])))
);


--
-- Name: entitlements; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.entitlements (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('ent'::text) NOT NULL,
    business_id uuid NOT NULL,
    name character varying(255) NOT NULL,
    description text,
    entitlement_type character varying(24) NOT NULL,
    status character varying(16) DEFAULT 'active'::character varying NOT NULL,
    configuration jsonb DEFAULT '{}'::jsonb NOT NULL,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    api_extensions jsonb DEFAULT '{}'::jsonb NOT NULL,
    CONSTRAINT entitlements_configuration_check CHECK ((jsonb_typeof(configuration) = 'object'::text)),
    CONSTRAINT entitlements_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT entitlements_status_check CHECK (((status)::text = ANY ((ARRAY['active'::character varying, 'archived'::character varying])::text[]))),
    CONSTRAINT entitlements_type_check CHECK (((entitlement_type)::text = ANY ((ARRAY['discord'::character varying, 'telegram'::character varying, 'github'::character varying, 'figma'::character varying, 'framer'::character varying, 'notion'::character varying, 'digital_files'::character varying, 'license_key'::character varying, 'feature_flag'::character varying])::text[])))
);


--
-- Name: fund_holds; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.fund_holds (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('hold'::text) NOT NULL,
    business_id uuid NOT NULL,
    payment_id uuid,
    dispute_id uuid,
    reason character varying(64) NOT NULL,
    status character varying(16) DEFAULT 'active'::character varying NOT NULL,
    amount_minor bigint NOT NULL,
    currency character varying(3) NOT NULL,
    hold_ledger_transaction_id uuid,
    release_ledger_transaction_id uuid,
    release_at timestamp with time zone,
    released_at timestamp with time zone,
    details jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT fund_holds_amount_check CHECK ((amount_minor > 0)),
    CONSTRAINT fund_holds_currency_check CHECK (((currency)::text ~ '^[A-Z]{3}$'::text)),
    CONSTRAINT fund_holds_status_check CHECK (((status)::text = ANY ((ARRAY['active'::character varying, 'released'::character varying, 'captured'::character varying, 'cancelled'::character varying])::text[])))
);


--
-- Name: idempotency_records; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.idempotency_records (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    api_key_id uuid,
    idempotency_key character varying(255) NOT NULL,
    operation character varying(120) NOT NULL,
    request_hash character varying(128) NOT NULL,
    response_status integer,
    response_headers jsonb,
    response_body jsonb,
    resource_type character varying(64),
    resource_id uuid,
    state character varying(16) DEFAULT 'processing'::character varying NOT NULL,
    locked_at timestamp with time zone,
    expires_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT idempotency_records_state_check CHECK (((state)::text = ANY ((ARRAY['processing'::character varying, 'completed'::character varying, 'failed'::character varying])::text[])))
);


--
-- Name: identity_verification_submissions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.identity_verification_submissions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    verification_case_id uuid NOT NULL,
    version integer NOT NULL,
    status public.verification_status DEFAULT 'draft'::public.verification_status NOT NULL,
    submitted_by_user_id uuid,
    first_name character varying(100),
    last_name character varying(100),
    national_id_ciphertext text,
    national_id_blind_index character varying(64),
    national_id_last_four character varying(4),
    birth_date date,
    residence_document_object_key text,
    residence_document_content_type character varying(100),
    residence_document_size_bytes integer,
    residence_document_sha256 character varying(64),
    submitted_at timestamp with time zone,
    reviewed_at timestamp with time zone,
    reviewed_by_user_id uuid,
    review_note text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    residence_document_encryption_key_version character varying(32),
    residence_document_encryption_iv character varying(32),
    residence_document_encryption_tag character varying(32)
);


--
-- Name: invoices; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.invoices (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('inv'::text) NOT NULL,
    business_id uuid NOT NULL,
    customer_id uuid,
    payment_id uuid,
    provider character varying(32),
    provider_invoice_id text,
    invoice_number character varying(120),
    status character varying(16) DEFAULT 'draft'::character varying NOT NULL,
    currency character varying(3) NOT NULL,
    subtotal_amount_minor bigint DEFAULT 0 NOT NULL,
    discount_amount_minor bigint DEFAULT 0 NOT NULL,
    tax_amount_minor bigint DEFAULT 0 NOT NULL,
    total_amount_minor bigint DEFAULT 0 NOT NULL,
    billing_snapshot jsonb DEFAULT '{}'::jsonb NOT NULL,
    tax_snapshot jsonb DEFAULT '{}'::jsonb NOT NULL,
    pdf_object_key text,
    issued_at timestamp with time zone,
    paid_at timestamp with time zone,
    voided_at timestamp with time zone,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT invoices_amounts_check CHECK (((subtotal_amount_minor >= 0) AND (discount_amount_minor >= 0) AND (tax_amount_minor >= 0) AND (total_amount_minor >= 0))),
    CONSTRAINT invoices_billing_snapshot_check CHECK ((jsonb_typeof(billing_snapshot) = 'object'::text)),
    CONSTRAINT invoices_currency_check CHECK (((currency)::text ~ '^[A-Z]{3}$'::text)),
    CONSTRAINT invoices_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT invoices_status_check CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'issued'::character varying, 'paid'::character varying, 'voided'::character varying, 'refunded'::character varying])::text[]))),
    CONSTRAINT invoices_tax_snapshot_check CHECK ((jsonb_typeof(tax_snapshot) = 'object'::text))
);


--
-- Name: legal_documents; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.legal_documents (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    key character varying(128) NOT NULL,
    version character varying(64) NOT NULL,
    url text NOT NULL,
    content_hash character varying(128) NOT NULL,
    published_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: license_key_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.license_key_events (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    license_key_id uuid NOT NULL,
    license_key_instance_id uuid,
    event_type character varying(24) NOT NULL,
    success boolean NOT NULL,
    reason text,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT license_key_events_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT license_key_events_type_check CHECK (((event_type)::text = ANY ((ARRAY['created'::character varying, 'validated'::character varying, 'activated'::character varying, 'deactivated'::character varying, 'updated'::character varying, 'revoked'::character varying, 'expired'::character varying])::text[])))
);


--
-- Name: license_key_instances; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.license_key_instances (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('lin'::text) NOT NULL,
    business_id uuid NOT NULL,
    license_key_id uuid NOT NULL,
    instance_name character varying(255) NOT NULL,
    fingerprint_hash character varying(128),
    status character varying(16) DEFAULT 'active'::character varying NOT NULL,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    activated_at timestamp with time zone DEFAULT now() NOT NULL,
    deactivated_at timestamp with time zone,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    api_extensions jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT license_key_instances_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT license_key_instances_status_check CHECK (((status)::text = ANY ((ARRAY['active'::character varying, 'deactivated'::character varying])::text[])))
);


--
-- Name: license_keys; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.license_keys (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('lic'::text) NOT NULL,
    business_id uuid NOT NULL,
    entitlement_grant_id uuid,
    entitlement_id uuid,
    customer_id uuid NOT NULL,
    product_id uuid,
    subscription_id uuid,
    source character varying(16) DEFAULT 'auto'::character varying NOT NULL,
    status character varying(16) DEFAULT 'active'::character varying NOT NULL,
    key_ciphertext text NOT NULL,
    key_hash character varying(128) NOT NULL,
    key_last_four character varying(4),
    encryption_key_version character varying(32) NOT NULL,
    encryption_iv character varying(64) NOT NULL,
    encryption_tag character varying(64) NOT NULL,
    activation_limit integer,
    activation_count integer DEFAULT 0 NOT NULL,
    activation_message text,
    expires_at timestamp with time zone,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    api_extensions jsonb DEFAULT '{}'::jsonb NOT NULL,
    brand_id uuid,
    payment_id uuid,
    CONSTRAINT license_keys_activation_count_check CHECK ((activation_count >= 0)),
    CONSTRAINT license_keys_activation_limit_check CHECK (((activation_limit IS NULL) OR (activation_limit >= 0))),
    CONSTRAINT license_keys_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT license_keys_source_check CHECK (((source)::text = ANY ((ARRAY['auto'::character varying, 'import'::character varying, 'manual'::character varying])::text[]))),
    CONSTRAINT license_keys_status_check CHECK (((status)::text = ANY ((ARRAY['active'::character varying, 'expired'::character varying, 'disabled'::character varying])::text[])))
);


--
-- Name: localized_prices; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.localized_prices (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('lpr'::text) NOT NULL,
    business_id uuid NOT NULL,
    price_id uuid NOT NULL,
    country_code character varying(2),
    currency character varying(3) NOT NULL,
    amount_minor bigint NOT NULL,
    tax_inclusive boolean,
    active boolean DEFAULT true NOT NULL,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    api_extensions jsonb DEFAULT '{}'::jsonb NOT NULL,
    product_id uuid NOT NULL,
    mode character varying(16) NOT NULL,
    archived_at timestamp with time zone,
    CONSTRAINT localized_prices_amount_check CHECK ((amount_minor >= 0)),
    CONSTRAINT localized_prices_country_check CHECK (((country_code IS NULL) OR ((country_code)::text ~ '^[A-Z]{2}$'::text))),
    CONSTRAINT localized_prices_currency_check CHECK (((currency)::text ~ '^[A-Z]{3}$'::text)),
    CONSTRAINT localized_prices_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT localized_prices_mode_check CHECK (((mode)::text = ANY ((ARRAY['by_currency'::character varying, 'by_country'::character varying])::text[]))),
    CONSTRAINT localized_prices_mode_country_shape_check CHECK (((((mode)::text = 'by_currency'::text) AND (country_code IS NULL)) OR (((mode)::text = 'by_country'::text) AND (country_code IS NOT NULL))))
);


--
-- Name: meter_usage_records; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.meter_usage_records (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    usage_event_id uuid NOT NULL,
    meter_id uuid NOT NULL,
    measured_quantity numeric(30,12) NOT NULL,
    match_details jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT meter_usage_records_details_check CHECK ((jsonb_typeof(match_details) = 'object'::text)),
    CONSTRAINT meter_usage_records_quantity_check CHECK ((measured_quantity >= (0)::numeric))
);


--
-- Name: meters; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.meters (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('mtr'::text) NOT NULL,
    business_id uuid NOT NULL,
    name character varying(255) NOT NULL,
    description text,
    event_name character varying(120) NOT NULL,
    measurement_unit character varying(64) NOT NULL,
    aggregation_method character varying(24) DEFAULT 'sum'::character varying NOT NULL,
    filter_definition jsonb DEFAULT '{}'::jsonb NOT NULL,
    status character varying(16) DEFAULT 'active'::character varying NOT NULL,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    archived_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    api_extensions jsonb DEFAULT '{}'::jsonb NOT NULL,
    aggregation_key character varying(100),
    CONSTRAINT meters_aggregation_key_shape_check CHECK ((((aggregation_method)::text = 'count'::text) OR (((aggregation_method)::text = ANY ((ARRAY['sum'::character varying, 'max'::character varying, 'last'::character varying])::text[])) AND (aggregation_key IS NOT NULL)))),
    CONSTRAINT meters_aggregation_method_check CHECK (((aggregation_method)::text = ANY ((ARRAY['count'::character varying, 'sum'::character varying, 'max'::character varying, 'last'::character varying])::text[]))),
    CONSTRAINT meters_filter_definition_check CHECK ((jsonb_typeof(filter_definition) = 'object'::text)),
    CONSTRAINT meters_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT meters_status_check CHECK (((status)::text = ANY ((ARRAY['active'::character varying, 'archived'::character varying])::text[])))
);


--
-- Name: outbox_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.outbox_events (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('obe'::text) NOT NULL,
    business_id uuid,
    aggregate_type character varying(64) NOT NULL,
    aggregate_id uuid NOT NULL,
    event_type character varying(160) NOT NULL,
    payload jsonb NOT NULL,
    status character varying(16) DEFAULT 'pending'::character varying NOT NULL,
    attempt_count integer DEFAULT 0 NOT NULL,
    available_at timestamp with time zone DEFAULT now() NOT NULL,
    locked_at timestamp with time zone,
    locked_by text,
    last_error text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    processed_at timestamp with time zone,
    event_timestamp timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT outbox_events_attempt_count_check CHECK ((attempt_count >= 0)),
    CONSTRAINT outbox_events_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'processing'::character varying, 'processed'::character varying, 'failed'::character varying, 'dead'::character varying])::text[])))
);


--
-- Name: payment_attempts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payment_attempts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('pat'::text) NOT NULL,
    business_id uuid NOT NULL,
    payment_id uuid NOT NULL,
    attempt_number integer NOT NULL,
    provider character varying(32) NOT NULL,
    provider_attempt_id text,
    provider_idempotency_key text,
    status character varying(24) NOT NULL,
    requires_action boolean DEFAULT false NOT NULL,
    action_type character varying(64),
    action_data jsonb,
    provider_reference_data jsonb DEFAULT '{}'::jsonb NOT NULL,
    failure_code character varying(128),
    failure_class character varying(16),
    retryable boolean,
    failure_message text,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    finished_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT payment_attempts_attempt_check CHECK ((attempt_number > 0)),
    CONSTRAINT payment_attempts_failure_class_check CHECK (((failure_class IS NULL) OR ((failure_class)::text = ANY ((ARRAY['soft'::character varying, 'hard'::character varying, 'system'::character varying, 'unknown'::character varying])::text[])))),
    CONSTRAINT payment_attempts_reference_data_check CHECK ((jsonb_typeof(provider_reference_data) = 'object'::text)),
    CONSTRAINT payment_attempts_status_check CHECK (((status)::text = ANY ((ARRAY['created'::character varying, 'processing'::character varying, 'requires_action'::character varying, 'succeeded'::character varying, 'failed'::character varying, 'unknown'::character varying])::text[])))
);


--
-- Name: payment_custom_field_responses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payment_custom_field_responses (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    payment_id uuid NOT NULL,
    field_key character varying(120) NOT NULL,
    field_label text,
    field_type character varying(24),
    value jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: payment_fee_components; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payment_fee_components (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    payment_id uuid NOT NULL,
    fee_type character varying(40) NOT NULL,
    provider character varying(32),
    amount_minor bigint NOT NULL,
    currency character varying(3) NOT NULL,
    details jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT payment_fee_components_amount_check CHECK ((amount_minor >= 0)),
    CONSTRAINT payment_fee_components_currency_check CHECK (((currency)::text ~ '^[A-Z]{3}$'::text))
);


--
-- Name: payment_line_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payment_line_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    payment_id uuid NOT NULL,
    checkout_item_id uuid,
    product_id uuid,
    addon_id uuid,
    item_type character varying(24) NOT NULL,
    name_snapshot character varying(255) NOT NULL,
    quantity numeric(30,12) DEFAULT 1 NOT NULL,
    unit_amount_minor bigint NOT NULL,
    subtotal_amount_minor bigint NOT NULL,
    discount_amount_minor bigint DEFAULT 0 NOT NULL,
    tax_amount_minor bigint DEFAULT 0 NOT NULL,
    total_amount_minor bigint NOT NULL,
    currency character varying(3) NOT NULL,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    description_snapshot text,
    refundable_amount_minor bigint NOT NULL,
    CONSTRAINT payment_line_items_amounts_check CHECK (((unit_amount_minor >= 0) AND (subtotal_amount_minor >= 0) AND (discount_amount_minor >= 0) AND (tax_amount_minor >= 0) AND (total_amount_minor >= 0))),
    CONSTRAINT payment_line_items_currency_check CHECK (((currency)::text ~ '^[A-Z]{3}$'::text)),
    CONSTRAINT payment_line_items_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT payment_line_items_quantity_check CHECK ((quantity > (0)::numeric)),
    CONSTRAINT payment_line_items_refundable_check CHECK (((refundable_amount_minor >= 0) AND (refundable_amount_minor <= total_amount_minor))),
    CONSTRAINT payment_line_items_type_check CHECK (((item_type)::text = ANY ((ARRAY['product'::character varying, 'addon'::character varying, 'credit'::character varying, 'adjustment'::character varying])::text[])))
);


--
-- Name: payments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('pay'::text) NOT NULL,
    business_id uuid NOT NULL,
    brand_id uuid,
    checkout_session_id uuid,
    customer_id uuid,
    provider character varying(32) NOT NULL,
    provider_payment_id text,
    provider_status text,
    status character varying(32) DEFAULT 'requires_confirmation'::character varying NOT NULL,
    total_amount_minor bigint NOT NULL,
    tax_amount_minor bigint DEFAULT 0 NOT NULL,
    refunded_amount_minor bigint DEFAULT 0 NOT NULL,
    disputed_amount_minor bigint DEFAULT 0 NOT NULL,
    processor_fee_amount_minor bigint DEFAULT 0 NOT NULL,
    platform_revenue_amount_minor bigint DEFAULT 0 NOT NULL,
    supplier_payable_amount_minor bigint DEFAULT 0 NOT NULL,
    currency character varying(3) NOT NULL,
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
    retry_attempt integer DEFAULT 0 NOT NULL,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    succeeded_at timestamp with time zone,
    failed_at timestamp with time zone,
    cancelled_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    api_extensions jsonb DEFAULT '{}'::jsonb NOT NULL,
    billing_snapshot jsonb DEFAULT '{}'::jsonb NOT NULL,
    customer_business_name text,
    tax_id text,
    subscription_id uuid,
    invoice_id uuid,
    payment_link text,
    digital_products_delivered boolean DEFAULT false NOT NULL,
    is_update_payment_method boolean DEFAULT false NOT NULL,
    settlement_tax_amount_minor bigint,
    request_options jsonb DEFAULT '{}'::jsonb NOT NULL,
    CONSTRAINT payments_amounts_check CHECK (((total_amount_minor >= 0) AND (tax_amount_minor >= 0) AND (refunded_amount_minor >= 0) AND (disputed_amount_minor >= 0) AND (processor_fee_amount_minor >= 0) AND (platform_revenue_amount_minor >= 0) AND (supplier_payable_amount_minor >= 0))),
    CONSTRAINT payments_billing_snapshot_check CHECK ((jsonb_typeof(billing_snapshot) = 'object'::text)),
    CONSTRAINT payments_card_country_check CHECK (((card_issuing_country IS NULL) OR ((card_issuing_country)::text ~ '^[A-Z]{2}$'::text))),
    CONSTRAINT payments_currency_check CHECK (((currency)::text ~ '^[A-Z]{3}$'::text)),
    CONSTRAINT payments_failure_class_check CHECK (((failure_class IS NULL) OR ((failure_class)::text = ANY ((ARRAY['soft'::character varying, 'hard'::character varying, 'system'::character varying, 'unknown'::character varying])::text[])))),
    CONSTRAINT payments_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT payments_request_options_check CHECK ((jsonb_typeof(request_options) = 'object'::text)),
    CONSTRAINT payments_retry_attempt_check CHECK ((retry_attempt >= 0)),
    CONSTRAINT payments_settlement_currency_check CHECK (((settlement_currency IS NULL) OR ((settlement_currency)::text ~ '^[A-Z]{3}$'::text))),
    CONSTRAINT payments_settlement_tax_check CHECK (((settlement_tax_amount_minor IS NULL) OR (settlement_tax_amount_minor >= 0))),
    CONSTRAINT payments_status_check CHECK (((status)::text = ANY ((ARRAY['succeeded'::character varying, 'failed'::character varying, 'cancelled'::character varying, 'processing'::character varying, 'requires_customer_action'::character varying, 'requires_merchant_action'::character varying, 'requires_payment_method'::character varying, 'requires_confirmation'::character varying, 'requires_capture'::character varying, 'partially_captured'::character varying, 'partially_captured_and_capturable'::character varying])::text[])))
);


--
-- Name: payout_documents; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payout_documents (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    payout_id uuid NOT NULL,
    document_type character varying(24) DEFAULT 'invoice'::character varying NOT NULL,
    object_key text NOT NULL,
    content_type character varying(160) DEFAULT 'application/pdf'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: payout_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payout_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    payout_id uuid NOT NULL,
    reference_type character varying(48) NOT NULL,
    reference_id uuid,
    event_type character varying(80),
    amount_minor bigint NOT NULL,
    currency character varying(3) NOT NULL,
    details jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    balance_ledger_entry_id uuid,
    original_amount_minor bigint,
    original_currency character varying(3),
    usd_equivalent_amount_minor bigint,
    payout_currency_amount_minor bigint,
    description text,
    reference_object_id text,
    CONSTRAINT payout_items_currency_check CHECK (((currency)::text ~ '^[A-Z]{3}$'::text)),
    CONSTRAINT payout_items_original_currency_check CHECK (((original_currency IS NULL) OR ((original_currency)::text ~ '^[A-Z]{3}$'::text)))
);


--
-- Name: payouts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payouts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('pyt'::text) NOT NULL,
    business_id uuid NOT NULL,
    payout_account_id uuid,
    provider character varying(32) NOT NULL,
    provider_payout_id text,
    status character varying(24) DEFAULT 'pending'::character varying NOT NULL,
    currency character varying(3) NOT NULL,
    gross_amount_minor bigint NOT NULL,
    fee_amount_minor bigint DEFAULT 0 NOT NULL,
    net_amount_minor bigint NOT NULL,
    ledger_transaction_id uuid,
    failure_code character varying(128),
    failure_message text,
    requested_at timestamp with time zone DEFAULT now() NOT NULL,
    estimated_arrival_at timestamp with time zone,
    paid_at timestamp with time zone,
    failed_at timestamp with time zone,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    api_extensions jsonb DEFAULT '{}'::jsonb NOT NULL,
    payment_method character varying(64) DEFAULT 'bank_transfer'::character varying NOT NULL,
    name text,
    remarks text,
    tax_amount_minor bigint DEFAULT 0 NOT NULL,
    refunds_amount_minor bigint DEFAULT 0 NOT NULL,
    chargebacks_amount_minor bigint DEFAULT 0 NOT NULL,
    payout_document_object_key text,
    public_status character varying(24) DEFAULT 'not_initiated'::character varying NOT NULL,
    CONSTRAINT payouts_amounts_check CHECK (((gross_amount_minor >= 0) AND (fee_amount_minor >= 0) AND (net_amount_minor >= 0) AND (net_amount_minor <= gross_amount_minor))),
    CONSTRAINT payouts_api_aggregate_amounts_check CHECK (((tax_amount_minor >= 0) AND (refunds_amount_minor >= 0) AND (chargebacks_amount_minor >= 0))),
    CONSTRAINT payouts_currency_check CHECK (((currency)::text ~ '^[A-Z]{3}$'::text)),
    CONSTRAINT payouts_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT payouts_public_status_check CHECK (((public_status)::text = ANY ((ARRAY['not_initiated'::character varying, 'in_progress'::character varying, 'on_hold'::character varying, 'failed'::character varying, 'success'::character varying])::text[]))),
    CONSTRAINT payouts_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'processing'::character varying, 'paid'::character varying, 'failed'::character varying, 'cancelled'::character varying, 'reversed'::character varying])::text[])))
);


--
-- Name: price_tiers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.price_tiers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    price_id uuid NOT NULL,
    tier_order integer NOT NULL,
    up_to numeric(30,12),
    unit_amount_decimal numeric(30,12),
    flat_amount_minor bigint,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT price_tiers_flat_check CHECK (((flat_amount_minor IS NULL) OR (flat_amount_minor >= 0))),
    CONSTRAINT price_tiers_order_check CHECK ((tier_order >= 0)),
    CONSTRAINT price_tiers_unit_check CHECK (((unit_amount_decimal IS NULL) OR (unit_amount_decimal >= (0)::numeric))),
    CONSTRAINT price_tiers_up_to_check CHECK (((up_to IS NULL) OR (up_to > (0)::numeric)))
);


--
-- Name: product_addons; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.product_addons (
    business_id uuid NOT NULL,
    product_id uuid NOT NULL,
    addon_id uuid NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    required boolean DEFAULT false NOT NULL,
    min_quantity integer DEFAULT 0 NOT NULL,
    max_quantity integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT product_addons_max_quantity_check CHECK (((max_quantity IS NULL) OR (max_quantity >= min_quantity))),
    CONSTRAINT product_addons_min_quantity_check CHECK ((min_quantity >= 0))
);


--
-- Name: product_assets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.product_assets (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('ast'::text) NOT NULL,
    business_id uuid NOT NULL,
    product_id uuid NOT NULL,
    asset_type character varying(16) NOT NULL,
    object_key text NOT NULL,
    file_name text,
    mime_type character varying(160),
    size_bytes bigint,
    checksum_sha256 character varying(64),
    sort_order integer DEFAULT 0 NOT NULL,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT product_assets_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT product_assets_size_check CHECK (((size_bytes IS NULL) OR (size_bytes >= 0))),
    CONSTRAINT product_assets_type_check CHECK (((asset_type)::text = ANY ((ARRAY['image'::character varying, 'file'::character varying])::text[])))
);


--
-- Name: product_collection_assets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.product_collection_assets (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    collection_id uuid NOT NULL,
    object_key text NOT NULL,
    file_name text,
    mime_type character varying(160),
    size_bytes bigint,
    checksum_sha256 character varying(64),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT product_collection_assets_size_check CHECK (((size_bytes IS NULL) OR (size_bytes >= 0)))
);


--
-- Name: product_collection_groups; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.product_collection_groups (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('cgrp'::text) NOT NULL,
    business_id uuid NOT NULL,
    collection_id uuid NOT NULL,
    name character varying(255),
    description text,
    sort_order integer DEFAULT 0 NOT NULL,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    status boolean DEFAULT true NOT NULL,
    CONSTRAINT product_collection_groups_metadata_check CHECK (public.hakede_metadata_valid(metadata))
);


--
-- Name: product_collection_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.product_collection_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    group_id uuid NOT NULL,
    product_id uuid NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    status boolean DEFAULT true NOT NULL,
    CONSTRAINT product_collection_items_metadata_check CHECK (public.hakede_metadata_valid(metadata))
);


--
-- Name: product_collections; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.product_collections (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('col'::text) NOT NULL,
    business_id uuid NOT NULL,
    brand_id uuid,
    name character varying(255) NOT NULL,
    description text,
    status character varying(16) DEFAULT 'active'::character varying NOT NULL,
    image_object_key text,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    archived_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    api_extensions jsonb DEFAULT '{}'::jsonb NOT NULL,
    effective_at_on_downgrade character varying(32),
    effective_at_on_upgrade character varying(32),
    on_payment_failure character varying(32),
    proration_billing_mode_on_downgrade character varying(40),
    proration_billing_mode_on_upgrade character varying(40),
    primary_image_asset_id uuid,
    CONSTRAINT product_collections_effective_downgrade_check CHECK (((effective_at_on_downgrade IS NULL) OR ((effective_at_on_downgrade)::text = ANY ((ARRAY['immediately'::character varying, 'next_billing_date'::character varying])::text[])))),
    CONSTRAINT product_collections_effective_upgrade_check CHECK (((effective_at_on_upgrade IS NULL) OR ((effective_at_on_upgrade)::text = ANY ((ARRAY['immediately'::character varying, 'next_billing_date'::character varying])::text[])))),
    CONSTRAINT product_collections_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT product_collections_payment_failure_check CHECK (((on_payment_failure IS NULL) OR ((on_payment_failure)::text = ANY ((ARRAY['prevent_change'::character varying, 'apply_change'::character varying])::text[])))),
    CONSTRAINT product_collections_proration_downgrade_check CHECK (((proration_billing_mode_on_downgrade IS NULL) OR ((proration_billing_mode_on_downgrade)::text = ANY ((ARRAY['prorated_immediately'::character varying, 'full_immediately'::character varying, 'difference_immediately'::character varying, 'do_not_bill'::character varying])::text[])))),
    CONSTRAINT product_collections_proration_upgrade_check CHECK (((proration_billing_mode_on_upgrade IS NULL) OR ((proration_billing_mode_on_upgrade)::text = ANY ((ARRAY['prorated_immediately'::character varying, 'full_immediately'::character varying, 'difference_immediately'::character varying, 'do_not_bill'::character varying])::text[])))),
    CONSTRAINT product_collections_status_check CHECK (((status)::text = ANY ((ARRAY['active'::character varying, 'archived'::character varying])::text[])))
);


--
-- Name: product_credit_entitlements; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.product_credit_entitlements (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    product_id uuid NOT NULL,
    credit_entitlement_id uuid NOT NULL,
    credits_amount numeric(38,28) NOT NULL,
    currency character varying(3),
    expires_after_days integer,
    rollover_enabled boolean DEFAULT false NOT NULL,
    max_rollover_count integer,
    overage_enabled boolean DEFAULT false NOT NULL,
    overage_behavior character varying(32),
    proration_behavior character varying(32),
    low_balance_threshold_percent integer,
    trial_credits_expire_after_trial boolean DEFAULT false NOT NULL,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    overage_limit numeric(38,28),
    price_per_unit numeric(38,28),
    rollover_percentage integer,
    rollover_timeframe_count integer,
    rollover_timeframe_interval character varying(16),
    trial_credits numeric(38,28),
    CONSTRAINT product_credit_amount_check CHECK ((credits_amount >= (0)::numeric)),
    CONSTRAINT product_credit_currency_check CHECK (((currency IS NULL) OR ((currency)::text ~ '^[A-Z]{3}$'::text))),
    CONSTRAINT product_credit_expiry_check CHECK (((expires_after_days IS NULL) OR (expires_after_days >= 0))),
    CONSTRAINT product_credit_low_balance_check CHECK (((low_balance_threshold_percent IS NULL) OR ((low_balance_threshold_percent >= 0) AND (low_balance_threshold_percent <= 100)))),
    CONSTRAINT product_credit_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT product_credit_overage_behavior_check CHECK (((overage_behavior IS NULL) OR ((overage_behavior)::text = ANY ((ARRAY['forgive_at_reset'::character varying, 'invoice_at_billing'::character varying, 'carry_deficit'::character varying, 'carry_deficit_auto_repay'::character varying])::text[])))),
    CONSTRAINT product_credit_overage_limit_check CHECK (((overage_limit IS NULL) OR (overage_limit >= (0)::numeric))),
    CONSTRAINT product_credit_price_per_unit_check CHECK (((price_per_unit IS NULL) OR (price_per_unit >= (0)::numeric))),
    CONSTRAINT product_credit_proration_behavior_check CHECK (((proration_behavior IS NULL) OR ((proration_behavior)::text = ANY ((ARRAY['prorate'::character varying, 'no_prorate'::character varying])::text[])))),
    CONSTRAINT product_credit_rollover_check CHECK (((max_rollover_count IS NULL) OR (max_rollover_count >= 0))),
    CONSTRAINT product_credit_rollover_percentage_check CHECK (((rollover_percentage IS NULL) OR ((rollover_percentage >= 0) AND (rollover_percentage <= 100)))),
    CONSTRAINT product_credit_rollover_timeframe_count_check CHECK (((rollover_timeframe_count IS NULL) OR (rollover_timeframe_count > 0))),
    CONSTRAINT product_credit_rollover_timeframe_interval_check CHECK (((rollover_timeframe_interval IS NULL) OR ((rollover_timeframe_interval)::text = ANY ((ARRAY['Day'::character varying, 'Week'::character varying, 'Month'::character varying, 'Year'::character varying])::text[])))),
    CONSTRAINT product_credit_trial_credits_check CHECK (((trial_credits IS NULL) OR (trial_credits >= (0)::numeric)))
);


--
-- Name: product_entitlements; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.product_entitlements (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    product_id uuid NOT NULL,
    entitlement_id uuid NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    configuration_override jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT product_entitlements_override_check CHECK ((jsonb_typeof(configuration_override) = 'object'::text))
);


--
-- Name: product_information_options; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.product_information_options (
    submission_id uuid NOT NULL,
    "group" public.product_information_option_group NOT NULL,
    code character varying(64) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: product_information_submissions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.product_information_submissions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    verification_case_id uuid NOT NULL,
    version integer NOT NULL,
    status public.verification_status DEFAULT 'draft'::public.verification_status NOT NULL,
    submitted_by_user_id uuid,
    product_description text,
    product_category character varying(64),
    fulfilment_details text,
    delivery_model character varying(64),
    product_stage character varying(64),
    current_payment_provider character varying(255),
    acceptance_document_id uuid,
    acceptance_confirmed_at timestamp with time zone,
    acceptance_confirmed_by_user_id uuid,
    submitted_at timestamp with time zone,
    reviewed_at timestamp with time zone,
    reviewed_by_user_id uuid,
    review_note text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    acquisition_details text
);


--
-- Name: product_information_urls; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.product_information_urls (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    submission_id uuid NOT NULL,
    type public.product_information_url_type NOT NULL,
    url text NOT NULL,
    normalized_host character varying(255) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: product_price_meters; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.product_price_meters (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    price_id uuid NOT NULL,
    meter_id uuid NOT NULL,
    credit_entitlement_id uuid,
    price_per_unit numeric(30,12),
    free_threshold bigint,
    meter_units_per_credit numeric(30,12),
    sort_order integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT product_price_meters_free_threshold_check CHECK (((free_threshold IS NULL) OR (free_threshold >= 0))),
    CONSTRAINT product_price_meters_price_per_unit_check CHECK (((price_per_unit IS NULL) OR (price_per_unit > (0)::numeric))),
    CONSTRAINT product_price_meters_units_per_credit_check CHECK (((meter_units_per_credit IS NULL) OR (meter_units_per_credit > (0)::numeric)))
);


--
-- Name: product_prices; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.product_prices (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('prc'::text) NOT NULL,
    business_id uuid NOT NULL,
    product_id uuid NOT NULL,
    meter_id uuid,
    credit_entitlement_id uuid,
    price_type character varying(24) NOT NULL,
    billing_scheme character varying(24) DEFAULT 'flat'::character varying NOT NULL,
    currency character varying(3) NOT NULL,
    amount_minor bigint,
    unit_amount_decimal numeric(30,12),
    free_threshold numeric(30,12),
    meter_units_per_credit numeric(30,12),
    billing_interval character varying(16),
    interval_count integer,
    trial_period_days integer,
    purchasing_power_parity boolean DEFAULT false NOT NULL,
    is_default boolean DEFAULT false NOT NULL,
    active boolean DEFAULT true NOT NULL,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    api_extensions jsonb DEFAULT '{}'::jsonb NOT NULL,
    discount_percent integer DEFAULT 0 NOT NULL,
    suggested_amount_minor bigint,
    payment_frequency_count integer,
    payment_frequency_interval character varying(16),
    subscription_period_count integer,
    subscription_period_interval character varying(16),
    trial_amount_minor bigint,
    trial_apply_discounts boolean,
    tax_inclusive boolean,
    CONSTRAINT product_prices_amount_check CHECK (((amount_minor IS NULL) OR (amount_minor >= 0))),
    CONSTRAINT product_prices_currency_check CHECK (((currency)::text ~ '^[A-Z]{3}$'::text)),
    CONSTRAINT product_prices_discount_percent_check CHECK (((discount_percent >= 0) AND (discount_percent <= 100))),
    CONSTRAINT product_prices_free_threshold_check CHECK (((free_threshold IS NULL) OR (free_threshold >= (0)::numeric))),
    CONSTRAINT product_prices_interval_check CHECK (((billing_interval IS NULL) OR ((billing_interval)::text = ANY ((ARRAY['day'::character varying, 'week'::character varying, 'month'::character varying, 'year'::character varying])::text[])))),
    CONSTRAINT product_prices_interval_count_check CHECK (((interval_count IS NULL) OR (interval_count > 0))),
    CONSTRAINT product_prices_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT product_prices_meter_units_per_credit_check CHECK (((meter_units_per_credit IS NULL) OR (meter_units_per_credit > (0)::numeric))),
    CONSTRAINT product_prices_payment_frequency_count_check CHECK (((payment_frequency_count IS NULL) OR (payment_frequency_count > 0))),
    CONSTRAINT product_prices_payment_frequency_interval_api_check CHECK (((payment_frequency_interval IS NULL) OR ((payment_frequency_interval)::text = ANY ((ARRAY['Day'::character varying, 'Week'::character varying, 'Month'::character varying, 'Year'::character varying])::text[])))),
    CONSTRAINT product_prices_scheme_check CHECK (((billing_scheme)::text = ANY ((ARRAY['flat'::character varying, 'per_unit'::character varying, 'tiered'::character varying, 'volume'::character varying])::text[]))),
    CONSTRAINT product_prices_subscription_period_count_check CHECK (((subscription_period_count IS NULL) OR (subscription_period_count > 0))),
    CONSTRAINT product_prices_subscription_period_interval_api_check CHECK (((subscription_period_interval IS NULL) OR ((subscription_period_interval)::text = ANY ((ARRAY['Day'::character varying, 'Week'::character varying, 'Month'::character varying, 'Year'::character varying])::text[])))),
    CONSTRAINT product_prices_suggested_amount_check CHECK (((suggested_amount_minor IS NULL) OR (suggested_amount_minor >= 0))),
    CONSTRAINT product_prices_trial_amount_check CHECK (((trial_amount_minor IS NULL) OR (trial_amount_minor >= 0))),
    CONSTRAINT product_prices_trial_days_check CHECK (((trial_period_days IS NULL) OR (trial_period_days >= 0))),
    CONSTRAINT product_prices_type_check CHECK (((price_type)::text = ANY ((ARRAY['one_time'::character varying, 'recurring'::character varying, 'usage'::character varying])::text[]))),
    CONSTRAINT product_prices_unit_amount_check CHECK (((unit_amount_decimal IS NULL) OR (unit_amount_decimal >= (0)::numeric))),
    CONSTRAINT product_prices_value_present_check CHECK (((amount_minor IS NOT NULL) OR (unit_amount_decimal IS NOT NULL) OR ((billing_scheme)::text = ANY ((ARRAY['tiered'::character varying, 'volume'::character varying])::text[]))))
);


--
-- Name: product_short_links; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.product_short_links (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('psl'::text) NOT NULL,
    business_id uuid NOT NULL,
    product_id uuid NOT NULL,
    short_code character varying(32) NOT NULL,
    active boolean DEFAULT true NOT NULL,
    expires_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: products; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.products (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('prod'::text) NOT NULL,
    business_id uuid NOT NULL,
    brand_id uuid,
    name character varying(255) NOT NULL,
    description text,
    product_type character varying(24) DEFAULT 'one_time'::character varying NOT NULL,
    status character varying(24) DEFAULT 'draft'::character varying NOT NULL,
    approval_status character varying(24) DEFAULT 'pending'::character varying NOT NULL,
    tax_category character varying(64) DEFAULT 'digital_products'::character varying NOT NULL,
    tax_inclusive boolean DEFAULT false NOT NULL,
    pricing_mode character varying(24),
    pay_what_you_want boolean DEFAULT false NOT NULL,
    minimum_amount_minor bigint,
    maximum_amount_minor bigint,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    archived_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    api_extensions jsonb DEFAULT '{}'::jsonb NOT NULL,
    primary_image_asset_id uuid,
    primary_collection_id uuid,
    legacy_license_key_enabled boolean DEFAULT false NOT NULL,
    legacy_license_key_activation_message text,
    legacy_license_key_activations_limit integer,
    legacy_license_key_duration_count integer,
    legacy_license_key_duration_interval character varying(16),
    legacy_digital_product_delivery jsonb,
    CONSTRAINT products_approval_status_check CHECK (((approval_status)::text = ANY ((ARRAY['pending'::character varying, 'review'::character varying, 'approved'::character varying, 'rejected'::character varying, 'suspended'::character varying])::text[]))),
    CONSTRAINT products_legacy_delivery_json_check CHECK (((legacy_digital_product_delivery IS NULL) OR (jsonb_typeof(legacy_digital_product_delivery) = 'object'::text))),
    CONSTRAINT products_legacy_license_activations_check CHECK (((legacy_license_key_activations_limit IS NULL) OR (legacy_license_key_activations_limit >= 0))),
    CONSTRAINT products_legacy_license_duration_count_check CHECK (((legacy_license_key_duration_count IS NULL) OR (legacy_license_key_duration_count > 0))),
    CONSTRAINT products_legacy_license_duration_interval_check CHECK (((legacy_license_key_duration_interval IS NULL) OR ((legacy_license_key_duration_interval)::text = ANY ((ARRAY['Day'::character varying, 'Week'::character varying, 'Month'::character varying, 'Year'::character varying])::text[])))),
    CONSTRAINT products_max_amount_check CHECK (((maximum_amount_minor IS NULL) OR (maximum_amount_minor >= 0))),
    CONSTRAINT products_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT products_min_amount_check CHECK (((minimum_amount_minor IS NULL) OR (minimum_amount_minor >= 0))),
    CONSTRAINT products_min_max_check CHECK (((minimum_amount_minor IS NULL) OR (maximum_amount_minor IS NULL) OR (maximum_amount_minor >= minimum_amount_minor))),
    CONSTRAINT products_pricing_mode_check CHECK (((pricing_mode IS NULL) OR ((pricing_mode)::text = ANY ((ARRAY['by_currency'::character varying, 'by_country'::character varying])::text[])))),
    CONSTRAINT products_product_type_check CHECK (((product_type)::text = ANY ((ARRAY['one_time'::character varying, 'subscription'::character varying, 'usage'::character varying, 'hybrid'::character varying])::text[]))),
    CONSTRAINT products_status_check CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'active'::character varying, 'archived'::character varying])::text[]))),
    CONSTRAINT products_tax_category_api_check CHECK (((tax_category)::text = ANY ((ARRAY['digital_products'::character varying, 'saas'::character varying, 'e_book'::character varying, 'edtech'::character varying, 'live_tutoring'::character varying])::text[])))
);


--
-- Name: provider_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.provider_events (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('pev'::text) NOT NULL,
    business_id uuid,
    provider character varying(32) NOT NULL,
    provider_event_id text NOT NULL,
    event_type character varying(160) NOT NULL,
    headers jsonb DEFAULT '{}'::jsonb NOT NULL,
    raw_body text NOT NULL,
    payload jsonb,
    signature_verified boolean DEFAULT false NOT NULL,
    processing_status character varying(16) DEFAULT 'pending'::character varying NOT NULL,
    attempt_count integer DEFAULT 0 NOT NULL,
    last_error text,
    received_at timestamp with time zone DEFAULT now() NOT NULL,
    processed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT provider_events_attempt_count_check CHECK ((attempt_count >= 0)),
    CONSTRAINT provider_events_processing_status_check CHECK (((processing_status)::text = ANY ((ARRAY['pending'::character varying, 'processing'::character varying, 'processed'::character varying, 'failed'::character varying, 'ignored'::character varying])::text[])))
);


--
-- Name: provider_settlement_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.provider_settlement_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    provider_settlement_id uuid NOT NULL,
    business_id uuid,
    item_type character varying(32) NOT NULL,
    provider_reference text,
    payment_id uuid,
    refund_id uuid,
    dispute_id uuid,
    payout_id uuid,
    gross_amount_minor bigint,
    fee_amount_minor bigint,
    net_amount_minor bigint,
    currency character varying(3) NOT NULL,
    details jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT provider_settlement_items_business_required_check CHECK (((business_id IS NOT NULL) OR ((payment_id IS NULL) AND (refund_id IS NULL) AND (dispute_id IS NULL) AND (payout_id IS NULL)))),
    CONSTRAINT provider_settlement_items_currency_check CHECK (((currency)::text ~ '^[A-Z]{3}$'::text))
);


--
-- Name: provider_settlements; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.provider_settlements (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('set'::text) NOT NULL,
    provider character varying(32) NOT NULL,
    provider_settlement_id text NOT NULL,
    status character varying(16) DEFAULT 'received'::character varying NOT NULL,
    currency character varying(3) NOT NULL,
    gross_amount_minor bigint,
    fee_amount_minor bigint,
    net_amount_minor bigint,
    settled_at timestamp with time zone,
    summary jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT provider_settlements_currency_check CHECK (((currency)::text ~ '^[A-Z]{3}$'::text)),
    CONSTRAINT provider_settlements_status_check CHECK (((status)::text = ANY ((ARRAY['received'::character varying, 'processing'::character varying, 'reconciled'::character varying, 'failed'::character varying])::text[])))
);


--
-- Name: reconciliation_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reconciliation_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    reconciliation_run_id uuid NOT NULL,
    business_id uuid,
    resource_type character varying(48) NOT NULL,
    resource_id uuid,
    provider_resource_id text,
    local_status text,
    provider_status text,
    result character varying(24) NOT NULL,
    details jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT reconciliation_items_result_check CHECK (((result)::text = ANY ((ARRAY['matched'::character varying, 'mismatch'::character varying, 'repaired'::character varying, 'manual_review'::character varying, 'ignored'::character varying])::text[])))
);


--
-- Name: reconciliation_runs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reconciliation_runs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('rec'::text) NOT NULL,
    provider character varying(32) NOT NULL,
    status character varying(16) DEFAULT 'running'::character varying NOT NULL,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    finished_at timestamp with time zone,
    checked_count integer DEFAULT 0 NOT NULL,
    mismatch_count integer DEFAULT 0 NOT NULL,
    error text,
    details jsonb DEFAULT '{}'::jsonb NOT NULL,
    CONSTRAINT reconciliation_runs_counts_check CHECK (((checked_count >= 0) AND (mismatch_count >= 0))),
    CONSTRAINT reconciliation_runs_status_check CHECK (((status)::text = ANY ((ARRAY['running'::character varying, 'completed'::character varying, 'failed'::character varying])::text[])))
);


--
-- Name: refund_documents; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.refund_documents (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    refund_id uuid NOT NULL,
    document_type character varying(24) DEFAULT 'receipt'::character varying NOT NULL,
    object_key text NOT NULL,
    content_type character varying(160) DEFAULT 'application/pdf'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: refund_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.refund_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    refund_id uuid NOT NULL,
    payment_line_item_id uuid NOT NULL,
    quantity numeric(30,12),
    amount_minor bigint NOT NULL,
    tax_amount_minor bigint DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT refund_items_amount_check CHECK (((amount_minor > 0) AND (tax_amount_minor >= 0))),
    CONSTRAINT refund_items_quantity_check CHECK (((quantity IS NULL) OR (quantity > (0)::numeric)))
);


--
-- Name: refunds; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.refunds (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('ref'::text) NOT NULL,
    business_id uuid NOT NULL,
    payment_id uuid NOT NULL,
    provider character varying(32) NOT NULL,
    provider_refund_id text,
    status character varying(24) DEFAULT 'pending'::character varying NOT NULL,
    amount_minor bigint NOT NULL,
    currency character varying(3) NOT NULL,
    reason text,
    failure_code character varying(128),
    failure_message text,
    receipt_object_key text,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    requested_at timestamp with time zone DEFAULT now() NOT NULL,
    succeeded_at timestamp with time zone,
    failed_at timestamp with time zone,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    api_extensions jsonb DEFAULT '{}'::jsonb NOT NULL,
    brand_id uuid,
    customer_id uuid,
    is_partial boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT refunds_amount_check CHECK ((amount_minor > 0)),
    CONSTRAINT refunds_currency_check CHECK (((currency)::text ~ '^[A-Z]{3}$'::text)),
    CONSTRAINT refunds_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT refunds_status_check CHECK (((status)::text = ANY ((ARRAY['succeeded'::character varying, 'failed'::character varying, 'pending'::character varying, 'review'::character varying])::text[])))
);


--
-- Name: session_security_challenges; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.session_security_challenges (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    device_id uuid NOT NULL,
    session_hash character varying(64) NOT NULL,
    nonce_hash character varying(64) NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    consumed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: session_security_contexts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.session_security_contexts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    device_id uuid,
    session_hash character varying(64) NOT NULL,
    country_code character varying(2),
    autonomous_system_number integer,
    user_agent_hash character varying(64),
    ip_prefix_hash character varying(64),
    risk_score integer DEFAULT 0 NOT NULL,
    last_observed_at timestamp with time zone DEFAULT now() NOT NULL,
    blocked_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    totp_verified_at timestamp with time zone,
    totp_factor_version integer
);


--
-- Name: subscription_addons; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.subscription_addons (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    subscription_id uuid NOT NULL,
    addon_id uuid NOT NULL,
    quantity integer DEFAULT 1 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT subscription_addons_quantity_check CHECK ((quantity > 0))
);


--
-- Name: subscription_change_addons; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.subscription_change_addons (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    subscription_change_id uuid NOT NULL,
    addon_id uuid NOT NULL,
    quantity integer DEFAULT 1 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT subscription_change_addons_quantity_check CHECK ((quantity > 0))
);


--
-- Name: subscription_changes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.subscription_changes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('sch'::text) NOT NULL,
    business_id uuid NOT NULL,
    subscription_id uuid NOT NULL,
    change_type character varying(24) NOT NULL,
    status character varying(16) DEFAULT 'pending'::character varying NOT NULL,
    requested_payload jsonb DEFAULT '{}'::jsonb NOT NULL,
    preview_payload jsonb,
    effective_at timestamp with time zone,
    applied_at timestamp with time zone,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    target_product_id uuid,
    target_quantity integer,
    effective_at_mode character varying(32),
    proration_billing_mode character varying(40),
    on_payment_failure character varying(32),
    collect_via_payment_link boolean,
    cancel_scheduled_change_plan boolean DEFAULT false NOT NULL,
    CONSTRAINT subscription_changes_effective_mode_check CHECK (((effective_at_mode IS NULL) OR ((effective_at_mode)::text = ANY ((ARRAY['immediately'::character varying, 'next_billing_date'::character varying])::text[])))),
    CONSTRAINT subscription_changes_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT subscription_changes_on_payment_failure_check CHECK (((on_payment_failure IS NULL) OR ((on_payment_failure)::text = ANY ((ARRAY['prevent_change'::character varying, 'apply_change'::character varying])::text[])))),
    CONSTRAINT subscription_changes_proration_mode_check CHECK (((proration_billing_mode IS NULL) OR ((proration_billing_mode)::text = ANY ((ARRAY['prorated_immediately'::character varying, 'full_immediately'::character varying, 'difference_immediately'::character varying, 'do_not_bill'::character varying])::text[])))),
    CONSTRAINT subscription_changes_status_check CHECK (((status)::text = ANY ((ARRAY['preview'::character varying, 'pending'::character varying, 'applied'::character varying, 'cancelled'::character varying, 'failed'::character varying])::text[]))),
    CONSTRAINT subscription_changes_target_quantity_check CHECK (((target_quantity IS NULL) OR (target_quantity > 0))),
    CONSTRAINT subscription_changes_type_check CHECK (((change_type)::text = ANY ((ARRAY['change_plan'::character varying, 'cancel'::character varying, 'resume'::character varying, 'pause'::character varying, 'payment_method'::character varying])::text[])))
);


--
-- Name: subscription_charges; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.subscription_charges (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('chg'::text) NOT NULL,
    business_id uuid NOT NULL,
    subscription_id uuid NOT NULL,
    payment_id uuid,
    status character varying(24) DEFAULT 'pending'::character varying NOT NULL,
    amount_minor bigint NOT NULL,
    currency character varying(3) NOT NULL,
    reason text,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    completed_at timestamp with time zone,
    product_price_minor bigint,
    product_currency character varying(3),
    product_description text,
    adaptive_currency_fees_inclusive boolean,
    customer_balance_config jsonb,
    CONSTRAINT subscription_charges_amount_check CHECK ((amount_minor > 0)),
    CONSTRAINT subscription_charges_currency_check CHECK (((currency)::text ~ '^[A-Z]{3}$'::text)),
    CONSTRAINT subscription_charges_customer_balance_config_check CHECK (((customer_balance_config IS NULL) OR (jsonb_typeof(customer_balance_config) = 'object'::text))),
    CONSTRAINT subscription_charges_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT subscription_charges_product_currency_check CHECK (((product_currency IS NULL) OR ((product_currency)::text ~ '^[A-Z]{3}$'::text))),
    CONSTRAINT subscription_charges_product_price_check CHECK (((product_price_minor IS NULL) OR (product_price_minor >= 0))),
    CONSTRAINT subscription_charges_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'processing'::character varying, 'succeeded'::character varying, 'failed'::character varying, 'cancelled'::character varying])::text[])))
);


--
-- Name: subscription_custom_field_responses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.subscription_custom_field_responses (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    subscription_id uuid NOT NULL,
    field_key character varying(120) NOT NULL,
    field_label text,
    field_type character varying(24),
    value jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: subscription_discounts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.subscription_discounts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    subscription_id uuid NOT NULL,
    discount_id uuid NOT NULL,
    "position" integer DEFAULT 0 NOT NULL,
    cycles_remaining integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT subscription_discounts_cycles_check CHECK (((cycles_remaining IS NULL) OR (cycles_remaining >= 0))),
    CONSTRAINT subscription_discounts_position_check CHECK (("position" >= 0))
);


--
-- Name: subscription_dunning_attempts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.subscription_dunning_attempts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    subscription_id uuid NOT NULL,
    payment_id uuid,
    attempt_number integer NOT NULL,
    status character varying(24) NOT NULL,
    email_sequence_type character varying(64),
    failure_code character varying(128),
    scheduled_at timestamp with time zone,
    attempted_at timestamp with time zone,
    recovered_at timestamp with time zone,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT subscription_dunning_attempts_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT subscription_dunning_attempts_number_check CHECK ((attempt_number > 0))
);


--
-- Name: subscription_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.subscription_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    subscription_id uuid NOT NULL,
    product_id uuid NOT NULL,
    price_id uuid NOT NULL,
    meter_id uuid,
    quantity integer DEFAULT 1 NOT NULL,
    unit_amount_minor bigint,
    currency character varying(3) NOT NULL,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT subscription_items_amount_check CHECK (((unit_amount_minor IS NULL) OR (unit_amount_minor >= 0))),
    CONSTRAINT subscription_items_currency_check CHECK (((currency)::text ~ '^[A-Z]{3}$'::text)),
    CONSTRAINT subscription_items_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT subscription_items_quantity_check CHECK ((quantity > 0))
);


--
-- Name: subscription_one_time_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.subscription_one_time_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    subscription_id uuid NOT NULL,
    product_id uuid NOT NULL,
    quantity integer NOT NULL,
    amount_minor bigint,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT subscription_one_time_items_amount_check CHECK (((amount_minor IS NULL) OR (amount_minor >= 0))),
    CONSTRAINT subscription_one_time_items_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT subscription_one_time_items_quantity_check CHECK ((quantity > 0))
);


--
-- Name: subscriptions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.subscriptions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('sub'::text) NOT NULL,
    business_id uuid NOT NULL,
    customer_id uuid NOT NULL,
    provider character varying(32),
    provider_subscription_id text,
    payment_method_id uuid,
    status character varying(24) DEFAULT 'pending'::character varying NOT NULL,
    currency character varying(3) NOT NULL,
    billing_interval character varying(16),
    interval_count integer,
    trial_start_at timestamp with time zone,
    trial_end_at timestamp with time zone,
    current_period_start timestamp with time zone,
    current_period_end timestamp with time zone,
    cancel_at_period_end boolean DEFAULT false NOT NULL,
    cancelled_at timestamp with time zone,
    ended_at timestamp with time zone,
    next_billing_at timestamp with time zone,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    api_extensions jsonb DEFAULT '{}'::jsonb NOT NULL,
    brand_id uuid,
    primary_product_id uuid,
    quantity integer DEFAULT 1 NOT NULL,
    billing_snapshot jsonb DEFAULT '{}'::jsonb NOT NULL,
    customer_business_name text,
    tax_id text,
    previous_billing_at timestamp with time zone,
    paused_at timestamp with time zone,
    expires_at timestamp with time zone,
    on_demand boolean DEFAULT false NOT NULL,
    payment_frequency_count integer,
    payment_frequency_interval character varying(16),
    subscription_period_count integer,
    subscription_period_interval character varying(16),
    recurring_pre_tax_amount_minor bigint,
    tax_inclusive boolean DEFAULT false NOT NULL,
    trial_amount_minor bigint,
    trial_period_days integer DEFAULT 0 NOT NULL,
    cancellation_comment text,
    cancellation_feedback character varying(32),
    cancel_reason character varying(64),
    creation_options jsonb DEFAULT '{}'::jsonb NOT NULL,
    CONSTRAINT subscriptions_billing_snapshot_check CHECK ((jsonb_typeof(billing_snapshot) = 'object'::text)),
    CONSTRAINT subscriptions_cancel_reason_check CHECK (((cancel_reason IS NULL) OR ((cancel_reason)::text = ANY ((ARRAY['cancelled_by_customer'::character varying, 'cancelled_by_merchant'::character varying, 'cancelled_by_merchant_send_dunning'::character varying, 'cancelled_by_merchant_grace_period_expired'::character varying, 'dodo_team'::character varying])::text[])))),
    CONSTRAINT subscriptions_cancellation_feedback_check CHECK (((cancellation_feedback IS NULL) OR ((cancellation_feedback)::text = ANY ((ARRAY['too_expensive'::character varying, 'missing_features'::character varying, 'switched_service'::character varying, 'unused'::character varying, 'customer_service'::character varying, 'low_quality'::character varying, 'too_complex'::character varying, 'other'::character varying])::text[])))),
    CONSTRAINT subscriptions_creation_options_check CHECK ((jsonb_typeof(creation_options) = 'object'::text)),
    CONSTRAINT subscriptions_currency_check CHECK (((currency)::text ~ '^[A-Z]{3}$'::text)),
    CONSTRAINT subscriptions_interval_check CHECK (((billing_interval IS NULL) OR ((billing_interval)::text = ANY ((ARRAY['day'::character varying, 'week'::character varying, 'month'::character varying, 'year'::character varying])::text[])))),
    CONSTRAINT subscriptions_interval_count_check CHECK (((interval_count IS NULL) OR (interval_count > 0))),
    CONSTRAINT subscriptions_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT subscriptions_payment_frequency_count_check CHECK (((payment_frequency_count IS NULL) OR (payment_frequency_count > 0))),
    CONSTRAINT subscriptions_payment_frequency_interval_check CHECK (((payment_frequency_interval IS NULL) OR ((payment_frequency_interval)::text = ANY ((ARRAY['Day'::character varying, 'Week'::character varying, 'Month'::character varying, 'Year'::character varying])::text[])))),
    CONSTRAINT subscriptions_period_count_check CHECK (((subscription_period_count IS NULL) OR (subscription_period_count > 0))),
    CONSTRAINT subscriptions_period_interval_check CHECK (((subscription_period_interval IS NULL) OR ((subscription_period_interval)::text = ANY ((ARRAY['Day'::character varying, 'Week'::character varying, 'Month'::character varying, 'Year'::character varying])::text[])))),
    CONSTRAINT subscriptions_quantity_check CHECK ((quantity > 0)),
    CONSTRAINT subscriptions_recurring_pre_tax_check CHECK (((recurring_pre_tax_amount_minor IS NULL) OR (recurring_pre_tax_amount_minor >= 0))),
    CONSTRAINT subscriptions_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'active'::character varying, 'on_hold'::character varying, 'paused'::character varying, 'cancelled'::character varying, 'failed'::character varying, 'expired'::character varying, 'past_due'::character varying])::text[]))),
    CONSTRAINT subscriptions_trial_amount_check CHECK (((trial_amount_minor IS NULL) OR (trial_amount_minor >= 0))),
    CONSTRAINT subscriptions_trial_days_api_check CHECK ((trial_period_days >= 0))
);


--
-- Name: tax_calculations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tax_calculations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('tax'::text) NOT NULL,
    business_id uuid NOT NULL,
    checkout_session_id uuid,
    provider character varying(32),
    provider_calculation_id text,
    country_code character varying(2) NOT NULL,
    jurisdiction text,
    currency character varying(3) NOT NULL,
    subtotal_amount_minor bigint NOT NULL,
    tax_amount_minor bigint NOT NULL,
    total_amount_minor bigint NOT NULL,
    tax_rate numeric(12,8),
    status character varying(16) DEFAULT 'calculated'::character varying NOT NULL,
    input_snapshot jsonb DEFAULT '{}'::jsonb NOT NULL,
    response_snapshot jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    committed_at timestamp with time zone,
    CONSTRAINT tax_calculations_amounts_check CHECK (((subtotal_amount_minor >= 0) AND (tax_amount_minor >= 0) AND (total_amount_minor >= 0))),
    CONSTRAINT tax_calculations_country_check CHECK (((country_code)::text ~ '^[A-Z]{2}$'::text)),
    CONSTRAINT tax_calculations_currency_check CHECK (((currency)::text ~ '^[A-Z]{3}$'::text)),
    CONSTRAINT tax_calculations_input_check CHECK ((jsonb_typeof(input_snapshot) = 'object'::text)),
    CONSTRAINT tax_calculations_response_check CHECK ((jsonb_typeof(response_snapshot) = 'object'::text)),
    CONSTRAINT tax_calculations_status_check CHECK (((status)::text = ANY ((ARRAY['calculated'::character varying, 'committed'::character varying, 'voided'::character varying, 'failed'::character varying])::text[])))
);


--
-- Name: tax_lines; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tax_lines (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    tax_calculation_id uuid NOT NULL,
    checkout_item_id uuid,
    tax_type character varying(64),
    jurisdiction text,
    rate numeric(12,8),
    taxable_amount_minor bigint NOT NULL,
    tax_amount_minor bigint NOT NULL,
    details jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT tax_lines_amounts_check CHECK (((taxable_amount_minor >= 0) AND (tax_amount_minor >= 0)))
);


--
-- Name: trusted_devices; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.trusted_devices (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    public_key_jwk text NOT NULL,
    public_key_fingerprint character varying(64) NOT NULL,
    label character varying(120) NOT NULL,
    revoked_at timestamp with time zone,
    last_seen_at timestamp with time zone DEFAULT now() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: usage_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.usage_events (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('evt'::text) NOT NULL,
    business_id uuid NOT NULL,
    external_event_id character varying(160) NOT NULL,
    customer_id uuid,
    subscription_id uuid,
    event_name character varying(120) NOT NULL,
    quantity numeric(30,12) DEFAULT 1 NOT NULL,
    properties jsonb DEFAULT '{}'::jsonb NOT NULL,
    occurred_at timestamp with time zone NOT NULL,
    ingested_at timestamp with time zone DEFAULT now() NOT NULL,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    api_extensions jsonb DEFAULT '{}'::jsonb NOT NULL,
    CONSTRAINT usage_events_metadata_check CHECK (public.hakede_metadata_valid(metadata)),
    CONSTRAINT usage_events_properties_check CHECK ((jsonb_typeof(properties) = 'object'::text)),
    CONSTRAINT usage_events_quantity_check CHECK ((quantity >= (0)::numeric))
);


--
-- Name: user_notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_notifications (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    title character varying(200) NOT NULL,
    body text NOT NULL,
    href character varying(500),
    is_read boolean DEFAULT false NOT NULL,
    read_at timestamp with time zone,
    send_mail boolean DEFAULT false NOT NULL,
    sent_mail boolean DEFAULT false NOT NULL,
    mail_sent_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: user_totp_factors; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_totp_factors (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    status public.totp_factor_status DEFAULT 'pending'::public.totp_factor_status NOT NULL,
    secret_ciphertext text NOT NULL,
    encryption_iv character varying(32) NOT NULL,
    encryption_tag character varying(32) NOT NULL,
    encryption_key_version integer DEFAULT 1 NOT NULL,
    algorithm character varying(10) DEFAULT 'SHA1'::character varying NOT NULL,
    digits integer DEFAULT 6 NOT NULL,
    period_seconds integer DEFAULT 30 NOT NULL,
    factor_version integer DEFAULT 1 NOT NULL,
    last_used_counter character varying(32),
    failed_attempts integer DEFAULT 0 NOT NULL,
    locked_until timestamp with time zone,
    pending_expires_at timestamp with time zone,
    enabled_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: user_totp_recovery_codes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_totp_recovery_codes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    code_hash character varying(64) NOT NULL,
    used_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    clerk_id character varying(255) NOT NULL,
    verified_phase integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    referral_source character varying(255),
    ph_number character varying(16)
);


--
-- Name: verification_case_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.verification_case_events (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    verification_case_id uuid NOT NULL,
    submission_id uuid,
    actor_user_id uuid,
    event public.verification_event NOT NULL,
    note text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    identity_submission_id uuid,
    bank_submission_id uuid,
    business_submission_id uuid
);


--
-- Name: verification_cases; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.verification_cases (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    type public.verification_type NOT NULL,
    status public.verification_status DEFAULT 'draft'::public.verification_status NOT NULL,
    current_submission_id uuid,
    submitted_at timestamp with time zone,
    reviewed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: webhook_deliveries; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.webhook_deliveries (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    public_id character varying(40) DEFAULT public.hakede_public_id('wdl'::text) NOT NULL,
    business_id uuid NOT NULL,
    webhook_endpoint_id uuid NOT NULL,
    outbox_event_id uuid,
    event_type character varying(160) NOT NULL,
    payload jsonb NOT NULL,
    status character varying(16) DEFAULT 'pending'::character varying NOT NULL,
    attempt_count integer DEFAULT 0 NOT NULL,
    next_attempt_at timestamp with time zone DEFAULT now() NOT NULL,
    delivered_at timestamp with time zone,
    last_error text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT webhook_deliveries_attempt_count_check CHECK ((attempt_count >= 0)),
    CONSTRAINT webhook_deliveries_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'processing'::character varying, 'delivered'::character varying, 'failed'::character varying, 'dead'::character varying])::text[])))
);


--
-- Name: webhook_delivery_attempts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.webhook_delivery_attempts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    webhook_delivery_id uuid NOT NULL,
    attempt_number integer NOT NULL,
    request_headers jsonb,
    response_status integer,
    response_headers jsonb,
    response_body_excerpt text,
    error text,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    finished_at timestamp with time zone,
    CONSTRAINT webhook_delivery_attempts_number_check CHECK ((attempt_number > 0))
);


--
-- Name: webhook_endpoint_headers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.webhook_endpoint_headers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    business_id uuid NOT NULL,
    webhook_endpoint_id uuid NOT NULL,
    header_name character varying(160) NOT NULL,
    value_ciphertext text NOT NULL,
    sensitive boolean DEFAULT true NOT NULL,
    encryption_key_version character varying(32) NOT NULL,
    encryption_iv character varying(64) NOT NULL,
    encryption_tag character varying(64) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: addon_assets addon_assets_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.addon_assets
    ADD CONSTRAINT addon_assets_id_business_id_key UNIQUE (id, business_id);


--
-- Name: addon_assets addon_assets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.addon_assets
    ADD CONSTRAINT addon_assets_pkey PRIMARY KEY (id);


--
-- Name: addons addons_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.addons
    ADD CONSTRAINT addons_id_business_id_key UNIQUE (id, business_id);


--
-- Name: addons addons_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.addons
    ADD CONSTRAINT addons_pkey PRIMARY KEY (id);


--
-- Name: addons addons_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.addons
    ADD CONSTRAINT addons_public_id_key UNIQUE (public_id);


--
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);


--
-- Name: audit_logs audit_logs_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_public_id_key UNIQUE (public_id);


--
-- Name: balance_ledger_entries balance_ledger_entries_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.balance_ledger_entries
    ADD CONSTRAINT balance_ledger_entries_id_business_id_key UNIQUE (id, business_id);


--
-- Name: balance_ledger_entries balance_ledger_entries_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.balance_ledger_entries
    ADD CONSTRAINT balance_ledger_entries_pkey PRIMARY KEY (id);


--
-- Name: balance_ledger_entries balance_ledger_entries_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.balance_ledger_entries
    ADD CONSTRAINT balance_ledger_entries_public_id_key UNIQUE (public_id);


--
-- Name: bank_verification_submissions bank_verification_submissions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bank_verification_submissions
    ADD CONSTRAINT bank_verification_submissions_pkey PRIMARY KEY (id);


--
-- Name: brand_assets brand_assets_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.brand_assets
    ADD CONSTRAINT brand_assets_id_business_id_key UNIQUE (id, business_id);


--
-- Name: brand_assets brand_assets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.brand_assets
    ADD CONSTRAINT brand_assets_pkey PRIMARY KEY (id);


--
-- Name: business_api_keys business_api_keys_key_prefix_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_api_keys
    ADD CONSTRAINT business_api_keys_key_prefix_key UNIQUE (key_prefix);


--
-- Name: business_api_keys business_api_keys_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_api_keys
    ADD CONSTRAINT business_api_keys_pkey PRIMARY KEY (id);


--
-- Name: business_api_keys business_api_keys_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_api_keys
    ADD CONSTRAINT business_api_keys_public_id_key UNIQUE (public_id);


--
-- Name: business_archive_otp_challenges business_archive_otp_challenges_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_archive_otp_challenges
    ADD CONSTRAINT business_archive_otp_challenges_pkey PRIMARY KEY (id);


--
-- Name: business_brands business_brands_id_business_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_brands
    ADD CONSTRAINT business_brands_id_business_unique UNIQUE (id, business_id);


--
-- Name: business_brands business_brands_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_brands
    ADD CONSTRAINT business_brands_pkey PRIMARY KEY (id);


--
-- Name: business_checkout_settings business_checkout_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_checkout_settings
    ADD CONSTRAINT business_checkout_settings_pkey PRIMARY KEY (business_id);


--
-- Name: business_communication_settings business_communication_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_communication_settings
    ADD CONSTRAINT business_communication_settings_pkey PRIMARY KEY (business_id);


--
-- Name: business_members business_members_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_members
    ADD CONSTRAINT business_members_pkey PRIMARY KEY (id);


--
-- Name: business_payout_accounts business_payout_accounts_business_id_bank_verification_subm_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_payout_accounts
    ADD CONSTRAINT business_payout_accounts_business_id_bank_verification_subm_key UNIQUE (business_id, bank_verification_submission_id, provider);


--
-- Name: business_payout_accounts business_payout_accounts_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_payout_accounts
    ADD CONSTRAINT business_payout_accounts_id_business_id_key UNIQUE (id, business_id);


--
-- Name: business_payout_accounts business_payout_accounts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_payout_accounts
    ADD CONSTRAINT business_payout_accounts_pkey PRIMARY KEY (id);


--
-- Name: business_payout_accounts business_payout_accounts_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_payout_accounts
    ADD CONSTRAINT business_payout_accounts_public_id_key UNIQUE (public_id);


--
-- Name: business_provider_accounts business_provider_accounts_business_id_provider_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_provider_accounts
    ADD CONSTRAINT business_provider_accounts_business_id_provider_key UNIQUE (business_id, provider);


--
-- Name: business_provider_accounts business_provider_accounts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_provider_accounts
    ADD CONSTRAINT business_provider_accounts_pkey PRIMARY KEY (id);


--
-- Name: business_provider_accounts business_provider_accounts_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_provider_accounts
    ADD CONSTRAINT business_provider_accounts_public_id_key UNIQUE (public_id);


--
-- Name: business_recovery_settings business_recovery_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_recovery_settings
    ADD CONSTRAINT business_recovery_settings_pkey PRIMARY KEY (business_id);


--
-- Name: business_verification_directors business_verification_directors_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_verification_directors
    ADD CONSTRAINT business_verification_directors_pkey PRIMARY KEY (id);


--
-- Name: business_verification_documents business_verification_documents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_verification_documents
    ADD CONSTRAINT business_verification_documents_pkey PRIMARY KEY (id);


--
-- Name: business_verification_submissions business_verification_submissions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_verification_submissions
    ADD CONSTRAINT business_verification_submissions_pkey PRIMARY KEY (id);


--
-- Name: businesses businesses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.businesses
    ADD CONSTRAINT businesses_pkey PRIMARY KEY (id);


--
-- Name: checkout_abandonment_events checkout_abandonment_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_abandonment_events
    ADD CONSTRAINT checkout_abandonment_events_pkey PRIMARY KEY (id);


--
-- Name: checkout_custom_field_responses checkout_custom_field_respons_checkout_session_id_field_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_custom_field_responses
    ADD CONSTRAINT checkout_custom_field_respons_checkout_session_id_field_key_key UNIQUE (checkout_session_id, field_key);


--
-- Name: checkout_custom_field_responses checkout_custom_field_responses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_custom_field_responses
    ADD CONSTRAINT checkout_custom_field_responses_pkey PRIMARY KEY (id);


--
-- Name: checkout_discount_applications checkout_discount_application_checkout_session_id_discount__key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_discount_applications
    ADD CONSTRAINT checkout_discount_application_checkout_session_id_discount__key UNIQUE (checkout_session_id, discount_id);


--
-- Name: checkout_discount_applications checkout_discount_applications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_discount_applications
    ADD CONSTRAINT checkout_discount_applications_pkey PRIMARY KEY (id);


--
-- Name: checkout_item_addons checkout_item_addons_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_item_addons
    ADD CONSTRAINT checkout_item_addons_pkey PRIMARY KEY (id);


--
-- Name: checkout_item_credit_entitlements checkout_item_credit_entitlem_checkout_item_id_credit_entit_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_item_credit_entitlements
    ADD CONSTRAINT checkout_item_credit_entitlem_checkout_item_id_credit_entit_key UNIQUE (checkout_item_id, credit_entitlement_id);


--
-- Name: checkout_item_credit_entitlements checkout_item_credit_entitlements_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_item_credit_entitlements
    ADD CONSTRAINT checkout_item_credit_entitlements_pkey PRIMARY KEY (id);


--
-- Name: checkout_items checkout_items_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_items
    ADD CONSTRAINT checkout_items_id_business_id_key UNIQUE (id, business_id);


--
-- Name: checkout_items checkout_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_items
    ADD CONSTRAINT checkout_items_pkey PRIMARY KEY (id);


--
-- Name: checkout_sessions checkout_sessions_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_sessions
    ADD CONSTRAINT checkout_sessions_id_business_id_key UNIQUE (id, business_id);


--
-- Name: checkout_sessions checkout_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_sessions
    ADD CONSTRAINT checkout_sessions_pkey PRIMARY KEY (id);


--
-- Name: checkout_sessions checkout_sessions_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_sessions
    ADD CONSTRAINT checkout_sessions_public_id_key UNIQUE (public_id);


--
-- Name: checkout_sessions checkout_sessions_short_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_sessions
    ADD CONSTRAINT checkout_sessions_short_code_key UNIQUE (short_code);


--
-- Name: credit_balances credit_balances_business_id_customer_id_credit_entitlement__key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.credit_balances
    ADD CONSTRAINT credit_balances_business_id_customer_id_credit_entitlement__key UNIQUE (business_id, customer_id, credit_entitlement_id);


--
-- Name: credit_balances credit_balances_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.credit_balances
    ADD CONSTRAINT credit_balances_id_business_id_key UNIQUE (id, business_id);


--
-- Name: credit_balances credit_balances_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.credit_balances
    ADD CONSTRAINT credit_balances_pkey PRIMARY KEY (id);


--
-- Name: credit_balances credit_balances_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.credit_balances
    ADD CONSTRAINT credit_balances_public_id_key UNIQUE (public_id);


--
-- Name: credit_entitlements credit_entitlements_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.credit_entitlements
    ADD CONSTRAINT credit_entitlements_id_business_id_key UNIQUE (id, business_id);


--
-- Name: credit_entitlements credit_entitlements_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.credit_entitlements
    ADD CONSTRAINT credit_entitlements_pkey PRIMARY KEY (id);


--
-- Name: credit_entitlements credit_entitlements_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.credit_entitlements
    ADD CONSTRAINT credit_entitlements_public_id_key UNIQUE (public_id);


--
-- Name: credit_grants credit_grants_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.credit_grants
    ADD CONSTRAINT credit_grants_id_business_id_key UNIQUE (id, business_id);


--
-- Name: credit_grants credit_grants_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.credit_grants
    ADD CONSTRAINT credit_grants_pkey PRIMARY KEY (id);


--
-- Name: credit_grants credit_grants_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.credit_grants
    ADD CONSTRAINT credit_grants_public_id_key UNIQUE (public_id);


--
-- Name: credit_ledger_entries credit_ledger_entries_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.credit_ledger_entries
    ADD CONSTRAINT credit_ledger_entries_pkey PRIMARY KEY (id);


--
-- Name: credit_ledger_entries credit_ledger_entries_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.credit_ledger_entries
    ADD CONSTRAINT credit_ledger_entries_public_id_key UNIQUE (public_id);


--
-- Name: customer_blocklist_entries customer_blocklist_entries_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_blocklist_entries
    ADD CONSTRAINT customer_blocklist_entries_id_business_id_key UNIQUE (id, business_id);


--
-- Name: customer_blocklist_entries customer_blocklist_entries_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_blocklist_entries
    ADD CONSTRAINT customer_blocklist_entries_pkey PRIMARY KEY (id);


--
-- Name: customer_blocklist_entries customer_blocklist_entries_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_blocklist_entries
    ADD CONSTRAINT customer_blocklist_entries_public_id_key UNIQUE (public_id);


--
-- Name: customer_blocklist_notes customer_blocklist_notes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_blocklist_notes
    ADD CONSTRAINT customer_blocklist_notes_pkey PRIMARY KEY (id);


--
-- Name: customer_payment_methods customer_payment_methods_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_payment_methods
    ADD CONSTRAINT customer_payment_methods_id_business_id_key UNIQUE (id, business_id);


--
-- Name: customer_payment_methods customer_payment_methods_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_payment_methods
    ADD CONSTRAINT customer_payment_methods_pkey PRIMARY KEY (id);


--
-- Name: customer_payment_methods customer_payment_methods_provider_provider_payment_method_i_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_payment_methods
    ADD CONSTRAINT customer_payment_methods_provider_provider_payment_method_i_key UNIQUE (provider, provider_payment_method_id);


--
-- Name: customer_payment_methods customer_payment_methods_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_payment_methods
    ADD CONSTRAINT customer_payment_methods_public_id_key UNIQUE (public_id);


--
-- Name: customer_portal_sessions customer_portal_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_portal_sessions
    ADD CONSTRAINT customer_portal_sessions_pkey PRIMARY KEY (id);


--
-- Name: customer_portal_sessions customer_portal_sessions_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_portal_sessions
    ADD CONSTRAINT customer_portal_sessions_public_id_key UNIQUE (public_id);


--
-- Name: customer_portal_sessions customer_portal_sessions_token_hash_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_portal_sessions
    ADD CONSTRAINT customer_portal_sessions_token_hash_key UNIQUE (token_hash);


--
-- Name: customer_wallet_ledger_entries customer_wallet_ledger_entries_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_wallet_ledger_entries
    ADD CONSTRAINT customer_wallet_ledger_entries_pkey PRIMARY KEY (id);


--
-- Name: customer_wallet_ledger_entries customer_wallet_ledger_entries_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_wallet_ledger_entries
    ADD CONSTRAINT customer_wallet_ledger_entries_public_id_key UNIQUE (public_id);


--
-- Name: customer_wallets customer_wallets_business_id_customer_id_currency_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_wallets
    ADD CONSTRAINT customer_wallets_business_id_customer_id_currency_key UNIQUE (business_id, customer_id, currency);


--
-- Name: customer_wallets customer_wallets_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_wallets
    ADD CONSTRAINT customer_wallets_id_business_id_key UNIQUE (id, business_id);


--
-- Name: customer_wallets customer_wallets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_wallets
    ADD CONSTRAINT customer_wallets_pkey PRIMARY KEY (id);


--
-- Name: customer_wallets customer_wallets_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_wallets
    ADD CONSTRAINT customer_wallets_public_id_key UNIQUE (public_id);


--
-- Name: customers customers_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customers
    ADD CONSTRAINT customers_id_business_id_key UNIQUE (id, business_id);


--
-- Name: customers customers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customers
    ADD CONSTRAINT customers_pkey PRIMARY KEY (id);


--
-- Name: customers customers_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customers
    ADD CONSTRAINT customers_public_id_key UNIQUE (public_id);


--
-- Name: discount_currency_options discount_currency_options_discount_id_currency_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discount_currency_options
    ADD CONSTRAINT discount_currency_options_discount_id_currency_key UNIQUE (discount_id, currency);


--
-- Name: discount_currency_options discount_currency_options_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discount_currency_options
    ADD CONSTRAINT discount_currency_options_id_business_id_key UNIQUE (id, business_id);


--
-- Name: discount_currency_options discount_currency_options_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discount_currency_options
    ADD CONSTRAINT discount_currency_options_pkey PRIMARY KEY (id);


--
-- Name: discount_customers discount_customers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discount_customers
    ADD CONSTRAINT discount_customers_pkey PRIMARY KEY (discount_id, customer_id);


--
-- Name: discount_products discount_products_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discount_products
    ADD CONSTRAINT discount_products_pkey PRIMARY KEY (discount_id, product_id);


--
-- Name: discount_redemptions discount_redemptions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discount_redemptions
    ADD CONSTRAINT discount_redemptions_pkey PRIMARY KEY (id);


--
-- Name: discount_redemptions discount_redemptions_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discount_redemptions
    ADD CONSTRAINT discount_redemptions_public_id_key UNIQUE (public_id);


--
-- Name: discounts discounts_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discounts
    ADD CONSTRAINT discounts_id_business_id_key UNIQUE (id, business_id);


--
-- Name: discounts discounts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discounts
    ADD CONSTRAINT discounts_pkey PRIMARY KEY (id);


--
-- Name: discounts discounts_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discounts
    ADD CONSTRAINT discounts_public_id_key UNIQUE (public_id);


--
-- Name: disputes disputes_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.disputes
    ADD CONSTRAINT disputes_id_business_id_key UNIQUE (id, business_id);


--
-- Name: disputes disputes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.disputes
    ADD CONSTRAINT disputes_pkey PRIMARY KEY (id);


--
-- Name: disputes disputes_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.disputes
    ADD CONSTRAINT disputes_public_id_key UNIQUE (public_id);


--
-- Name: entitlement_files entitlement_files_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.entitlement_files
    ADD CONSTRAINT entitlement_files_pkey PRIMARY KEY (id);


--
-- Name: entitlement_files entitlement_files_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.entitlement_files
    ADD CONSTRAINT entitlement_files_public_id_key UNIQUE (public_id);


--
-- Name: entitlement_grants entitlement_grants_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.entitlement_grants
    ADD CONSTRAINT entitlement_grants_id_business_id_key UNIQUE (id, business_id);


--
-- Name: entitlement_grants entitlement_grants_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.entitlement_grants
    ADD CONSTRAINT entitlement_grants_pkey PRIMARY KEY (id);


--
-- Name: entitlement_grants entitlement_grants_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.entitlement_grants
    ADD CONSTRAINT entitlement_grants_public_id_key UNIQUE (public_id);


--
-- Name: entitlements entitlements_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.entitlements
    ADD CONSTRAINT entitlements_id_business_id_key UNIQUE (id, business_id);


--
-- Name: entitlements entitlements_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.entitlements
    ADD CONSTRAINT entitlements_pkey PRIMARY KEY (id);


--
-- Name: entitlements entitlements_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.entitlements
    ADD CONSTRAINT entitlements_public_id_key UNIQUE (public_id);


--
-- Name: fund_holds fund_holds_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fund_holds
    ADD CONSTRAINT fund_holds_pkey PRIMARY KEY (id);


--
-- Name: fund_holds fund_holds_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fund_holds
    ADD CONSTRAINT fund_holds_public_id_key UNIQUE (public_id);


--
-- Name: idempotency_records idempotency_records_business_id_operation_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.idempotency_records
    ADD CONSTRAINT idempotency_records_business_id_operation_idempotency_key_key UNIQUE (business_id, operation, idempotency_key);


--
-- Name: idempotency_records idempotency_records_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.idempotency_records
    ADD CONSTRAINT idempotency_records_pkey PRIMARY KEY (id);


--
-- Name: identity_verification_submissions identity_verification_submissions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.identity_verification_submissions
    ADD CONSTRAINT identity_verification_submissions_pkey PRIMARY KEY (id);


--
-- Name: invoices invoices_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_id_business_id_key UNIQUE (id, business_id);


--
-- Name: invoices invoices_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_pkey PRIMARY KEY (id);


--
-- Name: invoices invoices_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_public_id_key UNIQUE (public_id);


--
-- Name: ledger_accounts ledger_accounts_id_currency_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ledger_accounts
    ADD CONSTRAINT ledger_accounts_id_currency_key UNIQUE (id, currency);


--
-- Name: ledger_accounts ledger_accounts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ledger_accounts
    ADD CONSTRAINT ledger_accounts_pkey PRIMARY KEY (id);


--
-- Name: ledger_accounts ledger_accounts_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ledger_accounts
    ADD CONSTRAINT ledger_accounts_public_id_key UNIQUE (public_id);


--
-- Name: ledger_entries ledger_entries_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ledger_entries
    ADD CONSTRAINT ledger_entries_pkey PRIMARY KEY (id);


--
-- Name: ledger_transactions ledger_transactions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ledger_transactions
    ADD CONSTRAINT ledger_transactions_pkey PRIMARY KEY (id);


--
-- Name: ledger_transactions ledger_transactions_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ledger_transactions
    ADD CONSTRAINT ledger_transactions_public_id_key UNIQUE (public_id);


--
-- Name: legal_documents legal_documents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.legal_documents
    ADD CONSTRAINT legal_documents_pkey PRIMARY KEY (id);


--
-- Name: license_key_events license_key_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.license_key_events
    ADD CONSTRAINT license_key_events_pkey PRIMARY KEY (id);


--
-- Name: license_key_instances license_key_instances_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.license_key_instances
    ADD CONSTRAINT license_key_instances_id_business_id_key UNIQUE (id, business_id);


--
-- Name: license_key_instances license_key_instances_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.license_key_instances
    ADD CONSTRAINT license_key_instances_pkey PRIMARY KEY (id);


--
-- Name: license_key_instances license_key_instances_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.license_key_instances
    ADD CONSTRAINT license_key_instances_public_id_key UNIQUE (public_id);


--
-- Name: license_keys license_keys_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.license_keys
    ADD CONSTRAINT license_keys_id_business_id_key UNIQUE (id, business_id);


--
-- Name: license_keys license_keys_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.license_keys
    ADD CONSTRAINT license_keys_pkey PRIMARY KEY (id);


--
-- Name: license_keys license_keys_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.license_keys
    ADD CONSTRAINT license_keys_public_id_key UNIQUE (public_id);


--
-- Name: localized_prices localized_prices_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.localized_prices
    ADD CONSTRAINT localized_prices_id_business_id_key UNIQUE (id, business_id);


--
-- Name: localized_prices localized_prices_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.localized_prices
    ADD CONSTRAINT localized_prices_pkey PRIMARY KEY (id);


--
-- Name: localized_prices localized_prices_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.localized_prices
    ADD CONSTRAINT localized_prices_public_id_key UNIQUE (public_id);


--
-- Name: meter_usage_records meter_usage_records_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.meter_usage_records
    ADD CONSTRAINT meter_usage_records_pkey PRIMARY KEY (id);


--
-- Name: meter_usage_records meter_usage_records_usage_event_id_meter_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.meter_usage_records
    ADD CONSTRAINT meter_usage_records_usage_event_id_meter_id_key UNIQUE (usage_event_id, meter_id);


--
-- Name: meters meters_business_id_event_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.meters
    ADD CONSTRAINT meters_business_id_event_name_key UNIQUE (business_id, event_name);


--
-- Name: meters meters_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.meters
    ADD CONSTRAINT meters_id_business_id_key UNIQUE (id, business_id);


--
-- Name: meters meters_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.meters
    ADD CONSTRAINT meters_pkey PRIMARY KEY (id);


--
-- Name: meters meters_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.meters
    ADD CONSTRAINT meters_public_id_key UNIQUE (public_id);


--
-- Name: outbox_events outbox_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.outbox_events
    ADD CONSTRAINT outbox_events_pkey PRIMARY KEY (id);


--
-- Name: outbox_events outbox_events_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.outbox_events
    ADD CONSTRAINT outbox_events_public_id_key UNIQUE (public_id);


--
-- Name: payment_attempts payment_attempts_payment_id_attempt_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_attempts
    ADD CONSTRAINT payment_attempts_payment_id_attempt_number_key UNIQUE (payment_id, attempt_number);


--
-- Name: payment_attempts payment_attempts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_attempts
    ADD CONSTRAINT payment_attempts_pkey PRIMARY KEY (id);


--
-- Name: payment_attempts payment_attempts_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_attempts
    ADD CONSTRAINT payment_attempts_public_id_key UNIQUE (public_id);


--
-- Name: payment_custom_field_responses payment_custom_field_responses_payment_id_field_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_custom_field_responses
    ADD CONSTRAINT payment_custom_field_responses_payment_id_field_key_key UNIQUE (payment_id, field_key);


--
-- Name: payment_custom_field_responses payment_custom_field_responses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_custom_field_responses
    ADD CONSTRAINT payment_custom_field_responses_pkey PRIMARY KEY (id);


--
-- Name: payment_fee_components payment_fee_components_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_fee_components
    ADD CONSTRAINT payment_fee_components_pkey PRIMARY KEY (id);


--
-- Name: payment_line_items payment_line_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_line_items
    ADD CONSTRAINT payment_line_items_pkey PRIMARY KEY (id);


--
-- Name: payments payments_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_id_business_id_key UNIQUE (id, business_id);


--
-- Name: payments payments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_pkey PRIMARY KEY (id);


--
-- Name: payments payments_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_public_id_key UNIQUE (public_id);


--
-- Name: payout_documents payout_documents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payout_documents
    ADD CONSTRAINT payout_documents_pkey PRIMARY KEY (id);


--
-- Name: payout_items payout_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payout_items
    ADD CONSTRAINT payout_items_pkey PRIMARY KEY (id);


--
-- Name: payouts payouts_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payouts
    ADD CONSTRAINT payouts_id_business_id_key UNIQUE (id, business_id);


--
-- Name: payouts payouts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payouts
    ADD CONSTRAINT payouts_pkey PRIMARY KEY (id);


--
-- Name: payouts payouts_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payouts
    ADD CONSTRAINT payouts_public_id_key UNIQUE (public_id);


--
-- Name: price_tiers price_tiers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.price_tiers
    ADD CONSTRAINT price_tiers_pkey PRIMARY KEY (id);


--
-- Name: price_tiers price_tiers_price_id_tier_order_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.price_tiers
    ADD CONSTRAINT price_tiers_price_id_tier_order_key UNIQUE (price_id, tier_order);


--
-- Name: product_addons product_addons_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_addons
    ADD CONSTRAINT product_addons_pkey PRIMARY KEY (product_id, addon_id);


--
-- Name: product_assets product_assets_id_business_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_assets
    ADD CONSTRAINT product_assets_id_business_unique UNIQUE (id, business_id);


--
-- Name: product_assets product_assets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_assets
    ADD CONSTRAINT product_assets_pkey PRIMARY KEY (id);


--
-- Name: product_assets product_assets_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_assets
    ADD CONSTRAINT product_assets_public_id_key UNIQUE (public_id);


--
-- Name: product_collection_assets product_collection_assets_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_collection_assets
    ADD CONSTRAINT product_collection_assets_id_business_id_key UNIQUE (id, business_id);


--
-- Name: product_collection_assets product_collection_assets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_collection_assets
    ADD CONSTRAINT product_collection_assets_pkey PRIMARY KEY (id);


--
-- Name: product_collection_groups product_collection_groups_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_collection_groups
    ADD CONSTRAINT product_collection_groups_id_business_id_key UNIQUE (id, business_id);


--
-- Name: product_collection_groups product_collection_groups_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_collection_groups
    ADD CONSTRAINT product_collection_groups_pkey PRIMARY KEY (id);


--
-- Name: product_collection_groups product_collection_groups_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_collection_groups
    ADD CONSTRAINT product_collection_groups_public_id_key UNIQUE (public_id);


--
-- Name: product_collection_items product_collection_items_group_id_product_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_collection_items
    ADD CONSTRAINT product_collection_items_group_id_product_id_key UNIQUE (group_id, product_id);


--
-- Name: product_collection_items product_collection_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_collection_items
    ADD CONSTRAINT product_collection_items_pkey PRIMARY KEY (id);


--
-- Name: product_collections product_collections_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_collections
    ADD CONSTRAINT product_collections_id_business_id_key UNIQUE (id, business_id);


--
-- Name: product_collections product_collections_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_collections
    ADD CONSTRAINT product_collections_pkey PRIMARY KEY (id);


--
-- Name: product_collections product_collections_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_collections
    ADD CONSTRAINT product_collections_public_id_key UNIQUE (public_id);


--
-- Name: product_credit_entitlements product_credit_entitlements_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_credit_entitlements
    ADD CONSTRAINT product_credit_entitlements_pkey PRIMARY KEY (id);


--
-- Name: product_credit_entitlements product_credit_entitlements_product_id_credit_entitlement_i_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_credit_entitlements
    ADD CONSTRAINT product_credit_entitlements_product_id_credit_entitlement_i_key UNIQUE (product_id, credit_entitlement_id);


--
-- Name: product_entitlements product_entitlements_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_entitlements
    ADD CONSTRAINT product_entitlements_pkey PRIMARY KEY (id);


--
-- Name: product_entitlements product_entitlements_product_id_entitlement_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_entitlements
    ADD CONSTRAINT product_entitlements_product_id_entitlement_id_key UNIQUE (product_id, entitlement_id);


--
-- Name: product_information_submissions product_information_submissions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_information_submissions
    ADD CONSTRAINT product_information_submissions_pkey PRIMARY KEY (id);


--
-- Name: product_information_urls product_information_urls_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_information_urls
    ADD CONSTRAINT product_information_urls_pkey PRIMARY KEY (id);


--
-- Name: product_price_meters product_price_meters_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_price_meters
    ADD CONSTRAINT product_price_meters_pkey PRIMARY KEY (id);


--
-- Name: product_price_meters product_price_meters_price_id_meter_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_price_meters
    ADD CONSTRAINT product_price_meters_price_id_meter_id_key UNIQUE (price_id, meter_id);


--
-- Name: product_prices product_prices_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_prices
    ADD CONSTRAINT product_prices_id_business_id_key UNIQUE (id, business_id);


--
-- Name: product_prices product_prices_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_prices
    ADD CONSTRAINT product_prices_pkey PRIMARY KEY (id);


--
-- Name: product_prices product_prices_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_prices
    ADD CONSTRAINT product_prices_public_id_key UNIQUE (public_id);


--
-- Name: product_short_links product_short_links_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_short_links
    ADD CONSTRAINT product_short_links_pkey PRIMARY KEY (id);


--
-- Name: product_short_links product_short_links_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_short_links
    ADD CONSTRAINT product_short_links_public_id_key UNIQUE (public_id);


--
-- Name: product_short_links product_short_links_short_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_short_links
    ADD CONSTRAINT product_short_links_short_code_key UNIQUE (short_code);


--
-- Name: products products_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_id_business_id_key UNIQUE (id, business_id);


--
-- Name: products products_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_pkey PRIMARY KEY (id);


--
-- Name: products products_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_public_id_key UNIQUE (public_id);


--
-- Name: provider_events provider_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.provider_events
    ADD CONSTRAINT provider_events_pkey PRIMARY KEY (id);


--
-- Name: provider_events provider_events_provider_provider_event_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.provider_events
    ADD CONSTRAINT provider_events_provider_provider_event_id_key UNIQUE (provider, provider_event_id);


--
-- Name: provider_events provider_events_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.provider_events
    ADD CONSTRAINT provider_events_public_id_key UNIQUE (public_id);


--
-- Name: provider_settlement_items provider_settlement_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.provider_settlement_items
    ADD CONSTRAINT provider_settlement_items_pkey PRIMARY KEY (id);


--
-- Name: provider_settlements provider_settlements_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.provider_settlements
    ADD CONSTRAINT provider_settlements_pkey PRIMARY KEY (id);


--
-- Name: provider_settlements provider_settlements_provider_provider_settlement_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.provider_settlements
    ADD CONSTRAINT provider_settlements_provider_provider_settlement_id_key UNIQUE (provider, provider_settlement_id);


--
-- Name: provider_settlements provider_settlements_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.provider_settlements
    ADD CONSTRAINT provider_settlements_public_id_key UNIQUE (public_id);


--
-- Name: reconciliation_items reconciliation_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reconciliation_items
    ADD CONSTRAINT reconciliation_items_pkey PRIMARY KEY (id);


--
-- Name: reconciliation_runs reconciliation_runs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reconciliation_runs
    ADD CONSTRAINT reconciliation_runs_pkey PRIMARY KEY (id);


--
-- Name: reconciliation_runs reconciliation_runs_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reconciliation_runs
    ADD CONSTRAINT reconciliation_runs_public_id_key UNIQUE (public_id);


--
-- Name: refund_documents refund_documents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refund_documents
    ADD CONSTRAINT refund_documents_pkey PRIMARY KEY (id);


--
-- Name: refund_items refund_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refund_items
    ADD CONSTRAINT refund_items_pkey PRIMARY KEY (id);


--
-- Name: refund_items refund_items_refund_id_payment_line_item_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refund_items
    ADD CONSTRAINT refund_items_refund_id_payment_line_item_id_key UNIQUE (refund_id, payment_line_item_id);


--
-- Name: refunds refunds_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refunds
    ADD CONSTRAINT refunds_id_business_id_key UNIQUE (id, business_id);


--
-- Name: refunds refunds_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refunds
    ADD CONSTRAINT refunds_pkey PRIMARY KEY (id);


--
-- Name: refunds refunds_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refunds
    ADD CONSTRAINT refunds_public_id_key UNIQUE (public_id);


--
-- Name: session_security_challenges session_security_challenges_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.session_security_challenges
    ADD CONSTRAINT session_security_challenges_pkey PRIMARY KEY (id);


--
-- Name: session_security_contexts session_security_contexts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.session_security_contexts
    ADD CONSTRAINT session_security_contexts_pkey PRIMARY KEY (id);


--
-- Name: subscription_addons subscription_addons_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_addons
    ADD CONSTRAINT subscription_addons_pkey PRIMARY KEY (id);


--
-- Name: subscription_addons subscription_addons_subscription_id_addon_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_addons
    ADD CONSTRAINT subscription_addons_subscription_id_addon_id_key UNIQUE (subscription_id, addon_id);


--
-- Name: subscription_change_addons subscription_change_addons_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_change_addons
    ADD CONSTRAINT subscription_change_addons_pkey PRIMARY KEY (id);


--
-- Name: subscription_change_addons subscription_change_addons_subscription_change_id_addon_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_change_addons
    ADD CONSTRAINT subscription_change_addons_subscription_change_id_addon_id_key UNIQUE (subscription_change_id, addon_id);


--
-- Name: subscription_changes subscription_changes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_changes
    ADD CONSTRAINT subscription_changes_pkey PRIMARY KEY (id);


--
-- Name: subscription_changes subscription_changes_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_changes
    ADD CONSTRAINT subscription_changes_public_id_key UNIQUE (public_id);


--
-- Name: subscription_charges subscription_charges_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_charges
    ADD CONSTRAINT subscription_charges_pkey PRIMARY KEY (id);


--
-- Name: subscription_charges subscription_charges_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_charges
    ADD CONSTRAINT subscription_charges_public_id_key UNIQUE (public_id);


--
-- Name: subscription_custom_field_responses subscription_custom_field_respons_subscription_id_field_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_custom_field_responses
    ADD CONSTRAINT subscription_custom_field_respons_subscription_id_field_key_key UNIQUE (subscription_id, field_key);


--
-- Name: subscription_custom_field_responses subscription_custom_field_responses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_custom_field_responses
    ADD CONSTRAINT subscription_custom_field_responses_pkey PRIMARY KEY (id);


--
-- Name: subscription_discounts subscription_discounts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_discounts
    ADD CONSTRAINT subscription_discounts_pkey PRIMARY KEY (id);


--
-- Name: subscription_discounts subscription_discounts_subscription_id_discount_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_discounts
    ADD CONSTRAINT subscription_discounts_subscription_id_discount_id_key UNIQUE (subscription_id, discount_id);


--
-- Name: subscription_dunning_attempts subscription_dunning_attempts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_dunning_attempts
    ADD CONSTRAINT subscription_dunning_attempts_pkey PRIMARY KEY (id);


--
-- Name: subscription_dunning_attempts subscription_dunning_attempts_subscription_id_attempt_numbe_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_dunning_attempts
    ADD CONSTRAINT subscription_dunning_attempts_subscription_id_attempt_numbe_key UNIQUE (subscription_id, attempt_number);


--
-- Name: subscription_items subscription_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_items
    ADD CONSTRAINT subscription_items_pkey PRIMARY KEY (id);


--
-- Name: subscription_one_time_items subscription_one_time_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_one_time_items
    ADD CONSTRAINT subscription_one_time_items_pkey PRIMARY KEY (id);


--
-- Name: subscriptions subscriptions_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscriptions
    ADD CONSTRAINT subscriptions_id_business_id_key UNIQUE (id, business_id);


--
-- Name: subscriptions subscriptions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscriptions
    ADD CONSTRAINT subscriptions_pkey PRIMARY KEY (id);


--
-- Name: subscriptions subscriptions_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscriptions
    ADD CONSTRAINT subscriptions_public_id_key UNIQUE (public_id);


--
-- Name: tax_calculations tax_calculations_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tax_calculations
    ADD CONSTRAINT tax_calculations_id_business_id_key UNIQUE (id, business_id);


--
-- Name: tax_calculations tax_calculations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tax_calculations
    ADD CONSTRAINT tax_calculations_pkey PRIMARY KEY (id);


--
-- Name: tax_calculations tax_calculations_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tax_calculations
    ADD CONSTRAINT tax_calculations_public_id_key UNIQUE (public_id);


--
-- Name: tax_lines tax_lines_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tax_lines
    ADD CONSTRAINT tax_lines_pkey PRIMARY KEY (id);


--
-- Name: trusted_devices trusted_devices_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.trusted_devices
    ADD CONSTRAINT trusted_devices_pkey PRIMARY KEY (id);


--
-- Name: usage_events usage_events_business_id_external_event_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usage_events
    ADD CONSTRAINT usage_events_business_id_external_event_id_key UNIQUE (business_id, external_event_id);


--
-- Name: usage_events usage_events_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usage_events
    ADD CONSTRAINT usage_events_id_business_id_key UNIQUE (id, business_id);


--
-- Name: usage_events usage_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usage_events
    ADD CONSTRAINT usage_events_pkey PRIMARY KEY (id);


--
-- Name: usage_events usage_events_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usage_events
    ADD CONSTRAINT usage_events_public_id_key UNIQUE (public_id);


--
-- Name: user_notifications user_notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_notifications
    ADD CONSTRAINT user_notifications_pkey PRIMARY KEY (id);


--
-- Name: user_totp_factors user_totp_factors_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_totp_factors
    ADD CONSTRAINT user_totp_factors_pkey PRIMARY KEY (id);


--
-- Name: user_totp_recovery_codes user_totp_recovery_codes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_totp_recovery_codes
    ADD CONSTRAINT user_totp_recovery_codes_pkey PRIMARY KEY (id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: verification_case_events verification_case_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.verification_case_events
    ADD CONSTRAINT verification_case_events_pkey PRIMARY KEY (id);


--
-- Name: verification_cases verification_cases_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.verification_cases
    ADD CONSTRAINT verification_cases_pkey PRIMARY KEY (id);


--
-- Name: webhook_deliveries webhook_deliveries_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.webhook_deliveries
    ADD CONSTRAINT webhook_deliveries_id_business_id_key UNIQUE (id, business_id);


--
-- Name: webhook_deliveries webhook_deliveries_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.webhook_deliveries
    ADD CONSTRAINT webhook_deliveries_pkey PRIMARY KEY (id);


--
-- Name: webhook_deliveries webhook_deliveries_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.webhook_deliveries
    ADD CONSTRAINT webhook_deliveries_public_id_key UNIQUE (public_id);


--
-- Name: webhook_delivery_attempts webhook_delivery_attempts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.webhook_delivery_attempts
    ADD CONSTRAINT webhook_delivery_attempts_pkey PRIMARY KEY (id);


--
-- Name: webhook_delivery_attempts webhook_delivery_attempts_webhook_delivery_id_attempt_numbe_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.webhook_delivery_attempts
    ADD CONSTRAINT webhook_delivery_attempts_webhook_delivery_id_attempt_numbe_key UNIQUE (webhook_delivery_id, attempt_number);


--
-- Name: webhook_endpoint_headers webhook_endpoint_headers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.webhook_endpoint_headers
    ADD CONSTRAINT webhook_endpoint_headers_pkey PRIMARY KEY (id);


--
-- Name: webhook_endpoint_headers webhook_endpoint_headers_webhook_endpoint_id_header_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.webhook_endpoint_headers
    ADD CONSTRAINT webhook_endpoint_headers_webhook_endpoint_id_header_name_key UNIQUE (webhook_endpoint_id, header_name);


--
-- Name: webhook_endpoints webhook_endpoints_id_business_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.webhook_endpoints
    ADD CONSTRAINT webhook_endpoints_id_business_id_key UNIQUE (id, business_id);


--
-- Name: webhook_endpoints webhook_endpoints_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.webhook_endpoints
    ADD CONSTRAINT webhook_endpoints_pkey PRIMARY KEY (id);


--
-- Name: webhook_endpoints webhook_endpoints_public_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.webhook_endpoints
    ADD CONSTRAINT webhook_endpoints_public_id_key UNIQUE (public_id);


--
-- Name: audit_logs_business_time_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX audit_logs_business_time_idx ON public.audit_logs USING btree (business_id, created_at DESC);


--
-- Name: auth_rate_limits_scope_key_window_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX auth_rate_limits_scope_key_window_idx ON public.auth_rate_limits USING btree (scope, key_hash, window_started_at);


--
-- Name: auth_rate_limits_window_started_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX auth_rate_limits_window_started_at_idx ON public.auth_rate_limits USING btree (window_started_at);


--
-- Name: balance_ledger_entries_api_list_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX balance_ledger_entries_api_list_idx ON public.balance_ledger_entries USING btree (business_id, event_type, created_at DESC);


--
-- Name: balance_ledger_entries_business_time_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX balance_ledger_entries_business_time_idx ON public.balance_ledger_entries USING btree (business_id, created_at DESC);


--
-- Name: bank_verification_submissions_active_case_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX bank_verification_submissions_active_case_idx ON public.bank_verification_submissions USING btree (verification_case_id) WHERE (status = ANY (ARRAY['draft'::public.verification_status, 'pending'::public.verification_status]));


--
-- Name: bank_verification_submissions_case_version_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX bank_verification_submissions_case_version_idx ON public.bank_verification_submissions USING btree (verification_case_id, version);


--
-- Name: bank_verification_submissions_iban_blind_index_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX bank_verification_submissions_iban_blind_index_idx ON public.bank_verification_submissions USING btree (iban_blind_index);


--
-- Name: bank_verification_submissions_status_submitted_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX bank_verification_submissions_status_submitted_at_idx ON public.bank_verification_submissions USING btree (status, submitted_at);


--
-- Name: business_api_keys_business_active_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX business_api_keys_business_active_idx ON public.business_api_keys USING btree (business_id, environment, created_at DESC) WHERE (revoked_at IS NULL);


--
-- Name: business_archive_otp_challenges_expires_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX business_archive_otp_challenges_expires_at_idx ON public.business_archive_otp_challenges USING btree (expires_at);


--
-- Name: business_archive_otp_challenges_lookup_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX business_archive_otp_challenges_lookup_idx ON public.business_archive_otp_challenges USING btree (business_id, clerk_user_id, created_at);


--
-- Name: business_brands_active_business_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX business_brands_active_business_id_idx ON public.business_brands USING btree (business_id) WHERE (archived_at IS NULL);


--
-- Name: business_brands_business_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX business_brands_business_id_idx ON public.business_brands USING btree (business_id);


--
-- Name: business_brands_clerk_org_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX business_brands_clerk_org_id_idx ON public.business_brands USING btree (clerk_org_id);


--
-- Name: business_brands_public_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX business_brands_public_id_idx ON public.business_brands USING btree (public_id);


--
-- Name: business_members_business_user_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX business_members_business_user_idx ON public.business_members USING btree (business_id, user_id);


--
-- Name: business_members_clerk_membership_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX business_members_clerk_membership_id_idx ON public.business_members USING btree (clerk_membership_id);


--
-- Name: business_payment_methods_business_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX business_payment_methods_business_id_idx ON public.business_payment_methods USING btree (business_id);


--
-- Name: business_payment_methods_business_method_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX business_payment_methods_business_method_idx ON public.business_payment_methods USING btree (business_id, method_id);


--
-- Name: business_payout_accounts_default_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX business_payout_accounts_default_idx ON public.business_payout_accounts USING btree (business_id, payout_currency) WHERE ((is_default = true) AND ((status)::text = 'active'::text));


--
-- Name: business_ppp_prices_business_country_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX business_ppp_prices_business_country_idx ON public.business_ppp_prices USING btree (business_id, country_code);


--
-- Name: business_ppp_prices_business_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX business_ppp_prices_business_id_idx ON public.business_ppp_prices USING btree (business_id);


--
-- Name: business_verification_directors_submission_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX business_verification_directors_submission_id_idx ON public.business_verification_directors USING btree (submission_id);


--
-- Name: business_verification_documents_director_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX business_verification_documents_director_id_idx ON public.business_verification_documents USING btree (director_id);


--
-- Name: business_verification_documents_submission_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX business_verification_documents_submission_id_idx ON public.business_verification_documents USING btree (submission_id);


--
-- Name: business_verification_submissions_active_case_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX business_verification_submissions_active_case_idx ON public.business_verification_submissions USING btree (verification_case_id) WHERE (status = ANY (ARRAY['draft'::public.verification_status, 'pending'::public.verification_status]));


--
-- Name: business_verification_submissions_case_version_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX business_verification_submissions_case_version_idx ON public.business_verification_submissions USING btree (verification_case_id, version);


--
-- Name: business_verification_submissions_status_submitted_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX business_verification_submissions_status_submitted_at_idx ON public.business_verification_submissions USING btree (status, submitted_at);


--
-- Name: businesses_archived_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX businesses_archived_at_idx ON public.businesses USING btree (archived_at);


--
-- Name: businesses_clerk_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX businesses_clerk_id_idx ON public.businesses USING btree (clerk_id);


--
-- Name: businesses_operational_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX businesses_operational_status_idx ON public.businesses USING btree (operational_status, archived_at);


--
-- Name: businesses_public_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX businesses_public_id_idx ON public.businesses USING btree (public_id);


--
-- Name: checkout_items_session_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX checkout_items_session_idx ON public.checkout_items USING btree (checkout_session_id);


--
-- Name: checkout_sessions_business_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX checkout_sessions_business_status_idx ON public.checkout_sessions USING btree (business_id, status, created_at DESC);


--
-- Name: checkout_sessions_customer_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX checkout_sessions_customer_idx ON public.checkout_sessions USING btree (business_id, customer_id, created_at DESC);


--
-- Name: checkout_sessions_expiry_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX checkout_sessions_expiry_idx ON public.checkout_sessions USING btree (expires_at) WHERE ((status)::text = ANY ((ARRAY['created'::character varying, 'open'::character varying])::text[]));


--
-- Name: credit_entitlements_api_list_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX credit_entitlements_api_list_idx ON public.credit_entitlements USING btree (business_id, deleted_at, created_at DESC);


--
-- Name: credit_ledger_customer_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX credit_ledger_customer_idx ON public.credit_ledger_entries USING btree (business_id, customer_id, credit_entitlement_id, created_at DESC);


--
-- Name: customer_blocklist_active_identifier_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX customer_blocklist_active_identifier_idx ON public.customer_blocklist_entries USING btree (business_id, identifier_type, identifier_hash) WHERE (unblocked_at IS NULL);


--
-- Name: customer_payment_methods_default_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX customer_payment_methods_default_idx ON public.customer_payment_methods USING btree (business_id, customer_id) WHERE ((is_default = true) AND ((status)::text = 'active'::text));


--
-- Name: customer_portal_sessions_expiry_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX customer_portal_sessions_expiry_idx ON public.customer_portal_sessions USING btree (expires_at) WHERE (consumed_at IS NULL);


--
-- Name: customers_business_email_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX customers_business_email_idx ON public.customers USING btree (business_id, lower((email)::text), created_at DESC);


--
-- Name: discount_currency_options_one_default_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX discount_currency_options_one_default_idx ON public.discount_currency_options USING btree (discount_id) WHERE (is_default = true);


--
-- Name: discounts_active_code_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX discounts_active_code_idx ON public.discounts USING btree (business_id, lower((code)::text)) WHERE ((code IS NOT NULL) AND ((status)::text = 'active'::text));


--
-- Name: discounts_api_list_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX discounts_api_list_idx ON public.discounts USING btree (business_id, created_at DESC);


--
-- Name: disputes_payment_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX disputes_payment_idx ON public.disputes USING btree (business_id, payment_id, opened_at DESC);


--
-- Name: disputes_provider_dispute_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX disputes_provider_dispute_idx ON public.disputes USING btree (provider, provider_dispute_id) WHERE (provider_dispute_id IS NOT NULL);


--
-- Name: entitlement_grants_customer_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX entitlement_grants_customer_idx ON public.entitlement_grants USING btree (business_id, customer_id, status);


--
-- Name: fund_holds_release_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX fund_holds_release_idx ON public.fund_holds USING btree (release_at) WHERE (((status)::text = 'active'::text) AND (release_at IS NOT NULL));


--
-- Name: idempotency_records_expiry_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idempotency_records_expiry_idx ON public.idempotency_records USING btree (expires_at);


--
-- Name: identity_verification_submissions_active_case_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX identity_verification_submissions_active_case_idx ON public.identity_verification_submissions USING btree (verification_case_id) WHERE (status = ANY (ARRAY['draft'::public.verification_status, 'pending'::public.verification_status]));


--
-- Name: identity_verification_submissions_case_version_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX identity_verification_submissions_case_version_idx ON public.identity_verification_submissions USING btree (verification_case_id, version);


--
-- Name: identity_verification_submissions_national_id_blind_index_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX identity_verification_submissions_national_id_blind_index_idx ON public.identity_verification_submissions USING btree (national_id_blind_index);


--
-- Name: identity_verification_submissions_status_submitted_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX identity_verification_submissions_status_submitted_at_idx ON public.identity_verification_submissions USING btree (status, submitted_at);


--
-- Name: invoices_business_number_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX invoices_business_number_idx ON public.invoices USING btree (business_id, invoice_number) WHERE (invoice_number IS NOT NULL);


--
-- Name: ledger_accounts_scope_code_currency_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX ledger_accounts_scope_code_currency_idx ON public.ledger_accounts USING btree (COALESCE(business_id, '00000000-0000-0000-0000-000000000000'::uuid), code, currency);


--
-- Name: ledger_entries_account_time_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ledger_entries_account_time_idx ON public.ledger_entries USING btree (account_id, created_at DESC);


--
-- Name: ledger_entries_transaction_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ledger_entries_transaction_idx ON public.ledger_entries USING btree (transaction_id);


--
-- Name: ledger_transactions_idempotency_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX ledger_transactions_idempotency_idx ON public.ledger_transactions USING btree (COALESCE(business_id, '00000000-0000-0000-0000-000000000000'::uuid), idempotency_key) WHERE (idempotency_key IS NOT NULL);


--
-- Name: legal_documents_key_version_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX legal_documents_key_version_idx ON public.legal_documents USING btree (key, version);


--
-- Name: license_key_instances_api_list_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX license_key_instances_api_list_idx ON public.license_key_instances USING btree (business_id, license_key_id, created_at DESC);


--
-- Name: license_keys_api_list_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX license_keys_api_list_idx ON public.license_keys USING btree (business_id, status, source, created_at DESC);


--
-- Name: license_keys_business_hash_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX license_keys_business_hash_idx ON public.license_keys USING btree (business_id, key_hash);


--
-- Name: license_keys_public_hash_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX license_keys_public_hash_idx ON public.license_keys USING btree (key_hash);


--
-- Name: license_keys_customer_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX license_keys_customer_idx ON public.license_keys USING btree (business_id, customer_id, created_at DESC);


--
-- Name: localized_prices_by_country_active_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX localized_prices_by_country_active_idx ON public.localized_prices USING btree (product_id, country_code) WHERE (((mode)::text = 'by_country'::text) AND (archived_at IS NULL) AND (active = true));


--
-- Name: localized_prices_by_currency_active_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX localized_prices_by_currency_active_idx ON public.localized_prices USING btree (product_id, currency) WHERE (((mode)::text = 'by_currency'::text) AND (archived_at IS NULL) AND (active = true));


--
-- Name: localized_prices_product_active_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX localized_prices_product_active_idx ON public.localized_prices USING btree (business_id, product_id, archived_at, created_at DESC);


--
-- Name: meter_usage_records_meter_time_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX meter_usage_records_meter_time_idx ON public.meter_usage_records USING btree (business_id, meter_id, created_at DESC);


--
-- Name: meters_business_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX meters_business_status_idx ON public.meters USING btree (business_id, status, created_at DESC);


--
-- Name: outbox_events_dispatch_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX outbox_events_dispatch_idx ON public.outbox_events USING btree (available_at, created_at) WHERE ((status)::text = ANY ((ARRAY['pending'::character varying, 'failed'::character varying])::text[]));


--
-- Name: payments_business_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX payments_business_status_idx ON public.payments USING btree (business_id, status, created_at DESC);


--
-- Name: payments_customer_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX payments_customer_idx ON public.payments USING btree (business_id, customer_id, created_at DESC);


--
-- Name: payments_provider_payment_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX payments_provider_payment_idx ON public.payments USING btree (provider, provider_payment_id) WHERE (provider_payment_id IS NOT NULL);


--
-- Name: payouts_business_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX payouts_business_idx ON public.payouts USING btree (business_id, status, created_at DESC);


--
-- Name: payouts_provider_payout_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX payouts_provider_payout_idx ON public.payouts USING btree (provider, provider_payout_id) WHERE (provider_payout_id IS NOT NULL);


--
-- Name: product_collection_groups_collection_order_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX product_collection_groups_collection_order_idx ON public.product_collection_groups USING btree (business_id, collection_id, sort_order);


--
-- Name: product_collection_items_group_order_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX product_collection_items_group_order_idx ON public.product_collection_items USING btree (business_id, group_id, sort_order);


--
-- Name: product_information_options_group_code_submission_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX product_information_options_group_code_submission_idx ON public.product_information_options USING btree ("group", code, submission_id);


--
-- Name: product_information_options_submission_group_code_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX product_information_options_submission_group_code_idx ON public.product_information_options USING btree (submission_id, "group", code);


--
-- Name: product_information_submissions_active_case_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX product_information_submissions_active_case_idx ON public.product_information_submissions USING btree (verification_case_id) WHERE (status = ANY (ARRAY['draft'::public.verification_status, 'pending'::public.verification_status]));


--
-- Name: product_information_submissions_case_version_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX product_information_submissions_case_version_idx ON public.product_information_submissions USING btree (verification_case_id, version);


--
-- Name: product_information_submissions_status_submitted_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX product_information_submissions_status_submitted_at_idx ON public.product_information_submissions USING btree (status, submitted_at);


--
-- Name: product_information_urls_normalized_host_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX product_information_urls_normalized_host_idx ON public.product_information_urls USING btree (normalized_host);


--
-- Name: product_information_urls_submission_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX product_information_urls_submission_id_idx ON public.product_information_urls USING btree (submission_id);


--
-- Name: product_information_urls_submission_type_url_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX product_information_urls_submission_type_url_idx ON public.product_information_urls USING btree (submission_id, type, url);


--
-- Name: product_prices_default_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX product_prices_default_idx ON public.product_prices USING btree (product_id, currency) WHERE ((is_default = true) AND (active = true));


--
-- Name: product_prices_product_active_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX product_prices_product_active_idx ON public.product_prices USING btree (business_id, product_id, active);


--
-- Name: products_business_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX products_business_status_idx ON public.products USING btree (business_id, status, approval_status, created_at DESC);


--
-- Name: provider_events_processing_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX provider_events_processing_idx ON public.provider_events USING btree (processing_status, received_at) WHERE ((processing_status)::text = ANY ((ARRAY['pending'::character varying, 'failed'::character varying])::text[]));


--
-- Name: provider_settlement_items_business_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX provider_settlement_items_business_idx ON public.provider_settlement_items USING btree (business_id, created_at DESC);


--
-- Name: refunds_payment_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX refunds_payment_idx ON public.refunds USING btree (business_id, payment_id, requested_at DESC);


--
-- Name: refunds_provider_refund_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX refunds_provider_refund_idx ON public.refunds USING btree (provider, provider_refund_id) WHERE (provider_refund_id IS NOT NULL);


--
-- Name: session_security_challenges_nonce_hash_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX session_security_challenges_nonce_hash_idx ON public.session_security_challenges USING btree (nonce_hash);


--
-- Name: session_security_challenges_session_expiry_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX session_security_challenges_session_expiry_idx ON public.session_security_challenges USING btree (session_hash, expires_at);


--
-- Name: session_security_contexts_session_hash_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX session_security_contexts_session_hash_idx ON public.session_security_contexts USING btree (session_hash);


--
-- Name: session_security_contexts_user_observed_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX session_security_contexts_user_observed_idx ON public.session_security_contexts USING btree (user_id, last_observed_at);


--
-- Name: subscriptions_customer_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX subscriptions_customer_idx ON public.subscriptions USING btree (business_id, customer_id, created_at DESC);


--
-- Name: subscriptions_provider_subscription_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX subscriptions_provider_subscription_idx ON public.subscriptions USING btree (provider, provider_subscription_id) WHERE (provider_subscription_id IS NOT NULL);


--
-- Name: trusted_devices_user_active_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX trusted_devices_user_active_idx ON public.trusted_devices USING btree (user_id, revoked_at);


--
-- Name: trusted_devices_user_key_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX trusted_devices_user_key_idx ON public.trusted_devices USING btree (user_id, public_key_fingerprint);


--
-- Name: usage_events_customer_time_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX usage_events_customer_time_idx ON public.usage_events USING btree (business_id, customer_id, occurred_at DESC);


--
-- Name: usage_events_name_time_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX usage_events_name_time_idx ON public.usage_events USING btree (business_id, event_name, occurred_at DESC);


--
-- Name: user_notifications_user_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX user_notifications_user_created_at_idx ON public.user_notifications USING btree (user_id, created_at);


--
-- Name: user_notifications_user_unread_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX user_notifications_user_unread_idx ON public.user_notifications USING btree (user_id, is_read);


--
-- Name: user_totp_factors_user_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX user_totp_factors_user_idx ON public.user_totp_factors USING btree (user_id);


--
-- Name: user_totp_recovery_code_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX user_totp_recovery_code_idx ON public.user_totp_recovery_codes USING btree (code_hash);


--
-- Name: user_totp_recovery_codes_user_active_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX user_totp_recovery_codes_user_active_idx ON public.user_totp_recovery_codes USING btree (user_id, used_at);


--
-- Name: users_clerk_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX users_clerk_id_idx ON public.users USING btree (clerk_id);


--
-- Name: verification_case_events_bank_submission_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX verification_case_events_bank_submission_id_idx ON public.verification_case_events USING btree (bank_submission_id);


--
-- Name: verification_case_events_business_submission_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX verification_case_events_business_submission_id_idx ON public.verification_case_events USING btree (business_submission_id);


--
-- Name: verification_case_events_case_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX verification_case_events_case_created_at_idx ON public.verification_case_events USING btree (verification_case_id, created_at);


--
-- Name: verification_case_events_identity_submission_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX verification_case_events_identity_submission_id_idx ON public.verification_case_events USING btree (identity_submission_id);


--
-- Name: verification_case_events_submission_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX verification_case_events_submission_id_idx ON public.verification_case_events USING btree (submission_id);


--
-- Name: verification_cases_business_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX verification_cases_business_id_idx ON public.verification_cases USING btree (business_id);


--
-- Name: verification_cases_business_type_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX verification_cases_business_type_idx ON public.verification_cases USING btree (business_id, type);


--
-- Name: verification_cases_status_submitted_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX verification_cases_status_submitted_at_idx ON public.verification_cases USING btree (status, submitted_at);


--
-- Name: webhook_deliveries_retry_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX webhook_deliveries_retry_idx ON public.webhook_deliveries USING btree (next_attempt_at, created_at) WHERE ((status)::text = ANY ((ARRAY['pending'::character varying, 'failed'::character varying])::text[]));


--
-- Name: webhook_endpoints_api_list_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX webhook_endpoints_api_list_idx ON public.webhook_endpoints USING btree (business_id, created_at DESC);


--
-- Name: webhook_endpoints_business_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX webhook_endpoints_business_idx ON public.webhook_endpoints USING btree (business_id, enabled, created_at DESC);


--
-- Name: addons addons_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER addons_touch_updated_at BEFORE UPDATE ON public.addons FOR EACH ROW EXECUTE FUNCTION public.hakede_touch_updated_at();


--
-- Name: business_payout_accounts business_payout_accounts_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER business_payout_accounts_touch_updated_at BEFORE UPDATE ON public.business_payout_accounts FOR EACH ROW EXECUTE FUNCTION public.hakede_touch_updated_at();


--
-- Name: business_payout_accounts business_payout_accounts_validate_submission; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER business_payout_accounts_validate_submission BEFORE INSERT OR UPDATE OF business_id, bank_verification_submission_id, status ON public.business_payout_accounts FOR EACH ROW EXECUTE FUNCTION public.hakede_validate_payout_account_submission();


--
-- Name: business_provider_accounts business_provider_accounts_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER business_provider_accounts_touch_updated_at BEFORE UPDATE ON public.business_provider_accounts FOR EACH ROW EXECUTE FUNCTION public.hakede_touch_updated_at();


--
-- Name: checkout_sessions checkout_sessions_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER checkout_sessions_touch_updated_at BEFORE UPDATE ON public.checkout_sessions FOR EACH ROW EXECUTE FUNCTION public.hakede_touch_updated_at();


--
-- Name: credit_balances credit_balances_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER credit_balances_touch_updated_at BEFORE UPDATE ON public.credit_balances FOR EACH ROW EXECUTE FUNCTION public.hakede_touch_updated_at();


--
-- Name: credit_entitlements credit_entitlements_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER credit_entitlements_touch_updated_at BEFORE UPDATE ON public.credit_entitlements FOR EACH ROW EXECUTE FUNCTION public.hakede_touch_updated_at();


--
-- Name: customer_payment_methods customer_payment_methods_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER customer_payment_methods_touch_updated_at BEFORE UPDATE ON public.customer_payment_methods FOR EACH ROW EXECUTE FUNCTION public.hakede_touch_updated_at();


--
-- Name: customer_wallets customer_wallets_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER customer_wallets_touch_updated_at BEFORE UPDATE ON public.customer_wallets FOR EACH ROW EXECUTE FUNCTION public.hakede_touch_updated_at();


--
-- Name: customers customers_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER customers_touch_updated_at BEFORE UPDATE ON public.customers FOR EACH ROW EXECUTE FUNCTION public.hakede_touch_updated_at();


--
-- Name: discount_currency_options discount_currency_options_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER discount_currency_options_touch_updated_at BEFORE UPDATE ON public.discount_currency_options FOR EACH ROW EXECUTE FUNCTION public.hakede_touch_updated_at();


--
-- Name: discounts discounts_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER discounts_touch_updated_at BEFORE UPDATE ON public.discounts FOR EACH ROW EXECUTE FUNCTION public.hakede_touch_updated_at();


--
-- Name: disputes disputes_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER disputes_touch_updated_at BEFORE UPDATE ON public.disputes FOR EACH ROW EXECUTE FUNCTION public.hakede_touch_updated_at();


--
-- Name: fund_holds fund_holds_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER fund_holds_touch_updated_at BEFORE UPDATE ON public.fund_holds FOR EACH ROW EXECUTE FUNCTION public.hakede_touch_updated_at();


--
-- Name: idempotency_records idempotency_records_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER idempotency_records_touch_updated_at BEFORE UPDATE ON public.idempotency_records FOR EACH ROW EXECUTE FUNCTION public.hakede_touch_updated_at();


--
-- Name: invoices invoices_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER invoices_touch_updated_at BEFORE UPDATE ON public.invoices FOR EACH ROW EXECUTE FUNCTION public.hakede_touch_updated_at();


--
-- Name: ledger_entries ledger_entries_protect_posted; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER ledger_entries_protect_posted BEFORE INSERT OR DELETE OR UPDATE ON public.ledger_entries FOR EACH ROW EXECUTE FUNCTION public.hakede_protect_posted_ledger_entries();


--
-- Name: ledger_transactions ledger_transactions_validate_posting; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER ledger_transactions_validate_posting BEFORE DELETE OR UPDATE ON public.ledger_transactions FOR EACH ROW EXECUTE FUNCTION public.hakede_validate_ledger_posting();


--
-- Name: license_key_instances license_key_instances_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER license_key_instances_touch_updated_at BEFORE UPDATE ON public.license_key_instances FOR EACH ROW EXECUTE FUNCTION public.hakede_touch_updated_at();


--
-- Name: license_keys license_keys_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER license_keys_touch_updated_at BEFORE UPDATE ON public.license_keys FOR EACH ROW EXECUTE FUNCTION public.hakede_touch_updated_at();


--
-- Name: localized_prices localized_prices_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER localized_prices_touch_updated_at BEFORE UPDATE ON public.localized_prices FOR EACH ROW EXECUTE FUNCTION public.hakede_touch_updated_at();


--
-- Name: meters meters_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER meters_touch_updated_at BEFORE UPDATE ON public.meters FOR EACH ROW EXECUTE FUNCTION public.hakede_touch_updated_at();


--
-- Name: payments payments_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER payments_touch_updated_at BEFORE UPDATE ON public.payments FOR EACH ROW EXECUTE FUNCTION public.hakede_touch_updated_at();


--
-- Name: payouts payouts_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER payouts_touch_updated_at BEFORE UPDATE ON public.payouts FOR EACH ROW EXECUTE FUNCTION public.hakede_touch_updated_at();


--
-- Name: product_collections product_collections_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER product_collections_touch_updated_at BEFORE UPDATE ON public.product_collections FOR EACH ROW EXECUTE FUNCTION public.hakede_touch_updated_at();


--
-- Name: product_prices product_prices_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER product_prices_touch_updated_at BEFORE UPDATE ON public.product_prices FOR EACH ROW EXECUTE FUNCTION public.hakede_touch_updated_at();


--
-- Name: products products_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER products_touch_updated_at BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.hakede_touch_updated_at();


--
-- Name: provider_settlements provider_settlements_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER provider_settlements_touch_updated_at BEFORE UPDATE ON public.provider_settlements FOR EACH ROW EXECUTE FUNCTION public.hakede_touch_updated_at();


--
-- Name: refunds refunds_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER refunds_touch_updated_at BEFORE UPDATE ON public.refunds FOR EACH ROW EXECUTE FUNCTION public.hakede_touch_updated_at();


--
-- Name: subscription_addons subscription_addons_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER subscription_addons_touch_updated_at BEFORE UPDATE ON public.subscription_addons FOR EACH ROW EXECUTE FUNCTION public.hakede_touch_updated_at();


--
-- Name: subscription_discounts subscription_discounts_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER subscription_discounts_touch_updated_at BEFORE UPDATE ON public.subscription_discounts FOR EACH ROW EXECUTE FUNCTION public.hakede_touch_updated_at();


--
-- Name: subscription_items subscription_items_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER subscription_items_touch_updated_at BEFORE UPDATE ON public.subscription_items FOR EACH ROW EXECUTE FUNCTION public.hakede_touch_updated_at();


--
-- Name: subscriptions subscriptions_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER subscriptions_touch_updated_at BEFORE UPDATE ON public.subscriptions FOR EACH ROW EXECUTE FUNCTION public.hakede_touch_updated_at();


--
-- Name: webhook_deliveries webhook_deliveries_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER webhook_deliveries_touch_updated_at BEFORE UPDATE ON public.webhook_deliveries FOR EACH ROW EXECUTE FUNCTION public.hakede_touch_updated_at();


--
-- Name: webhook_endpoint_headers webhook_endpoint_headers_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER webhook_endpoint_headers_touch_updated_at BEFORE UPDATE ON public.webhook_endpoint_headers FOR EACH ROW EXECUTE FUNCTION public.hakede_touch_updated_at();


--
-- Name: webhook_endpoints webhook_endpoints_touch_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER webhook_endpoints_touch_updated_at BEFORE UPDATE ON public.webhook_endpoints FOR EACH ROW EXECUTE FUNCTION public.hakede_touch_updated_at();


--
-- Name: addon_assets addon_assets_addon_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.addon_assets
    ADD CONSTRAINT addon_assets_addon_business_fk FOREIGN KEY (addon_id, business_id) REFERENCES public.addons(id, business_id) ON DELETE CASCADE;


--
-- Name: addon_assets addon_assets_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.addon_assets
    ADD CONSTRAINT addon_assets_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: addons addons_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.addons
    ADD CONSTRAINT addons_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: addons addons_primary_image_asset_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.addons
    ADD CONSTRAINT addons_primary_image_asset_fk FOREIGN KEY (primary_image_asset_id, business_id) REFERENCES public.addon_assets(id, business_id) ON DELETE SET NULL;


--
-- Name: audit_logs audit_logs_actor_api_key_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_actor_api_key_id_fkey FOREIGN KEY (actor_api_key_id) REFERENCES public.business_api_keys(id) ON DELETE SET NULL;


--
-- Name: audit_logs audit_logs_actor_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_actor_user_id_fkey FOREIGN KEY (actor_user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: audit_logs audit_logs_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE SET NULL;


--
-- Name: balance_ledger_entries balance_ledger_entries_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.balance_ledger_entries
    ADD CONSTRAINT balance_ledger_entries_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: balance_ledger_entries balance_ledger_entries_ledger_transaction_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.balance_ledger_entries
    ADD CONSTRAINT balance_ledger_entries_ledger_transaction_id_fkey FOREIGN KEY (ledger_transaction_id) REFERENCES public.ledger_transactions(id) ON DELETE RESTRICT;


--
-- Name: balance_ledger_entries balance_ledger_entries_payout_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.balance_ledger_entries
    ADD CONSTRAINT balance_ledger_entries_payout_business_fk FOREIGN KEY (payout_id, business_id) REFERENCES public.payouts(id, business_id) ON DELETE SET NULL;


--
-- Name: bank_verification_submissions bank_verification_submissions_reviewed_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bank_verification_submissions
    ADD CONSTRAINT bank_verification_submissions_reviewed_by_user_id_fkey FOREIGN KEY (reviewed_by_user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: bank_verification_submissions bank_verification_submissions_submitted_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bank_verification_submissions
    ADD CONSTRAINT bank_verification_submissions_submitted_by_user_id_fkey FOREIGN KEY (submitted_by_user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: bank_verification_submissions bank_verification_submissions_verification_case_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bank_verification_submissions
    ADD CONSTRAINT bank_verification_submissions_verification_case_id_fkey FOREIGN KEY (verification_case_id) REFERENCES public.verification_cases(id) ON DELETE CASCADE;


--
-- Name: brand_assets brand_assets_brand_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.brand_assets
    ADD CONSTRAINT brand_assets_brand_business_fk FOREIGN KEY (brand_id, business_id) REFERENCES public.business_brands(id, business_id) ON DELETE CASCADE;


--
-- Name: brand_assets brand_assets_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.brand_assets
    ADD CONSTRAINT brand_assets_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: business_api_keys business_api_keys_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_api_keys
    ADD CONSTRAINT business_api_keys_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: business_api_keys business_api_keys_created_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_api_keys
    ADD CONSTRAINT business_api_keys_created_by_user_id_fkey FOREIGN KEY (created_by_user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: business_archive_otp_challenges business_archive_otp_challenges_business_id_businesses_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_archive_otp_challenges
    ADD CONSTRAINT business_archive_otp_challenges_business_id_businesses_id_fk FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: business_brands business_brands_business_id_businesses_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_brands
    ADD CONSTRAINT business_brands_business_id_businesses_id_fk FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: business_brands business_brands_primary_image_asset_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_brands
    ADD CONSTRAINT business_brands_primary_image_asset_fk FOREIGN KEY (primary_image_asset_id, business_id) REFERENCES public.brand_assets(id, business_id) ON DELETE SET NULL;


--
-- Name: business_checkout_settings business_checkout_settings_business_id_businesses_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_checkout_settings
    ADD CONSTRAINT business_checkout_settings_business_id_businesses_id_fk FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: business_communication_settings business_communication_settings_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_communication_settings
    ADD CONSTRAINT business_communication_settings_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: business_members business_members_business_id_businesses_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_members
    ADD CONSTRAINT business_members_business_id_businesses_id_fk FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: business_members business_members_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_members
    ADD CONSTRAINT business_members_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: business_payment_methods business_payment_methods_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_payment_methods
    ADD CONSTRAINT business_payment_methods_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: business_payout_accounts business_payout_accounts_bank_verification_submission_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_payout_accounts
    ADD CONSTRAINT business_payout_accounts_bank_verification_submission_id_fkey FOREIGN KEY (bank_verification_submission_id) REFERENCES public.bank_verification_submissions(id) ON DELETE RESTRICT;


--
-- Name: business_payout_accounts business_payout_accounts_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_payout_accounts
    ADD CONSTRAINT business_payout_accounts_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: business_ppp_prices business_ppp_prices_business_id_businesses_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_ppp_prices
    ADD CONSTRAINT business_ppp_prices_business_id_businesses_id_fk FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: business_provider_accounts business_provider_accounts_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_provider_accounts
    ADD CONSTRAINT business_provider_accounts_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: business_recovery_settings business_recovery_settings_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_recovery_settings
    ADD CONSTRAINT business_recovery_settings_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: business_verification_directors business_verification_directors_submission_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_verification_directors
    ADD CONSTRAINT business_verification_directors_submission_id_fkey FOREIGN KEY (submission_id) REFERENCES public.business_verification_submissions(id) ON DELETE CASCADE;


--
-- Name: business_verification_documents business_verification_documents_director_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_verification_documents
    ADD CONSTRAINT business_verification_documents_director_id_fkey FOREIGN KEY (director_id) REFERENCES public.business_verification_directors(id) ON DELETE CASCADE;


--
-- Name: business_verification_documents business_verification_documents_submission_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_verification_documents
    ADD CONSTRAINT business_verification_documents_submission_id_fkey FOREIGN KEY (submission_id) REFERENCES public.business_verification_submissions(id) ON DELETE CASCADE;


--
-- Name: business_verification_submissions business_verification_submiss_declaration_confirmed_by_use_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_verification_submissions
    ADD CONSTRAINT business_verification_submiss_declaration_confirmed_by_use_fkey FOREIGN KEY (declaration_confirmed_by_user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: business_verification_submissions business_verification_submissions_reviewed_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_verification_submissions
    ADD CONSTRAINT business_verification_submissions_reviewed_by_user_id_fkey FOREIGN KEY (reviewed_by_user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: business_verification_submissions business_verification_submissions_submitted_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_verification_submissions
    ADD CONSTRAINT business_verification_submissions_submitted_by_user_id_fkey FOREIGN KEY (submitted_by_user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: business_verification_submissions business_verification_submissions_verification_case_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.business_verification_submissions
    ADD CONSTRAINT business_verification_submissions_verification_case_id_fkey FOREIGN KEY (verification_case_id) REFERENCES public.verification_cases(id) ON DELETE CASCADE;


--
-- Name: checkout_abandonment_events checkout_abandonment_events_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_abandonment_events
    ADD CONSTRAINT checkout_abandonment_events_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: checkout_abandonment_events checkout_abandonment_events_checkout_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_abandonment_events
    ADD CONSTRAINT checkout_abandonment_events_checkout_business_fk FOREIGN KEY (checkout_session_id, business_id) REFERENCES public.checkout_sessions(id, business_id) ON DELETE CASCADE;


--
-- Name: checkout_custom_field_responses checkout_custom_field_responses_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_custom_field_responses
    ADD CONSTRAINT checkout_custom_field_responses_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: checkout_custom_field_responses checkout_custom_field_session_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_custom_field_responses
    ADD CONSTRAINT checkout_custom_field_session_business_fk FOREIGN KEY (checkout_session_id, business_id) REFERENCES public.checkout_sessions(id, business_id) ON DELETE CASCADE;


--
-- Name: checkout_discount_applications checkout_discount_applications_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_discount_applications
    ADD CONSTRAINT checkout_discount_applications_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: checkout_discount_applications checkout_discount_discount_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_discount_applications
    ADD CONSTRAINT checkout_discount_discount_business_fk FOREIGN KEY (discount_id, business_id) REFERENCES public.discounts(id, business_id) ON DELETE RESTRICT;


--
-- Name: checkout_discount_applications checkout_discount_session_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_discount_applications
    ADD CONSTRAINT checkout_discount_session_business_fk FOREIGN KEY (checkout_session_id, business_id) REFERENCES public.checkout_sessions(id, business_id) ON DELETE CASCADE;


--
-- Name: checkout_item_addons checkout_item_addons_addon_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_item_addons
    ADD CONSTRAINT checkout_item_addons_addon_business_fk FOREIGN KEY (addon_id, business_id) REFERENCES public.addons(id, business_id) ON DELETE RESTRICT;


--
-- Name: checkout_item_addons checkout_item_addons_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_item_addons
    ADD CONSTRAINT checkout_item_addons_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: checkout_item_addons checkout_item_addons_item_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_item_addons
    ADD CONSTRAINT checkout_item_addons_item_business_fk FOREIGN KEY (checkout_item_id, business_id) REFERENCES public.checkout_items(id, business_id) ON DELETE CASCADE;


--
-- Name: checkout_item_credit_entitlements checkout_item_credit_entitlement_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_item_credit_entitlements
    ADD CONSTRAINT checkout_item_credit_entitlement_business_fk FOREIGN KEY (credit_entitlement_id, business_id) REFERENCES public.credit_entitlements(id, business_id) ON DELETE RESTRICT;


--
-- Name: checkout_item_credit_entitlements checkout_item_credit_entitlements_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_item_credit_entitlements
    ADD CONSTRAINT checkout_item_credit_entitlements_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: checkout_item_credit_entitlements checkout_item_credit_item_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_item_credit_entitlements
    ADD CONSTRAINT checkout_item_credit_item_business_fk FOREIGN KEY (checkout_item_id, business_id) REFERENCES public.checkout_items(id, business_id) ON DELETE CASCADE;


--
-- Name: checkout_items checkout_items_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_items
    ADD CONSTRAINT checkout_items_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: checkout_items checkout_items_price_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_items
    ADD CONSTRAINT checkout_items_price_business_fk FOREIGN KEY (price_id, business_id) REFERENCES public.product_prices(id, business_id) ON DELETE RESTRICT;


--
-- Name: checkout_items checkout_items_product_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_items
    ADD CONSTRAINT checkout_items_product_business_fk FOREIGN KEY (product_id, business_id) REFERENCES public.products(id, business_id) ON DELETE RESTRICT;


--
-- Name: checkout_items checkout_items_session_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_items
    ADD CONSTRAINT checkout_items_session_business_fk FOREIGN KEY (checkout_session_id, business_id) REFERENCES public.checkout_sessions(id, business_id) ON DELETE CASCADE;


--
-- Name: checkout_sessions checkout_sessions_brand_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_sessions
    ADD CONSTRAINT checkout_sessions_brand_business_fk FOREIGN KEY (brand_id, business_id) REFERENCES public.business_brands(id, business_id) ON DELETE RESTRICT;


--
-- Name: checkout_sessions checkout_sessions_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_sessions
    ADD CONSTRAINT checkout_sessions_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: checkout_sessions checkout_sessions_collection_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_sessions
    ADD CONSTRAINT checkout_sessions_collection_business_fk FOREIGN KEY (product_collection_id, business_id) REFERENCES public.product_collections(id, business_id) ON DELETE RESTRICT;


--
-- Name: checkout_sessions checkout_sessions_customer_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_sessions
    ADD CONSTRAINT checkout_sessions_customer_business_fk FOREIGN KEY (customer_id, business_id) REFERENCES public.customers(id, business_id) ON DELETE RESTRICT;


--
-- Name: checkout_sessions checkout_sessions_payment_method_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.checkout_sessions
    ADD CONSTRAINT checkout_sessions_payment_method_business_fk FOREIGN KEY (payment_method_id, business_id) REFERENCES public.customer_payment_methods(id, business_id) ON DELETE RESTRICT;


--
-- Name: credit_balances credit_balances_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.credit_balances
    ADD CONSTRAINT credit_balances_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: credit_balances credit_balances_customer_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.credit_balances
    ADD CONSTRAINT credit_balances_customer_business_fk FOREIGN KEY (customer_id, business_id) REFERENCES public.customers(id, business_id) ON DELETE RESTRICT;


--
-- Name: credit_balances credit_balances_entitlement_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.credit_balances
    ADD CONSTRAINT credit_balances_entitlement_business_fk FOREIGN KEY (credit_entitlement_id, business_id) REFERENCES public.credit_entitlements(id, business_id) ON DELETE RESTRICT;


--
-- Name: credit_entitlements credit_entitlements_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.credit_entitlements
    ADD CONSTRAINT credit_entitlements_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: credit_grants credit_grants_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.credit_grants
    ADD CONSTRAINT credit_grants_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: credit_grants credit_grants_customer_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.credit_grants
    ADD CONSTRAINT credit_grants_customer_business_fk FOREIGN KEY (customer_id, business_id) REFERENCES public.customers(id, business_id) ON DELETE RESTRICT;


--
-- Name: credit_grants credit_grants_entitlement_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.credit_grants
    ADD CONSTRAINT credit_grants_entitlement_business_fk FOREIGN KEY (credit_entitlement_id, business_id) REFERENCES public.credit_entitlements(id, business_id) ON DELETE RESTRICT;


--
-- Name: credit_grants credit_grants_parent_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.credit_grants
    ADD CONSTRAINT credit_grants_parent_fk FOREIGN KEY (parent_grant_id) REFERENCES public.credit_grants(id) ON DELETE SET NULL;


--
-- Name: credit_grants credit_grants_payment_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.credit_grants
    ADD CONSTRAINT credit_grants_payment_business_fk FOREIGN KEY (payment_id, business_id) REFERENCES public.payments(id, business_id) ON DELETE RESTRICT;


--
-- Name: credit_grants credit_grants_product_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.credit_grants
    ADD CONSTRAINT credit_grants_product_business_fk FOREIGN KEY (product_id, business_id) REFERENCES public.products(id, business_id) ON DELETE RESTRICT;


--
-- Name: credit_grants credit_grants_subscription_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.credit_grants
    ADD CONSTRAINT credit_grants_subscription_business_fk FOREIGN KEY (subscription_id, business_id) REFERENCES public.subscriptions(id, business_id) ON DELETE RESTRICT;


--
-- Name: credit_ledger_entries credit_ledger_balance_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.credit_ledger_entries
    ADD CONSTRAINT credit_ledger_balance_business_fk FOREIGN KEY (credit_balance_id, business_id) REFERENCES public.credit_balances(id, business_id) ON DELETE RESTRICT;


--
-- Name: credit_ledger_entries credit_ledger_brand_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.credit_ledger_entries
    ADD CONSTRAINT credit_ledger_brand_business_fk FOREIGN KEY (brand_id, business_id) REFERENCES public.business_brands(id, business_id) ON DELETE RESTRICT;


--
-- Name: credit_ledger_entries credit_ledger_customer_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.credit_ledger_entries
    ADD CONSTRAINT credit_ledger_customer_business_fk FOREIGN KEY (customer_id, business_id) REFERENCES public.customers(id, business_id) ON DELETE RESTRICT;


--
-- Name: credit_ledger_entries credit_ledger_entitlement_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.credit_ledger_entries
    ADD CONSTRAINT credit_ledger_entitlement_business_fk FOREIGN KEY (credit_entitlement_id, business_id) REFERENCES public.credit_entitlements(id, business_id) ON DELETE RESTRICT;


--
-- Name: credit_ledger_entries credit_ledger_entries_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.credit_ledger_entries
    ADD CONSTRAINT credit_ledger_entries_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: credit_ledger_entries credit_ledger_grant_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.credit_ledger_entries
    ADD CONSTRAINT credit_ledger_grant_business_fk FOREIGN KEY (grant_id, business_id) REFERENCES public.credit_grants(id, business_id) ON DELETE RESTRICT;


--
-- Name: credit_ledger_entries credit_ledger_usage_event_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.credit_ledger_entries
    ADD CONSTRAINT credit_ledger_usage_event_business_fk FOREIGN KEY (usage_event_id, business_id) REFERENCES public.usage_events(id, business_id) ON DELETE RESTRICT;


--
-- Name: customer_blocklist_entries customer_blocklist_customer_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_blocklist_entries
    ADD CONSTRAINT customer_blocklist_customer_business_fk FOREIGN KEY (customer_id, business_id) REFERENCES public.customers(id, business_id) ON DELETE RESTRICT;


--
-- Name: customer_blocklist_entries customer_blocklist_entries_blocked_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_blocklist_entries
    ADD CONSTRAINT customer_blocklist_entries_blocked_by_user_id_fkey FOREIGN KEY (blocked_by_user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: customer_blocklist_entries customer_blocklist_entries_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_blocklist_entries
    ADD CONSTRAINT customer_blocklist_entries_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: customer_blocklist_notes customer_blocklist_notes_author_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_blocklist_notes
    ADD CONSTRAINT customer_blocklist_notes_author_user_id_fkey FOREIGN KEY (author_user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: customer_blocklist_notes customer_blocklist_notes_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_blocklist_notes
    ADD CONSTRAINT customer_blocklist_notes_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: customer_blocklist_notes customer_blocklist_notes_entry_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_blocklist_notes
    ADD CONSTRAINT customer_blocklist_notes_entry_business_fk FOREIGN KEY (blocklist_entry_id, business_id) REFERENCES public.customer_blocklist_entries(id, business_id) ON DELETE CASCADE;


--
-- Name: customer_payment_methods customer_payment_methods_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_payment_methods
    ADD CONSTRAINT customer_payment_methods_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: customer_payment_methods customer_payment_methods_customer_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_payment_methods
    ADD CONSTRAINT customer_payment_methods_customer_business_fk FOREIGN KEY (customer_id, business_id) REFERENCES public.customers(id, business_id) ON DELETE CASCADE;


--
-- Name: customer_portal_sessions customer_portal_sessions_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_portal_sessions
    ADD CONSTRAINT customer_portal_sessions_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: customer_portal_sessions customer_portal_sessions_customer_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_portal_sessions
    ADD CONSTRAINT customer_portal_sessions_customer_business_fk FOREIGN KEY (customer_id, business_id) REFERENCES public.customers(id, business_id) ON DELETE CASCADE;


--
-- Name: customer_wallet_ledger_entries customer_wallet_ledger_customer_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_wallet_ledger_entries
    ADD CONSTRAINT customer_wallet_ledger_customer_business_fk FOREIGN KEY (customer_id, business_id) REFERENCES public.customers(id, business_id) ON DELETE CASCADE;


--
-- Name: customer_wallet_ledger_entries customer_wallet_ledger_entries_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_wallet_ledger_entries
    ADD CONSTRAINT customer_wallet_ledger_entries_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: customer_wallet_ledger_entries customer_wallet_ledger_wallet_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_wallet_ledger_entries
    ADD CONSTRAINT customer_wallet_ledger_wallet_business_fk FOREIGN KEY (wallet_id, business_id) REFERENCES public.customer_wallets(id, business_id) ON DELETE CASCADE;


--
-- Name: customer_wallets customer_wallets_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_wallets
    ADD CONSTRAINT customer_wallets_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: customer_wallets customer_wallets_customer_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_wallets
    ADD CONSTRAINT customer_wallets_customer_business_fk FOREIGN KEY (customer_id, business_id) REFERENCES public.customers(id, business_id) ON DELETE CASCADE;


--
-- Name: customers customers_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customers
    ADD CONSTRAINT customers_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: discount_currency_options discount_currency_options_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discount_currency_options
    ADD CONSTRAINT discount_currency_options_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: discount_currency_options discount_currency_options_discount_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discount_currency_options
    ADD CONSTRAINT discount_currency_options_discount_business_fk FOREIGN KEY (discount_id, business_id) REFERENCES public.discounts(id, business_id) ON DELETE CASCADE;


--
-- Name: discount_customers discount_customers_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discount_customers
    ADD CONSTRAINT discount_customers_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: discount_customers discount_customers_customer_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discount_customers
    ADD CONSTRAINT discount_customers_customer_business_fk FOREIGN KEY (customer_id, business_id) REFERENCES public.customers(id, business_id) ON DELETE CASCADE;


--
-- Name: discount_customers discount_customers_discount_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discount_customers
    ADD CONSTRAINT discount_customers_discount_business_fk FOREIGN KEY (discount_id, business_id) REFERENCES public.discounts(id, business_id) ON DELETE CASCADE;


--
-- Name: discount_products discount_products_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discount_products
    ADD CONSTRAINT discount_products_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: discount_products discount_products_discount_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discount_products
    ADD CONSTRAINT discount_products_discount_business_fk FOREIGN KEY (discount_id, business_id) REFERENCES public.discounts(id, business_id) ON DELETE CASCADE;


--
-- Name: discount_products discount_products_product_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discount_products
    ADD CONSTRAINT discount_products_product_business_fk FOREIGN KEY (product_id, business_id) REFERENCES public.products(id, business_id) ON DELETE CASCADE;


--
-- Name: discount_redemptions discount_redemptions_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discount_redemptions
    ADD CONSTRAINT discount_redemptions_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: discount_redemptions discount_redemptions_checkout_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discount_redemptions
    ADD CONSTRAINT discount_redemptions_checkout_business_fk FOREIGN KEY (checkout_session_id, business_id) REFERENCES public.checkout_sessions(id, business_id) ON DELETE RESTRICT;


--
-- Name: discount_redemptions discount_redemptions_customer_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discount_redemptions
    ADD CONSTRAINT discount_redemptions_customer_business_fk FOREIGN KEY (customer_id, business_id) REFERENCES public.customers(id, business_id) ON DELETE RESTRICT;


--
-- Name: discount_redemptions discount_redemptions_discount_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discount_redemptions
    ADD CONSTRAINT discount_redemptions_discount_business_fk FOREIGN KEY (discount_id, business_id) REFERENCES public.discounts(id, business_id) ON DELETE RESTRICT;


--
-- Name: discount_redemptions discount_redemptions_payment_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discount_redemptions
    ADD CONSTRAINT discount_redemptions_payment_business_fk FOREIGN KEY (payment_id, business_id) REFERENCES public.payments(id, business_id) ON DELETE RESTRICT;


--
-- Name: discounts discounts_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discounts
    ADD CONSTRAINT discounts_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: disputes disputes_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.disputes
    ADD CONSTRAINT disputes_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: disputes disputes_payment_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.disputes
    ADD CONSTRAINT disputes_payment_business_fk FOREIGN KEY (payment_id, business_id) REFERENCES public.payments(id, business_id) ON DELETE RESTRICT;


--
-- Name: entitlement_files entitlement_files_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.entitlement_files
    ADD CONSTRAINT entitlement_files_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: entitlement_files entitlement_files_entitlement_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.entitlement_files
    ADD CONSTRAINT entitlement_files_entitlement_business_fk FOREIGN KEY (entitlement_id, business_id) REFERENCES public.entitlements(id, business_id) ON DELETE CASCADE;


--
-- Name: entitlement_grants entitlement_grants_brand_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.entitlement_grants
    ADD CONSTRAINT entitlement_grants_brand_business_fk FOREIGN KEY (brand_id, business_id) REFERENCES public.business_brands(id, business_id) ON DELETE RESTRICT;


--
-- Name: entitlement_grants entitlement_grants_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.entitlement_grants
    ADD CONSTRAINT entitlement_grants_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: entitlement_grants entitlement_grants_customer_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.entitlement_grants
    ADD CONSTRAINT entitlement_grants_customer_business_fk FOREIGN KEY (customer_id, business_id) REFERENCES public.customers(id, business_id) ON DELETE RESTRICT;


--
-- Name: entitlement_grants entitlement_grants_entitlement_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.entitlement_grants
    ADD CONSTRAINT entitlement_grants_entitlement_business_fk FOREIGN KEY (entitlement_id, business_id) REFERENCES public.entitlements(id, business_id) ON DELETE RESTRICT;


--
-- Name: entitlement_grants entitlement_grants_payment_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.entitlement_grants
    ADD CONSTRAINT entitlement_grants_payment_business_fk FOREIGN KEY (payment_id, business_id) REFERENCES public.payments(id, business_id) ON DELETE RESTRICT;


--
-- Name: entitlement_grants entitlement_grants_product_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.entitlement_grants
    ADD CONSTRAINT entitlement_grants_product_business_fk FOREIGN KEY (product_id, business_id) REFERENCES public.products(id, business_id) ON DELETE RESTRICT;


--
-- Name: entitlement_grants entitlement_grants_subscription_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.entitlement_grants
    ADD CONSTRAINT entitlement_grants_subscription_business_fk FOREIGN KEY (subscription_id, business_id) REFERENCES public.subscriptions(id, business_id) ON DELETE RESTRICT;


--
-- Name: entitlements entitlements_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.entitlements
    ADD CONSTRAINT entitlements_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: fund_holds fund_holds_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fund_holds
    ADD CONSTRAINT fund_holds_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: fund_holds fund_holds_dispute_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fund_holds
    ADD CONSTRAINT fund_holds_dispute_business_fk FOREIGN KEY (dispute_id, business_id) REFERENCES public.disputes(id, business_id) ON DELETE RESTRICT;


--
-- Name: fund_holds fund_holds_hold_ledger_transaction_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fund_holds
    ADD CONSTRAINT fund_holds_hold_ledger_transaction_id_fkey FOREIGN KEY (hold_ledger_transaction_id) REFERENCES public.ledger_transactions(id) ON DELETE RESTRICT;


--
-- Name: fund_holds fund_holds_payment_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fund_holds
    ADD CONSTRAINT fund_holds_payment_business_fk FOREIGN KEY (payment_id, business_id) REFERENCES public.payments(id, business_id) ON DELETE RESTRICT;


--
-- Name: fund_holds fund_holds_release_ledger_transaction_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fund_holds
    ADD CONSTRAINT fund_holds_release_ledger_transaction_id_fkey FOREIGN KEY (release_ledger_transaction_id) REFERENCES public.ledger_transactions(id) ON DELETE RESTRICT;


--
-- Name: idempotency_records idempotency_records_api_key_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.idempotency_records
    ADD CONSTRAINT idempotency_records_api_key_id_fkey FOREIGN KEY (api_key_id) REFERENCES public.business_api_keys(id) ON DELETE SET NULL;


--
-- Name: idempotency_records idempotency_records_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.idempotency_records
    ADD CONSTRAINT idempotency_records_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: identity_verification_submissions identity_verification_submissions_reviewed_by_user_id_users_id_; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.identity_verification_submissions
    ADD CONSTRAINT identity_verification_submissions_reviewed_by_user_id_users_id_ FOREIGN KEY (reviewed_by_user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: identity_verification_submissions identity_verification_submissions_submitted_by_user_id_users_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.identity_verification_submissions
    ADD CONSTRAINT identity_verification_submissions_submitted_by_user_id_users_id FOREIGN KEY (submitted_by_user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: identity_verification_submissions identity_verification_submissions_verification_case_id_verifica; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.identity_verification_submissions
    ADD CONSTRAINT identity_verification_submissions_verification_case_id_verifica FOREIGN KEY (verification_case_id) REFERENCES public.verification_cases(id) ON DELETE CASCADE;


--
-- Name: invoices invoices_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: invoices invoices_customer_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_customer_business_fk FOREIGN KEY (customer_id, business_id) REFERENCES public.customers(id, business_id) ON DELETE RESTRICT;


--
-- Name: invoices invoices_payment_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_payment_business_fk FOREIGN KEY (payment_id, business_id) REFERENCES public.payments(id, business_id) ON DELETE RESTRICT;


--
-- Name: ledger_accounts ledger_accounts_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ledger_accounts
    ADD CONSTRAINT ledger_accounts_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: ledger_entries ledger_entries_account_currency_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ledger_entries
    ADD CONSTRAINT ledger_entries_account_currency_fk FOREIGN KEY (account_id, currency) REFERENCES public.ledger_accounts(id, currency) ON DELETE RESTRICT;


--
-- Name: ledger_entries ledger_entries_transaction_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ledger_entries
    ADD CONSTRAINT ledger_entries_transaction_id_fkey FOREIGN KEY (transaction_id) REFERENCES public.ledger_transactions(id) ON DELETE CASCADE;


--
-- Name: ledger_transactions ledger_transactions_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ledger_transactions
    ADD CONSTRAINT ledger_transactions_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: ledger_transactions ledger_transactions_reverses_transaction_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ledger_transactions
    ADD CONSTRAINT ledger_transactions_reverses_transaction_id_fkey FOREIGN KEY (reverses_transaction_id) REFERENCES public.ledger_transactions(id) ON DELETE RESTRICT;


--
-- Name: license_key_events license_key_events_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.license_key_events
    ADD CONSTRAINT license_key_events_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: license_key_events license_key_events_instance_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.license_key_events
    ADD CONSTRAINT license_key_events_instance_business_fk FOREIGN KEY (license_key_instance_id, business_id) REFERENCES public.license_key_instances(id, business_id) ON DELETE RESTRICT;


--
-- Name: license_key_events license_key_events_license_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.license_key_events
    ADD CONSTRAINT license_key_events_license_business_fk FOREIGN KEY (license_key_id, business_id) REFERENCES public.license_keys(id, business_id) ON DELETE CASCADE;


--
-- Name: license_key_instances license_key_instances_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.license_key_instances
    ADD CONSTRAINT license_key_instances_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: license_key_instances license_key_instances_license_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.license_key_instances
    ADD CONSTRAINT license_key_instances_license_business_fk FOREIGN KEY (license_key_id, business_id) REFERENCES public.license_keys(id, business_id) ON DELETE CASCADE;


--
-- Name: license_keys license_keys_brand_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.license_keys
    ADD CONSTRAINT license_keys_brand_business_fk FOREIGN KEY (brand_id, business_id) REFERENCES public.business_brands(id, business_id) ON DELETE RESTRICT;


--
-- Name: license_keys license_keys_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.license_keys
    ADD CONSTRAINT license_keys_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: license_keys license_keys_customer_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.license_keys
    ADD CONSTRAINT license_keys_customer_business_fk FOREIGN KEY (customer_id, business_id) REFERENCES public.customers(id, business_id) ON DELETE RESTRICT;


--
-- Name: license_keys license_keys_entitlement_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.license_keys
    ADD CONSTRAINT license_keys_entitlement_business_fk FOREIGN KEY (entitlement_id, business_id) REFERENCES public.entitlements(id, business_id) ON DELETE RESTRICT;


--
-- Name: license_keys license_keys_grant_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.license_keys
    ADD CONSTRAINT license_keys_grant_business_fk FOREIGN KEY (entitlement_grant_id, business_id) REFERENCES public.entitlement_grants(id, business_id) ON DELETE RESTRICT;


--
-- Name: license_keys license_keys_payment_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.license_keys
    ADD CONSTRAINT license_keys_payment_business_fk FOREIGN KEY (payment_id, business_id) REFERENCES public.payments(id, business_id) ON DELETE RESTRICT;


--
-- Name: license_keys license_keys_product_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.license_keys
    ADD CONSTRAINT license_keys_product_business_fk FOREIGN KEY (product_id, business_id) REFERENCES public.products(id, business_id) ON DELETE RESTRICT;


--
-- Name: license_keys license_keys_subscription_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.license_keys
    ADD CONSTRAINT license_keys_subscription_business_fk FOREIGN KEY (subscription_id, business_id) REFERENCES public.subscriptions(id, business_id) ON DELETE RESTRICT;


--
-- Name: localized_prices localized_prices_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.localized_prices
    ADD CONSTRAINT localized_prices_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: localized_prices localized_prices_price_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.localized_prices
    ADD CONSTRAINT localized_prices_price_business_fk FOREIGN KEY (price_id, business_id) REFERENCES public.product_prices(id, business_id) ON DELETE CASCADE;


--
-- Name: localized_prices localized_prices_product_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.localized_prices
    ADD CONSTRAINT localized_prices_product_business_fk FOREIGN KEY (product_id, business_id) REFERENCES public.products(id, business_id) ON DELETE CASCADE;


--
-- Name: meter_usage_records meter_usage_records_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.meter_usage_records
    ADD CONSTRAINT meter_usage_records_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: meter_usage_records meter_usage_records_event_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.meter_usage_records
    ADD CONSTRAINT meter_usage_records_event_business_fk FOREIGN KEY (usage_event_id, business_id) REFERENCES public.usage_events(id, business_id) ON DELETE CASCADE;


--
-- Name: meter_usage_records meter_usage_records_meter_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.meter_usage_records
    ADD CONSTRAINT meter_usage_records_meter_business_fk FOREIGN KEY (meter_id, business_id) REFERENCES public.meters(id, business_id) ON DELETE RESTRICT;


--
-- Name: meters meters_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.meters
    ADD CONSTRAINT meters_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: outbox_events outbox_events_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.outbox_events
    ADD CONSTRAINT outbox_events_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: payment_attempts payment_attempts_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_attempts
    ADD CONSTRAINT payment_attempts_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: payment_attempts payment_attempts_payment_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_attempts
    ADD CONSTRAINT payment_attempts_payment_business_fk FOREIGN KEY (payment_id, business_id) REFERENCES public.payments(id, business_id) ON DELETE CASCADE;


--
-- Name: payment_custom_field_responses payment_custom_field_responses_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_custom_field_responses
    ADD CONSTRAINT payment_custom_field_responses_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: payment_custom_field_responses payment_custom_field_responses_payment_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_custom_field_responses
    ADD CONSTRAINT payment_custom_field_responses_payment_business_fk FOREIGN KEY (payment_id, business_id) REFERENCES public.payments(id, business_id) ON DELETE CASCADE;


--
-- Name: payment_fee_components payment_fee_components_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_fee_components
    ADD CONSTRAINT payment_fee_components_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: payment_fee_components payment_fee_components_payment_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_fee_components
    ADD CONSTRAINT payment_fee_components_payment_business_fk FOREIGN KEY (payment_id, business_id) REFERENCES public.payments(id, business_id) ON DELETE CASCADE;


--
-- Name: payment_line_items payment_line_items_addon_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_line_items
    ADD CONSTRAINT payment_line_items_addon_business_fk FOREIGN KEY (addon_id, business_id) REFERENCES public.addons(id, business_id) ON DELETE RESTRICT;


--
-- Name: payment_line_items payment_line_items_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_line_items
    ADD CONSTRAINT payment_line_items_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: payment_line_items payment_line_items_checkout_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_line_items
    ADD CONSTRAINT payment_line_items_checkout_business_fk FOREIGN KEY (checkout_item_id, business_id) REFERENCES public.checkout_items(id, business_id) ON DELETE RESTRICT;


--
-- Name: payment_line_items payment_line_items_payment_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_line_items
    ADD CONSTRAINT payment_line_items_payment_business_fk FOREIGN KEY (payment_id, business_id) REFERENCES public.payments(id, business_id) ON DELETE CASCADE;


--
-- Name: payment_line_items payment_line_items_product_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_line_items
    ADD CONSTRAINT payment_line_items_product_business_fk FOREIGN KEY (product_id, business_id) REFERENCES public.products(id, business_id) ON DELETE RESTRICT;


--
-- Name: payments payments_brand_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_brand_business_fk FOREIGN KEY (brand_id, business_id) REFERENCES public.business_brands(id, business_id) ON DELETE RESTRICT;


--
-- Name: payments payments_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: payments payments_checkout_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_checkout_business_fk FOREIGN KEY (checkout_session_id, business_id) REFERENCES public.checkout_sessions(id, business_id) ON DELETE RESTRICT;


--
-- Name: payments payments_customer_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_customer_business_fk FOREIGN KEY (customer_id, business_id) REFERENCES public.customers(id, business_id) ON DELETE RESTRICT;


--
-- Name: payments payments_invoice_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_invoice_business_fk FOREIGN KEY (invoice_id, business_id) REFERENCES public.invoices(id, business_id) ON DELETE SET NULL;


--
-- Name: payments payments_subscription_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_subscription_business_fk FOREIGN KEY (subscription_id, business_id) REFERENCES public.subscriptions(id, business_id) ON DELETE RESTRICT;


--
-- Name: payout_documents payout_documents_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payout_documents
    ADD CONSTRAINT payout_documents_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: payout_documents payout_documents_payout_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payout_documents
    ADD CONSTRAINT payout_documents_payout_business_fk FOREIGN KEY (payout_id, business_id) REFERENCES public.payouts(id, business_id) ON DELETE CASCADE;


--
-- Name: payout_items payout_items_balance_ledger_entry_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payout_items
    ADD CONSTRAINT payout_items_balance_ledger_entry_fk FOREIGN KEY (balance_ledger_entry_id) REFERENCES public.balance_ledger_entries(id) ON DELETE RESTRICT;


--
-- Name: payout_items payout_items_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payout_items
    ADD CONSTRAINT payout_items_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: payout_items payout_items_payout_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payout_items
    ADD CONSTRAINT payout_items_payout_business_fk FOREIGN KEY (payout_id, business_id) REFERENCES public.payouts(id, business_id) ON DELETE CASCADE;


--
-- Name: payouts payouts_account_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payouts
    ADD CONSTRAINT payouts_account_business_fk FOREIGN KEY (payout_account_id, business_id) REFERENCES public.business_payout_accounts(id, business_id) ON DELETE RESTRICT;


--
-- Name: payouts payouts_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payouts
    ADD CONSTRAINT payouts_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: payouts payouts_ledger_transaction_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payouts
    ADD CONSTRAINT payouts_ledger_transaction_id_fkey FOREIGN KEY (ledger_transaction_id) REFERENCES public.ledger_transactions(id) ON DELETE SET NULL;


--
-- Name: price_tiers price_tiers_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.price_tiers
    ADD CONSTRAINT price_tiers_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: price_tiers price_tiers_price_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.price_tiers
    ADD CONSTRAINT price_tiers_price_business_fk FOREIGN KEY (price_id, business_id) REFERENCES public.product_prices(id, business_id) ON DELETE CASCADE;


--
-- Name: product_addons product_addons_addon_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_addons
    ADD CONSTRAINT product_addons_addon_business_fk FOREIGN KEY (addon_id, business_id) REFERENCES public.addons(id, business_id) ON DELETE CASCADE;


--
-- Name: product_addons product_addons_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_addons
    ADD CONSTRAINT product_addons_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: product_addons product_addons_product_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_addons
    ADD CONSTRAINT product_addons_product_business_fk FOREIGN KEY (product_id, business_id) REFERENCES public.products(id, business_id) ON DELETE CASCADE;


--
-- Name: product_assets product_assets_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_assets
    ADD CONSTRAINT product_assets_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: product_assets product_assets_product_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_assets
    ADD CONSTRAINT product_assets_product_business_fk FOREIGN KEY (product_id, business_id) REFERENCES public.products(id, business_id) ON DELETE CASCADE;


--
-- Name: product_collection_assets product_collection_assets_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_collection_assets
    ADD CONSTRAINT product_collection_assets_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: product_collection_assets product_collection_assets_collection_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_collection_assets
    ADD CONSTRAINT product_collection_assets_collection_business_fk FOREIGN KEY (collection_id, business_id) REFERENCES public.product_collections(id, business_id) ON DELETE CASCADE;


--
-- Name: product_collection_groups product_collection_groups_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_collection_groups
    ADD CONSTRAINT product_collection_groups_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: product_collection_groups product_collection_groups_collection_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_collection_groups
    ADD CONSTRAINT product_collection_groups_collection_business_fk FOREIGN KEY (collection_id, business_id) REFERENCES public.product_collections(id, business_id) ON DELETE CASCADE;


--
-- Name: product_collection_items product_collection_items_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_collection_items
    ADD CONSTRAINT product_collection_items_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: product_collection_items product_collection_items_group_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_collection_items
    ADD CONSTRAINT product_collection_items_group_business_fk FOREIGN KEY (group_id, business_id) REFERENCES public.product_collection_groups(id, business_id) ON DELETE CASCADE;


--
-- Name: product_collection_items product_collection_items_product_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_collection_items
    ADD CONSTRAINT product_collection_items_product_business_fk FOREIGN KEY (product_id, business_id) REFERENCES public.products(id, business_id) ON DELETE CASCADE;


--
-- Name: product_collections product_collections_brand_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_collections
    ADD CONSTRAINT product_collections_brand_business_fk FOREIGN KEY (brand_id, business_id) REFERENCES public.business_brands(id, business_id) ON DELETE RESTRICT;


--
-- Name: product_collections product_collections_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_collections
    ADD CONSTRAINT product_collections_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: product_collections product_collections_primary_image_asset_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_collections
    ADD CONSTRAINT product_collections_primary_image_asset_fk FOREIGN KEY (primary_image_asset_id, business_id) REFERENCES public.product_collection_assets(id, business_id) ON DELETE SET NULL;


--
-- Name: product_credit_entitlements product_credit_entitlement_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_credit_entitlements
    ADD CONSTRAINT product_credit_entitlement_business_fk FOREIGN KEY (credit_entitlement_id, business_id) REFERENCES public.credit_entitlements(id, business_id) ON DELETE CASCADE;


--
-- Name: product_credit_entitlements product_credit_entitlements_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_credit_entitlements
    ADD CONSTRAINT product_credit_entitlements_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: product_credit_entitlements product_credit_product_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_credit_entitlements
    ADD CONSTRAINT product_credit_product_business_fk FOREIGN KEY (product_id, business_id) REFERENCES public.products(id, business_id) ON DELETE CASCADE;


--
-- Name: product_entitlements product_entitlements_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_entitlements
    ADD CONSTRAINT product_entitlements_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: product_entitlements product_entitlements_entitlement_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_entitlements
    ADD CONSTRAINT product_entitlements_entitlement_business_fk FOREIGN KEY (entitlement_id, business_id) REFERENCES public.entitlements(id, business_id) ON DELETE CASCADE;


--
-- Name: product_entitlements product_entitlements_product_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_entitlements
    ADD CONSTRAINT product_entitlements_product_business_fk FOREIGN KEY (product_id, business_id) REFERENCES public.products(id, business_id) ON DELETE CASCADE;


--
-- Name: product_information_options product_information_options_submission_id_product_information_s; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_information_options
    ADD CONSTRAINT product_information_options_submission_id_product_information_s FOREIGN KEY (submission_id) REFERENCES public.product_information_submissions(id) ON DELETE CASCADE;


--
-- Name: product_information_submissions product_information_submissions_acceptance_confirmed_by_user_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_information_submissions
    ADD CONSTRAINT product_information_submissions_acceptance_confirmed_by_user_id FOREIGN KEY (acceptance_confirmed_by_user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: product_information_submissions product_information_submissions_acceptance_document_id_legal_do; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_information_submissions
    ADD CONSTRAINT product_information_submissions_acceptance_document_id_legal_do FOREIGN KEY (acceptance_document_id) REFERENCES public.legal_documents(id) ON DELETE RESTRICT;


--
-- Name: product_information_submissions product_information_submissions_reviewed_by_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_information_submissions
    ADD CONSTRAINT product_information_submissions_reviewed_by_user_id_users_id_fk FOREIGN KEY (reviewed_by_user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: product_information_submissions product_information_submissions_submitted_by_user_id_users_id_f; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_information_submissions
    ADD CONSTRAINT product_information_submissions_submitted_by_user_id_users_id_f FOREIGN KEY (submitted_by_user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: product_information_submissions product_information_submissions_verification_case_id_verificati; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_information_submissions
    ADD CONSTRAINT product_information_submissions_verification_case_id_verificati FOREIGN KEY (verification_case_id) REFERENCES public.verification_cases(id) ON DELETE CASCADE;


--
-- Name: product_information_urls product_information_urls_submission_id_product_information_subm; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_information_urls
    ADD CONSTRAINT product_information_urls_submission_id_product_information_subm FOREIGN KEY (submission_id) REFERENCES public.product_information_submissions(id) ON DELETE CASCADE;


--
-- Name: product_price_meters product_price_meters_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_price_meters
    ADD CONSTRAINT product_price_meters_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: product_price_meters product_price_meters_credit_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_price_meters
    ADD CONSTRAINT product_price_meters_credit_business_fk FOREIGN KEY (credit_entitlement_id, business_id) REFERENCES public.credit_entitlements(id, business_id) ON DELETE RESTRICT;


--
-- Name: product_price_meters product_price_meters_meter_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_price_meters
    ADD CONSTRAINT product_price_meters_meter_business_fk FOREIGN KEY (meter_id, business_id) REFERENCES public.meters(id, business_id) ON DELETE RESTRICT;


--
-- Name: product_price_meters product_price_meters_price_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_price_meters
    ADD CONSTRAINT product_price_meters_price_business_fk FOREIGN KEY (price_id, business_id) REFERENCES public.product_prices(id, business_id) ON DELETE CASCADE;


--
-- Name: product_prices product_prices_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_prices
    ADD CONSTRAINT product_prices_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: product_prices product_prices_credit_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_prices
    ADD CONSTRAINT product_prices_credit_business_fk FOREIGN KEY (credit_entitlement_id, business_id) REFERENCES public.credit_entitlements(id, business_id) ON DELETE RESTRICT;


--
-- Name: product_prices product_prices_meter_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_prices
    ADD CONSTRAINT product_prices_meter_business_fk FOREIGN KEY (meter_id, business_id) REFERENCES public.meters(id, business_id) ON DELETE RESTRICT;


--
-- Name: product_prices product_prices_product_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_prices
    ADD CONSTRAINT product_prices_product_business_fk FOREIGN KEY (product_id, business_id) REFERENCES public.products(id, business_id) ON DELETE CASCADE;


--
-- Name: product_short_links product_short_links_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_short_links
    ADD CONSTRAINT product_short_links_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: product_short_links product_short_links_product_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.product_short_links
    ADD CONSTRAINT product_short_links_product_business_fk FOREIGN KEY (product_id, business_id) REFERENCES public.products(id, business_id) ON DELETE CASCADE;


--
-- Name: products products_brand_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_brand_business_fk FOREIGN KEY (brand_id, business_id) REFERENCES public.business_brands(id, business_id) ON DELETE RESTRICT;


--
-- Name: products products_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: products products_primary_collection_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_primary_collection_fk FOREIGN KEY (primary_collection_id, business_id) REFERENCES public.product_collections(id, business_id) ON DELETE SET NULL;


--
-- Name: products products_primary_image_asset_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_primary_image_asset_fk FOREIGN KEY (primary_image_asset_id, business_id) REFERENCES public.product_assets(id, business_id) ON DELETE SET NULL;


--
-- Name: provider_events provider_events_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.provider_events
    ADD CONSTRAINT provider_events_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE SET NULL;


--
-- Name: provider_settlement_items provider_settlement_items_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.provider_settlement_items
    ADD CONSTRAINT provider_settlement_items_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE SET NULL;


--
-- Name: provider_settlement_items provider_settlement_items_dispute_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.provider_settlement_items
    ADD CONSTRAINT provider_settlement_items_dispute_business_fk FOREIGN KEY (dispute_id, business_id) REFERENCES public.disputes(id, business_id) ON DELETE RESTRICT;


--
-- Name: provider_settlement_items provider_settlement_items_payment_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.provider_settlement_items
    ADD CONSTRAINT provider_settlement_items_payment_business_fk FOREIGN KEY (payment_id, business_id) REFERENCES public.payments(id, business_id) ON DELETE RESTRICT;


--
-- Name: provider_settlement_items provider_settlement_items_payout_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.provider_settlement_items
    ADD CONSTRAINT provider_settlement_items_payout_business_fk FOREIGN KEY (payout_id, business_id) REFERENCES public.payouts(id, business_id) ON DELETE RESTRICT;


--
-- Name: provider_settlement_items provider_settlement_items_provider_settlement_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.provider_settlement_items
    ADD CONSTRAINT provider_settlement_items_provider_settlement_id_fkey FOREIGN KEY (provider_settlement_id) REFERENCES public.provider_settlements(id) ON DELETE CASCADE;


--
-- Name: provider_settlement_items provider_settlement_items_refund_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.provider_settlement_items
    ADD CONSTRAINT provider_settlement_items_refund_business_fk FOREIGN KEY (refund_id, business_id) REFERENCES public.refunds(id, business_id) ON DELETE RESTRICT;


--
-- Name: reconciliation_items reconciliation_items_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reconciliation_items
    ADD CONSTRAINT reconciliation_items_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE SET NULL;


--
-- Name: reconciliation_items reconciliation_items_reconciliation_run_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reconciliation_items
    ADD CONSTRAINT reconciliation_items_reconciliation_run_id_fkey FOREIGN KEY (reconciliation_run_id) REFERENCES public.reconciliation_runs(id) ON DELETE CASCADE;


--
-- Name: refund_documents refund_documents_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refund_documents
    ADD CONSTRAINT refund_documents_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: refund_documents refund_documents_refund_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refund_documents
    ADD CONSTRAINT refund_documents_refund_business_fk FOREIGN KEY (refund_id, business_id) REFERENCES public.refunds(id, business_id) ON DELETE CASCADE;


--
-- Name: refund_items refund_items_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refund_items
    ADD CONSTRAINT refund_items_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: refund_items refund_items_payment_line_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refund_items
    ADD CONSTRAINT refund_items_payment_line_item_id_fkey FOREIGN KEY (payment_line_item_id) REFERENCES public.payment_line_items(id) ON DELETE RESTRICT;


--
-- Name: refund_items refund_items_refund_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refund_items
    ADD CONSTRAINT refund_items_refund_business_fk FOREIGN KEY (refund_id, business_id) REFERENCES public.refunds(id, business_id) ON DELETE CASCADE;


--
-- Name: refunds refunds_brand_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refunds
    ADD CONSTRAINT refunds_brand_business_fk FOREIGN KEY (brand_id, business_id) REFERENCES public.business_brands(id, business_id) ON DELETE RESTRICT;


--
-- Name: refunds refunds_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refunds
    ADD CONSTRAINT refunds_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: refunds refunds_customer_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refunds
    ADD CONSTRAINT refunds_customer_business_fk FOREIGN KEY (customer_id, business_id) REFERENCES public.customers(id, business_id) ON DELETE RESTRICT;


--
-- Name: refunds refunds_payment_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refunds
    ADD CONSTRAINT refunds_payment_business_fk FOREIGN KEY (payment_id, business_id) REFERENCES public.payments(id, business_id) ON DELETE RESTRICT;


--
-- Name: session_security_challenges session_security_challenges_device_id_trusted_devices_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.session_security_challenges
    ADD CONSTRAINT session_security_challenges_device_id_trusted_devices_id_fk FOREIGN KEY (device_id) REFERENCES public.trusted_devices(id) ON DELETE CASCADE;


--
-- Name: session_security_challenges session_security_challenges_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.session_security_challenges
    ADD CONSTRAINT session_security_challenges_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: session_security_contexts session_security_contexts_device_id_trusted_devices_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.session_security_contexts
    ADD CONSTRAINT session_security_contexts_device_id_trusted_devices_id_fk FOREIGN KEY (device_id) REFERENCES public.trusted_devices(id) ON DELETE SET NULL;


--
-- Name: session_security_contexts session_security_contexts_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.session_security_contexts
    ADD CONSTRAINT session_security_contexts_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: subscription_addons subscription_addons_addon_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_addons
    ADD CONSTRAINT subscription_addons_addon_business_fk FOREIGN KEY (addon_id, business_id) REFERENCES public.addons(id, business_id) ON DELETE RESTRICT;


--
-- Name: subscription_addons subscription_addons_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_addons
    ADD CONSTRAINT subscription_addons_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: subscription_addons subscription_addons_subscription_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_addons
    ADD CONSTRAINT subscription_addons_subscription_business_fk FOREIGN KEY (subscription_id, business_id) REFERENCES public.subscriptions(id, business_id) ON DELETE CASCADE;


--
-- Name: subscription_change_addons subscription_change_addons_addon_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_change_addons
    ADD CONSTRAINT subscription_change_addons_addon_business_fk FOREIGN KEY (addon_id, business_id) REFERENCES public.addons(id, business_id) ON DELETE RESTRICT;


--
-- Name: subscription_change_addons subscription_change_addons_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_change_addons
    ADD CONSTRAINT subscription_change_addons_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: subscription_change_addons subscription_change_addons_subscription_change_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_change_addons
    ADD CONSTRAINT subscription_change_addons_subscription_change_id_fkey FOREIGN KEY (subscription_change_id) REFERENCES public.subscription_changes(id) ON DELETE CASCADE;


--
-- Name: subscription_changes subscription_changes_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_changes
    ADD CONSTRAINT subscription_changes_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: subscription_changes subscription_changes_subscription_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_changes
    ADD CONSTRAINT subscription_changes_subscription_business_fk FOREIGN KEY (subscription_id, business_id) REFERENCES public.subscriptions(id, business_id) ON DELETE CASCADE;


--
-- Name: subscription_changes subscription_changes_target_product_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_changes
    ADD CONSTRAINT subscription_changes_target_product_business_fk FOREIGN KEY (target_product_id, business_id) REFERENCES public.products(id, business_id) ON DELETE RESTRICT;


--
-- Name: subscription_charges subscription_charges_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_charges
    ADD CONSTRAINT subscription_charges_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: subscription_charges subscription_charges_payment_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_charges
    ADD CONSTRAINT subscription_charges_payment_business_fk FOREIGN KEY (payment_id, business_id) REFERENCES public.payments(id, business_id) ON DELETE RESTRICT;


--
-- Name: subscription_charges subscription_charges_subscription_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_charges
    ADD CONSTRAINT subscription_charges_subscription_business_fk FOREIGN KEY (subscription_id, business_id) REFERENCES public.subscriptions(id, business_id) ON DELETE CASCADE;


--
-- Name: subscription_custom_field_responses subscription_custom_field_responses_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_custom_field_responses
    ADD CONSTRAINT subscription_custom_field_responses_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: subscription_custom_field_responses subscription_custom_field_responses_subscription_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_custom_field_responses
    ADD CONSTRAINT subscription_custom_field_responses_subscription_business_fk FOREIGN KEY (subscription_id, business_id) REFERENCES public.subscriptions(id, business_id) ON DELETE CASCADE;


--
-- Name: subscription_discounts subscription_discounts_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_discounts
    ADD CONSTRAINT subscription_discounts_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: subscription_discounts subscription_discounts_discount_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_discounts
    ADD CONSTRAINT subscription_discounts_discount_business_fk FOREIGN KEY (discount_id, business_id) REFERENCES public.discounts(id, business_id) ON DELETE RESTRICT;


--
-- Name: subscription_discounts subscription_discounts_subscription_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_discounts
    ADD CONSTRAINT subscription_discounts_subscription_business_fk FOREIGN KEY (subscription_id, business_id) REFERENCES public.subscriptions(id, business_id) ON DELETE CASCADE;


--
-- Name: subscription_dunning_attempts subscription_dunning_attempts_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_dunning_attempts
    ADD CONSTRAINT subscription_dunning_attempts_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: subscription_dunning_attempts subscription_dunning_attempts_payment_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_dunning_attempts
    ADD CONSTRAINT subscription_dunning_attempts_payment_business_fk FOREIGN KEY (payment_id, business_id) REFERENCES public.payments(id, business_id) ON DELETE RESTRICT;


--
-- Name: subscription_dunning_attempts subscription_dunning_attempts_subscription_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_dunning_attempts
    ADD CONSTRAINT subscription_dunning_attempts_subscription_business_fk FOREIGN KEY (subscription_id, business_id) REFERENCES public.subscriptions(id, business_id) ON DELETE CASCADE;


--
-- Name: subscription_items subscription_items_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_items
    ADD CONSTRAINT subscription_items_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: subscription_items subscription_items_meter_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_items
    ADD CONSTRAINT subscription_items_meter_business_fk FOREIGN KEY (meter_id, business_id) REFERENCES public.meters(id, business_id) ON DELETE RESTRICT;


--
-- Name: subscription_items subscription_items_price_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_items
    ADD CONSTRAINT subscription_items_price_business_fk FOREIGN KEY (price_id, business_id) REFERENCES public.product_prices(id, business_id) ON DELETE RESTRICT;


--
-- Name: subscription_items subscription_items_product_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_items
    ADD CONSTRAINT subscription_items_product_business_fk FOREIGN KEY (product_id, business_id) REFERENCES public.products(id, business_id) ON DELETE RESTRICT;


--
-- Name: subscription_items subscription_items_subscription_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_items
    ADD CONSTRAINT subscription_items_subscription_business_fk FOREIGN KEY (subscription_id, business_id) REFERENCES public.subscriptions(id, business_id) ON DELETE CASCADE;


--
-- Name: subscription_one_time_items subscription_one_time_items_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_one_time_items
    ADD CONSTRAINT subscription_one_time_items_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: subscription_one_time_items subscription_one_time_items_product_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_one_time_items
    ADD CONSTRAINT subscription_one_time_items_product_business_fk FOREIGN KEY (product_id, business_id) REFERENCES public.products(id, business_id) ON DELETE RESTRICT;


--
-- Name: subscription_one_time_items subscription_one_time_items_subscription_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_one_time_items
    ADD CONSTRAINT subscription_one_time_items_subscription_business_fk FOREIGN KEY (subscription_id, business_id) REFERENCES public.subscriptions(id, business_id) ON DELETE CASCADE;


--
-- Name: subscriptions subscriptions_brand_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscriptions
    ADD CONSTRAINT subscriptions_brand_business_fk FOREIGN KEY (brand_id, business_id) REFERENCES public.business_brands(id, business_id) ON DELETE RESTRICT;


--
-- Name: subscriptions subscriptions_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscriptions
    ADD CONSTRAINT subscriptions_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: subscriptions subscriptions_customer_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscriptions
    ADD CONSTRAINT subscriptions_customer_business_fk FOREIGN KEY (customer_id, business_id) REFERENCES public.customers(id, business_id) ON DELETE RESTRICT;


--
-- Name: subscriptions subscriptions_payment_method_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscriptions
    ADD CONSTRAINT subscriptions_payment_method_business_fk FOREIGN KEY (payment_method_id, business_id) REFERENCES public.customer_payment_methods(id, business_id) ON DELETE RESTRICT;


--
-- Name: subscriptions subscriptions_primary_product_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscriptions
    ADD CONSTRAINT subscriptions_primary_product_business_fk FOREIGN KEY (primary_product_id, business_id) REFERENCES public.products(id, business_id) ON DELETE RESTRICT;


--
-- Name: tax_calculations tax_calculations_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tax_calculations
    ADD CONSTRAINT tax_calculations_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: tax_calculations tax_calculations_session_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tax_calculations
    ADD CONSTRAINT tax_calculations_session_business_fk FOREIGN KEY (checkout_session_id, business_id) REFERENCES public.checkout_sessions(id, business_id) ON DELETE RESTRICT;


--
-- Name: tax_lines tax_lines_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tax_lines
    ADD CONSTRAINT tax_lines_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: tax_lines tax_lines_calculation_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tax_lines
    ADD CONSTRAINT tax_lines_calculation_business_fk FOREIGN KEY (tax_calculation_id, business_id) REFERENCES public.tax_calculations(id, business_id) ON DELETE CASCADE;


--
-- Name: tax_lines tax_lines_checkout_item_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tax_lines
    ADD CONSTRAINT tax_lines_checkout_item_business_fk FOREIGN KEY (checkout_item_id, business_id) REFERENCES public.checkout_items(id, business_id) ON DELETE RESTRICT;


--
-- Name: trusted_devices trusted_devices_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.trusted_devices
    ADD CONSTRAINT trusted_devices_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: usage_events usage_events_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usage_events
    ADD CONSTRAINT usage_events_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE RESTRICT;


--
-- Name: usage_events usage_events_customer_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usage_events
    ADD CONSTRAINT usage_events_customer_business_fk FOREIGN KEY (customer_id, business_id) REFERENCES public.customers(id, business_id) ON DELETE RESTRICT;


--
-- Name: usage_events usage_events_subscription_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usage_events
    ADD CONSTRAINT usage_events_subscription_business_fk FOREIGN KEY (subscription_id, business_id) REFERENCES public.subscriptions(id, business_id) ON DELETE RESTRICT;


--
-- Name: user_notifications user_notifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_notifications
    ADD CONSTRAINT user_notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: user_totp_factors user_totp_factors_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_totp_factors
    ADD CONSTRAINT user_totp_factors_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: user_totp_recovery_codes user_totp_recovery_codes_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_totp_recovery_codes
    ADD CONSTRAINT user_totp_recovery_codes_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: verification_case_events verification_case_events_actor_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.verification_case_events
    ADD CONSTRAINT verification_case_events_actor_user_id_users_id_fk FOREIGN KEY (actor_user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: verification_case_events verification_case_events_bank_submission_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.verification_case_events
    ADD CONSTRAINT verification_case_events_bank_submission_id_fkey FOREIGN KEY (bank_submission_id) REFERENCES public.bank_verification_submissions(id) ON DELETE SET NULL;


--
-- Name: verification_case_events verification_case_events_business_submission_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.verification_case_events
    ADD CONSTRAINT verification_case_events_business_submission_id_fkey FOREIGN KEY (business_submission_id) REFERENCES public.business_verification_submissions(id) ON DELETE SET NULL;


--
-- Name: verification_case_events verification_case_events_identity_submission_id_identity_verifi; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.verification_case_events
    ADD CONSTRAINT verification_case_events_identity_submission_id_identity_verifi FOREIGN KEY (identity_submission_id) REFERENCES public.identity_verification_submissions(id) ON DELETE SET NULL;


--
-- Name: verification_case_events verification_case_events_submission_id_product_information_subm; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.verification_case_events
    ADD CONSTRAINT verification_case_events_submission_id_product_information_subm FOREIGN KEY (submission_id) REFERENCES public.product_information_submissions(id) ON DELETE SET NULL;


--
-- Name: verification_case_events verification_case_events_verification_case_id_verification_case; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.verification_case_events
    ADD CONSTRAINT verification_case_events_verification_case_id_verification_case FOREIGN KEY (verification_case_id) REFERENCES public.verification_cases(id) ON DELETE CASCADE;


--
-- Name: verification_cases verification_cases_business_id_businesses_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.verification_cases
    ADD CONSTRAINT verification_cases_business_id_businesses_id_fk FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: webhook_deliveries webhook_deliveries_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.webhook_deliveries
    ADD CONSTRAINT webhook_deliveries_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: webhook_deliveries webhook_deliveries_endpoint_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.webhook_deliveries
    ADD CONSTRAINT webhook_deliveries_endpoint_business_fk FOREIGN KEY (webhook_endpoint_id, business_id) REFERENCES public.webhook_endpoints(id, business_id) ON DELETE CASCADE;


--
-- Name: webhook_deliveries webhook_deliveries_outbox_event_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.webhook_deliveries
    ADD CONSTRAINT webhook_deliveries_outbox_event_id_fkey FOREIGN KEY (outbox_event_id) REFERENCES public.outbox_events(id) ON DELETE SET NULL;


--
-- Name: webhook_delivery_attempts webhook_delivery_attempts_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.webhook_delivery_attempts
    ADD CONSTRAINT webhook_delivery_attempts_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: webhook_delivery_attempts webhook_delivery_attempts_delivery_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.webhook_delivery_attempts
    ADD CONSTRAINT webhook_delivery_attempts_delivery_business_fk FOREIGN KEY (webhook_delivery_id, business_id) REFERENCES public.webhook_deliveries(id, business_id) ON DELETE CASCADE;


--
-- Name: webhook_endpoint_headers webhook_endpoint_headers_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.webhook_endpoint_headers
    ADD CONSTRAINT webhook_endpoint_headers_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- Name: webhook_endpoint_headers webhook_endpoint_headers_endpoint_business_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.webhook_endpoint_headers
    ADD CONSTRAINT webhook_endpoint_headers_endpoint_business_fk FOREIGN KEY (webhook_endpoint_id, business_id) REFERENCES public.webhook_endpoints(id, business_id) ON DELETE CASCADE;


--
-- Name: webhook_endpoints webhook_endpoints_business_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.webhook_endpoints
    ADD CONSTRAINT webhook_endpoints_business_id_fkey FOREIGN KEY (business_id) REFERENCES public.businesses(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict HjhZlNMOkWqskRtGx7y3CwiLb6xIQPnjPhwOe92sJyP3Kz7JUYCkmtIZCtRmn15

