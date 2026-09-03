ALTER TABLE "bank_verification_submissions" RENAME COLUMN "business_address_line_1" TO "registered_address_line_1";--> statement-breakpoint
ALTER TABLE "bank_verification_submissions" RENAME COLUMN "business_city" TO "registered_address_city";--> statement-breakpoint
ALTER TABLE "bank_verification_submissions" RENAME COLUMN "business_state" TO "registered_address_state";--> statement-breakpoint
ALTER TABLE "bank_verification_submissions" RENAME COLUMN "business_postal_code" TO "registered_address_postal_code";--> statement-breakpoint
ALTER TABLE "bank_verification_submissions" DROP COLUMN "business_address_line_2";--> statement-breakpoint
ALTER TABLE "bank_verification_submissions" ADD COLUMN "registered_address_country" varchar(2) DEFAULT 'TR' NOT NULL;--> statement-breakpoint

ALTER TABLE "bank_verification_submissions" DROP COLUMN "beneficiary_first_name";--> statement-breakpoint
ALTER TABLE "bank_verification_submissions" DROP COLUMN "beneficiary_last_name";--> statement-breakpoint
ALTER TABLE "bank_verification_submissions" ADD COLUMN "bank_address_country" varchar(2) DEFAULT 'TR' NOT NULL;--> statement-breakpoint
ALTER TABLE "bank_verification_submissions" ADD COLUMN "bank_address_line_1" varchar(255) NOT NULL;--> statement-breakpoint
ALTER TABLE "bank_verification_submissions" ADD COLUMN "bank_city" varchar(100) NOT NULL;--> statement-breakpoint
ALTER TABLE "bank_verification_submissions" ADD COLUMN "bank_state" varchar(100) NOT NULL;--> statement-breakpoint
ALTER TABLE "bank_verification_submissions" ADD COLUMN "bank_postal_code" varchar(20) NOT NULL;
