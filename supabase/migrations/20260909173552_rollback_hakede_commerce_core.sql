-- ============================================================================
-- Hakede Commerce Core Expansion/OpenAPI Alignment ROLLBACK
-- Reverses: 0035_hakede_commerce_core_openapi_aligned.sql
--
-- WARNING: DESTRUCTIVE. This removes commerce/MoR/public-API tables and their data.
-- Take a database backup/snapshot before applying.
-- This file intentionally preserves the pre-existing Clerk/KYC/KYB/security tables.
-- ============================================================================

begin;
set local lock_timeout = '5s';
set local statement_timeout = '0';

-- 00. Remove API/read-model views created by 0035.
drop view if exists public.business_balance_ledger;
drop view if exists public.business_balance_summary;
drop view if exists public.api_webhook_details;

-- 01. Remove the only baseline-table FK that points into a commerce table.
alter table if exists public.business_brands
  drop constraint if exists business_brands_primary_image_asset_fk;

-- 02. Remove all tables created by 0035.
-- CASCADE is required because the commerce tables reference each other heavily.
-- The baseline business_brands -> brand_assets FK was removed above first.
drop table if exists
  public.subscription_dunning_attempts,
  public.checkout_abandonment_events,
  public.payout_documents,
  public.balance_ledger_entries,
  public.subscription_change_addons,
  public.subscription_one_time_items,
  public.subscription_custom_field_responses,
  public.subscription_discounts,
  public.subscription_addons,
  public.refund_documents,
  public.refund_items,
  public.payment_custom_field_responses,
  public.discount_currency_options,
  public.product_collection_assets,
  public.addon_assets,
  public.product_price_meters,
  public.brand_assets,
  public.audit_logs,
  public.reconciliation_items,
  public.reconciliation_runs,
  public.provider_settlement_items,
  public.provider_settlements,
  public.webhook_delivery_attempts,
  public.webhook_deliveries,
  public.webhook_endpoint_headers,
  public.webhook_endpoints,
  public.outbox_events,
  public.provider_events,
  public.idempotency_records,
  public.payout_items,
  public.payouts,
  public.fund_holds,
  public.ledger_entries,
  public.ledger_transactions,
  public.ledger_accounts,
  public.discount_redemptions,
  public.credit_ledger_entries,
  public.credit_grants,
  public.credit_balances,
  public.product_credit_entitlements,
  public.license_key_events,
  public.license_key_instances,
  public.license_keys,
  public.entitlement_grants,
  public.entitlement_files,
  public.product_entitlements,
  public.entitlements,
  public.meter_usage_records,
  public.usage_events,
  public.subscription_charges,
  public.subscription_changes,
  public.subscription_items,
  public.subscriptions,
  public.disputes,
  public.refunds,
  public.invoices,
  public.payment_fee_components,
  public.payment_line_items,
  public.payment_attempts,
  public.payments,
  public.tax_lines,
  public.tax_calculations,
  public.checkout_custom_field_responses,
  public.checkout_discount_applications,
  public.checkout_item_credit_entitlements,
  public.checkout_item_addons,
  public.checkout_items,
  public.checkout_sessions,
  public.discount_customers,
  public.discount_products,
  public.discounts,
  public.customer_wallet_ledger_entries,
  public.customer_wallets,
  public.customer_blocklist_notes,
  public.customer_blocklist_entries,
  public.customer_portal_sessions,
  public.customer_payment_methods,
  public.customers,
  public.product_collection_items,
  public.product_collection_groups,
  public.product_collections,
  public.product_addons,
  public.addons,
  public.product_short_links,
  public.product_assets,
  public.localized_prices,
  public.price_tiers,
  public.product_prices,
  public.credit_entitlements,
  public.meters,
  public.products,
  public.business_payout_accounts,
  public.business_provider_accounts,
  public.business_api_keys
cascade;

-- 03. Undo objects added to pre-existing business_brands.
-- 0035 added these constraints/index/columns on top of the existing dashboard schema.
drop index if exists public.business_brands_public_id_idx;
alter table if exists public.business_brands
  drop constraint if exists business_brands_verification_status_check,
  drop constraint if exists business_brands_metadata_check,
  drop constraint if exists business_brands_id_business_unique;

alter table if exists public.business_brands
  drop column if exists primary_image_asset_id,
  drop column if exists metadata,
  drop column if exists logo_object_key,
  drop column if exists reason_for_hold,
  drop column if exists verification_status,
  drop column if exists verification_enabled,
  drop column if exists enabled,
  drop column if exists statement_descriptor,
  drop column if exists public_id;

-- 04. Undo objects added to pre-existing businesses.
drop index if exists public.businesses_operational_status_idx;
alter table if exists public.businesses
  drop constraint if exists businesses_operational_status_check,
  drop constraint if exists businesses_risk_status_check,
  drop constraint if exists businesses_default_currency_check,
  drop constraint if exists businesses_api_rate_limit_tier_check;

alter table if exists public.businesses
  drop column if exists api_rate_limit_tier,
  drop column if exists default_currency,
  drop column if exists risk_status,
  drop column if exists operational_status;

-- 05. Remove helper/trigger functions introduced by 0035.
-- Tables/triggers are already gone, so these should no longer have dependencies.
drop function if exists public.hakede_json_object(jsonb);
drop function if exists public.hakede_protect_posted_ledger_entries();
drop function if exists public.hakede_validate_ledger_posting();
drop function if exists public.hakede_validate_payout_account_submission();
drop function if exists public.hakede_metadata_valid(jsonb);
drop function if exists public.hakede_touch_updated_at();
drop function if exists public.hakede_public_id(text);

commit;

-- ============================================================================
-- Post-check suggestion:
-- select tablename from pg_tables where schemaname='public' order by tablename;
-- The original 0035 migration file should remain in migration history; this rollback
-- must be added as a NEW migration rather than deleting/repairing the old entry.
-- ============================================================================
