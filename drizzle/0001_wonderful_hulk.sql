ALTER TABLE "business_members" ADD COLUMN "clerk_membership_id" varchar(255);--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "name" varchar(255) NOT NULL;--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "slug" varchar(255) NOT NULL;--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "image_url" text;--> statement-breakpoint
CREATE UNIQUE INDEX "business_members_clerk_membership_id_idx" ON "business_members" USING btree ("clerk_membership_id");--> statement-breakpoint
CREATE UNIQUE INDEX "businesses_slug_idx" ON "businesses" USING btree ("slug");