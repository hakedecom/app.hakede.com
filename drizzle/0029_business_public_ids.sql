ALTER TABLE "businesses" ADD COLUMN "public_id" varchar(24);
--> statement-breakpoint
UPDATE "businesses"
SET "public_id" = 'bus_' || substring(replace(gen_random_uuid()::text, '-', '') from 1 for 20)
WHERE "public_id" IS NULL;
--> statement-breakpoint
ALTER TABLE "businesses" ALTER COLUMN "public_id" SET NOT NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX "businesses_public_id_idx" ON "businesses" USING btree ("public_id");
