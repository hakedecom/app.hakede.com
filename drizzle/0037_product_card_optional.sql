alter table public.product_prices
  add column if not exists card_optional boolean not null default false;

comment on column public.product_prices.card_optional is
  'Whether checkout may omit card collection when the recurring price is zero.';
