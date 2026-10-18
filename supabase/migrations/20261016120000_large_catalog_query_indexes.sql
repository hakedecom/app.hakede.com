-- pg-delta: transaction=false
-- CONCURRENTLY keeps writes available while each index is built.

create index concurrently if not exists entitlements_active_business_type_time_idx
  on public.entitlements (business_id, entitlement_type, created_at desc, public_id desc)
  where status = 'active';
create index concurrently if not exists entitlements_active_business_time_idx
  on public.entitlements (business_id, created_at desc, public_id desc)
  where status = 'active';
create index concurrently if not exists entitlement_files_active_entitlement_time_idx
  on public.entitlement_files (business_id, entitlement_id, created_at, id)
  where status = 'active';
create index concurrently if not exists entitlement_grants_entitlement_time_idx
  on public.entitlement_grants (business_id, entitlement_id, granted_at desc, id desc);
create index concurrently if not exists entitlement_grants_customer_time_idx
  on public.entitlement_grants (business_id, customer_id, granted_at desc, id desc);

create index concurrently if not exists credit_grants_customer_time_idx
  on public.credit_grants (business_id, customer_id, credit_entitlement_id, granted_at desc, id desc);
create index concurrently if not exists credit_grants_spend_order_idx
  on public.credit_grants (business_id, customer_id, credit_entitlement_id, expires_at, granted_at, id)
  where status = 'active' and remaining_amount > 0;
create index concurrently if not exists credit_balances_entitlement_time_idx
  on public.credit_balances (business_id, credit_entitlement_id, created_at desc, id desc);
create index concurrently if not exists credit_ledger_customer_time_idx
  on public.credit_ledger_entries (business_id, credit_entitlement_id, customer_id, created_at desc, id desc);
create index concurrently if not exists credit_ledger_customer_type_time_idx
  on public.credit_ledger_entries (business_id, credit_entitlement_id, customer_id, transaction_type, created_at desc, id desc);
create index concurrently if not exists credit_entitlements_business_time_idx
  on public.credit_entitlements (business_id, created_at desc, id desc)
  where deleted_at is null;

create index concurrently if not exists product_collections_active_business_time_idx
  on public.product_collections (business_id, created_at desc, id desc)
  where status <> 'archived';
create index concurrently if not exists product_collections_archived_business_time_idx
  on public.product_collections (business_id, created_at desc, id desc)
  where status = 'archived';
create index concurrently if not exists products_active_business_time_idx
  on public.products (business_id, created_at desc, id desc)
  where status <> 'archived';
create index concurrently if not exists products_archived_business_time_idx
  on public.products (business_id, created_at desc, id desc)
  where status = 'archived';
create index concurrently if not exists products_active_business_type_time_idx
  on public.products (business_id, product_type, created_at desc, id desc)
  where status <> 'archived';
create index concurrently if not exists products_active_business_tax_time_idx
  on public.products (business_id, tax_category, created_at desc, id desc)
  where status <> 'archived';
create index concurrently if not exists products_active_business_brand_time_idx
  on public.products (business_id, brand_id, created_at desc, id desc)
  where status <> 'archived';
create index concurrently if not exists products_name_trgm_idx
  on public.products using gin (name gin_trgm_ops);
create index concurrently if not exists customers_name_trgm_idx
  on public.customers using gin (name gin_trgm_ops);
create index concurrently if not exists customers_email_trgm_idx
  on public.customers using gin (email gin_trgm_ops);
create index concurrently if not exists customers_active_business_time_idx
  on public.customers (business_id, created_at desc, id desc)
  where status = 'active' and deleted_at is null;
create index concurrently if not exists customer_records_name_trgm_idx
  on public.customer_records using gin (name gin_trgm_ops);
create index concurrently if not exists customer_records_email_trgm_idx
  on public.customer_records using gin (email gin_trgm_ops);
create index concurrently if not exists customer_records_business_time_id_idx
  on public.customer_records (business_id, created_at desc, id desc);

create index concurrently if not exists license_keys_business_time_idx
  on public.license_keys (business_id, created_at desc, public_id desc);
create index concurrently if not exists license_keys_business_customer_time_idx
  on public.license_keys (business_id, customer_id, created_at desc, public_id desc);
create index concurrently if not exists license_keys_business_product_time_idx
  on public.license_keys (business_id, product_id, created_at desc, public_id desc);
create index concurrently if not exists license_keys_business_source_time_idx
  on public.license_keys (business_id, source, created_at desc, public_id desc);
create index concurrently if not exists license_key_instances_business_activation_idx
  on public.license_key_instances (business_id, activated_at desc, public_id desc);
create index concurrently if not exists license_key_instances_key_activation_idx
  on public.license_key_instances (business_id, license_key_id, activated_at desc, public_id desc);
create index concurrently if not exists product_prices_active_product_default_idx
  on public.product_prices (product_id, business_id, is_default desc, created_at desc)
  where active = true;
create index concurrently if not exists product_addons_addon_business_idx
  on public.product_addons (addon_id, business_id);
create index concurrently if not exists product_collection_items_product_idx
  on public.product_collection_items (business_id, product_id, group_id);
create index concurrently if not exists addons_active_business_name_idx
  on public.addons (business_id, name, id)
  where status <> 'archived';
create index concurrently if not exists addons_name_trgm_idx
  on public.addons using gin (name gin_trgm_ops);
create index concurrently if not exists meters_business_status_time_public_idx
  on public.meters (business_id, status, created_at desc, public_id desc);
create index concurrently if not exists meters_name_trgm_idx
  on public.meters using gin (name gin_trgm_ops);
