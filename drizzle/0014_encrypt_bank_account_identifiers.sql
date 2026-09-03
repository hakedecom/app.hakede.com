ALTER TABLE "bank_verification_submissions" ADD COLUMN "iban_ciphertext" text;--> statement-breakpoint
ALTER TABLE "bank_verification_submissions" ADD COLUMN "iban_blind_index" varchar(64);--> statement-breakpoint
ALTER TABLE "bank_verification_submissions" ADD COLUMN "iban_last_four" varchar(4);--> statement-breakpoint
ALTER TABLE "bank_verification_submissions" ADD COLUMN "swift_bic_ciphertext" text;--> statement-breakpoint

ALTER TABLE "bank_verification_submissions" ALTER COLUMN "iban_ciphertext" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "bank_verification_submissions" ALTER COLUMN "iban_blind_index" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "bank_verification_submissions" ALTER COLUMN "iban_last_four" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "bank_verification_submissions" DROP COLUMN "iban";--> statement-breakpoint
ALTER TABLE "bank_verification_submissions" DROP COLUMN "swift_bic";--> statement-breakpoint
DROP INDEX IF EXISTS "bank_verification_submissions_iban_idx";--> statement-breakpoint
CREATE INDEX "bank_verification_submissions_iban_blind_index_idx" ON "bank_verification_submissions" USING btree ("iban_blind_index");
