ALTER TABLE "business_checkout_settings"
  ADD COLUMN IF NOT EXISTS "payout_frequency" varchar(24) DEFAULT 'bi-monthly' NOT NULL;

ALTER TABLE "business_checkout_settings"
  ADD COLUMN IF NOT EXISTS "minimum_payout_cents" integer DEFAULT 5000 NOT NULL;
