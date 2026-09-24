-- Migrate the legacy merchant event ledger to the Dodo-compatible usage ledger.
--
-- usage_events.customer_id is a UUID FK to customers, while the legacy
-- merchant_events table stored the public customer ID as text. Events whose
-- customer has already been migrated are linked normally. Older events whose
-- customer cannot be resolved are still preserved with the original public ID
-- in properties. merchant_events is intentionally retained until the public
-- ingestion API has fully switched to usage_events.

begin;

do $$
begin
  if to_regclass('public.usage_events') is null then
    raise exception 'public.usage_events must exist before migrating merchant_events';
  end if;

  if to_regclass('public.merchant_events') is null then
    raise exception 'public.merchant_events must exist before migrating legacy events';
  end if;
end
$$;

insert into public.usage_events (
  business_id,
  external_event_id,
  customer_id,
  event_name,
  quantity,
  properties,
  occurred_at,
  ingested_at,
  metadata
)
select
  legacy.business_id,
  legacy.event_id,
  customer.id,
  legacy.event_name,
  1,
  case
    when customer.id is null then jsonb_build_object('legacy_customer_id', legacy.customer_id)
    else '{}'::jsonb
  end,
  legacy.event_timestamp,
  legacy.created_at,
  coalesce(legacy.metadata, '{}'::jsonb)
from public.merchant_events legacy
left join public.customers customer
  on customer.business_id = legacy.business_id
 and customer.public_id = legacy.customer_id
on conflict (business_id, external_event_id) do nothing;

insert into public.meter_usage_records (
  business_id,
  usage_event_id,
  meter_id,
  measured_quantity,
  match_details
)
select
  event.business_id,
  event.id,
  meter.id,
  event.quantity,
  jsonb_build_object('source', 'legacy_migration')
from public.usage_events event
join public.meters meter
  on meter.business_id = event.business_id
 and meter.event_name = event.event_name
where exists (
  select 1
  from public.merchant_events legacy
  where legacy.business_id = event.business_id
    and legacy.event_id = event.external_event_id
)
on conflict (usage_event_id, meter_id) do nothing;

create index if not exists usage_events_business_event_time_idx
  on public.usage_events (business_id, event_name, occurred_at desc, id);

comment on table public.merchant_events is
  'Legacy usage event ledger. New ingestion should write public.usage_events.';

commit;
