CREATE TABLE "business_checkout_settings" (
  "business_id" uuid PRIMARY KEY NOT NULL,
  "adaptive_currency_enabled" boolean DEFAULT false NOT NULL,
  "adaptive_currency_fees_inclusive" boolean DEFAULT false NOT NULL,
  "charm_pricing_enabled" boolean DEFAULT false NOT NULL,
  "charm_pricing_mode" varchar(16) DEFAULT 'nearest' NOT NULL,
  "charm_pricing_steps" jsonb DEFAULT '{"1-9":1,"10-99":10,"100-999":100,"1000-9999":1000,"10000+":10000}'::jsonb NOT NULL,
  "three_d_secure_enabled" boolean DEFAULT false NOT NULL,
  "visa_rapid_dispute_resolution_enabled" boolean DEFAULT false NOT NULL,
  "visa_rapid_dispute_threshold_cents" integer DEFAULT 10000 NOT NULL,
  "google_analytics_enabled" boolean DEFAULT false NOT NULL,
  "google_analytics_measurement_id" varchar(32),
  "google_tag_manager_enabled" boolean DEFAULT false NOT NULL,
  "google_tag_manager_container_id" varchar(32),
  "meta_pixel_enabled" boolean DEFAULT false NOT NULL,
  "meta_pixel_id" varchar(32),
  "customer_portal_return_url" text,
  "timezone" varchar(64) DEFAULT 'Europe/Istanbul' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "business_checkout_settings" ADD CONSTRAINT "business_checkout_settings_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE TABLE "business_ppp_prices" (
  "business_id" uuid NOT NULL,
  "country_code" varchar(2) NOT NULL,
  "percentage" integer NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "business_ppp_prices" ADD CONSTRAINT "business_ppp_prices_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE UNIQUE INDEX "business_ppp_prices_business_country_idx" ON "business_ppp_prices" USING btree ("business_id", "country_code");
--> statement-breakpoint
CREATE INDEX "business_ppp_prices_business_id_idx" ON "business_ppp_prices" USING btree ("business_id");
