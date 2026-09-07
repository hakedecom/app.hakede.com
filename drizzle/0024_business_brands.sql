CREATE TABLE "business_brands" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "business_id" uuid NOT NULL,
  "name" varchar(120) NOT NULL,
  "support_email" varchar(255),
  "description" text,
  "website_url" text,
  "logo_data_url" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "business_brands" ADD CONSTRAINT "business_brands_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "business_brands_business_id_idx" ON "business_brands" USING btree ("business_id");
