-- Keep dashboard product price persistence aligned with the internal API.
-- These columns are additive so this migration is safe on databases that
-- already received part of the commerce schema migration.
alter table public.product_prices
  add column if not exists discount_percent integer not null default 0,
  add column if not exists tax_inclusive boolean not null default false,
  add column if not exists card_optional boolean not null default false,
  add column if not exists pay_what_you_want boolean not null default false,
  add column if not exists suggested_amount_minor bigint,
  add column if not exists payment_frequency_count integer,
  add column if not exists payment_frequency_interval character varying(16),
  add column if not exists subscription_period_count integer,
  add column if not exists subscription_period_interval character varying(16),
  add column if not exists trial_amount_minor bigint,
  add column if not exists trial_apply_discounts boolean;

comment on column public.product_prices.pay_what_you_want is
  'Whether the customer may choose the amount to pay for this price.';
