ALTER TABLE "businesses" ADD COLUMN "website_url" text;--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "product_category" varchar(255);--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "country_code" varchar(2);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "referral_source" varchar(255);