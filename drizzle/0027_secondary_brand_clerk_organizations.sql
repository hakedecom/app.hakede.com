ALTER TABLE "business_brands" ADD COLUMN "clerk_org_id" varchar(255);--> statement-breakpoint
CREATE UNIQUE INDEX "business_brands_clerk_org_id_idx" ON "business_brands" USING btree ("clerk_org_id");
