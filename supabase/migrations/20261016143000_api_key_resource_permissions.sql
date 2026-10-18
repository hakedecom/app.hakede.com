alter table public.business_api_keys
  add column if not exists permissions jsonb not null default '{}'::jsonb;

alter table public.business_api_keys
  add constraint business_api_keys_permissions_object_check
  check (jsonb_typeof(permissions) = 'object') not valid;

alter table public.business_api_keys
  validate constraint business_api_keys_permissions_object_check;
