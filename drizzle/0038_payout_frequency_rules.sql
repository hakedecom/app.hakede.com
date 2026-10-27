ALTER TABLE public.business_checkout_settings
  ALTER COLUMN payout_frequency SET DEFAULT 'bi-monthly';

ALTER TABLE public.business_checkout_settings
  ALTER COLUMN minimum_payout_cents SET DEFAULT 10000;

ALTER TABLE public.business_checkout_settings
  DROP CONSTRAINT IF EXISTS business_checkout_settings_payout_frequency_check;

ALTER TABLE public.business_checkout_settings
  ADD CONSTRAINT business_checkout_settings_payout_frequency_check
  CHECK (payout_frequency IN ('weekly', 'bi-monthly', 'monthly'));
