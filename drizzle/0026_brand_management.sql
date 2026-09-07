ALTER TABLE "businesses" ADD COLUMN "primary_brand_support_email" varchar(255);--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "primary_brand_description" text;--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "primary_brand_logo_data_url" text;--> statement-breakpoint
ALTER TABLE "business_brands" ADD COLUMN "archived_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "business_brands_active_business_id_idx" ON "business_brands" USING btree ("business_id") WHERE "business_brands"."archived_at" IS NULL;
