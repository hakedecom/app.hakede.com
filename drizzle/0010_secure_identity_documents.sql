ALTER TABLE "identity_verification_submissions" DROP COLUMN "residence_document_original_name";--> statement-breakpoint
ALTER TABLE "identity_verification_submissions" ADD COLUMN "residence_document_encryption_key_version" varchar(32);--> statement-breakpoint
ALTER TABLE "identity_verification_submissions" ADD COLUMN "residence_document_encryption_iv" varchar(32);--> statement-breakpoint
ALTER TABLE "identity_verification_submissions" ADD COLUMN "residence_document_encryption_tag" varchar(32);
