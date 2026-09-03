DROP INDEX "businesses_slug_idx";--> statement-breakpoint
ALTER TABLE "businesses" DROP COLUMN "slug";--> statement-breakpoint
ALTER TABLE "businesses" DROP COLUMN "image_url";