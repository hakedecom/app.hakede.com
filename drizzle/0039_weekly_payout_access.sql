ALTER TABLE public.business_checkout_settings
  ADD COLUMN IF NOT EXISTS weekly_payouts_enabled boolean DEFAULT false NOT NULL;
