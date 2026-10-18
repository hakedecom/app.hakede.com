create unique index if not exists credit_ledger_manual_idempotency_idx
on public.credit_ledger_entries (
  business_id,
  credit_entitlement_id,
  customer_id,
  (api_extensions ->> 'idempotency_key')
)
where api_extensions ? 'idempotency_key';
