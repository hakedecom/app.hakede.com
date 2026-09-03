CREATE TYPE "bank_payout_currency" AS ENUM('try', 'eur', 'usd');--> statement-breakpoint
CREATE TYPE "bank_transfer_method" AS ENUM('local', 'swift');--> statement-breakpoint

CREATE TABLE "bank_verification_submissions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "verification_case_id" uuid NOT NULL REFERENCES "verification_cases"("id") ON DELETE cascade,
  "version" integer NOT NULL,
  "status" "verification_status" DEFAULT 'draft' NOT NULL,
  "submitted_by_user_id" uuid REFERENCES "users"("id") ON DELETE set null,
  "phone_country_code" varchar(2) NOT NULL,
  "phone_e164" varchar(16) NOT NULL,
  "business_address_line_1" varchar(255) NOT NULL,
  "business_address_line_2" varchar(255),
  "business_city" varchar(100) NOT NULL,
  "business_state" varchar(100) NOT NULL,
  "business_postal_code" varchar(20) NOT NULL,
  "bank_account_country" varchar(2) DEFAULT 'TR' NOT NULL,
  "payout_currency" "bank_payout_currency" NOT NULL,
  "transfer_method" "bank_transfer_method" DEFAULT 'local' NOT NULL,
  "beneficiary_first_name" varchar(100) NOT NULL,
  "beneficiary_last_name" varchar(100) NOT NULL,
  "account_holder_name" varchar(200) NOT NULL,
  "iban" varchar(34) NOT NULL,
  "swift_bic" varchar(11),
  "submitted_at" timestamp with time zone,
  "reviewed_at" timestamp with time zone,
  "reviewed_by_user_id" uuid REFERENCES "users"("id") ON DELETE set null,
  "review_note" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint

CREATE UNIQUE INDEX "bank_verification_submissions_case_version_idx" ON "bank_verification_submissions" USING btree ("verification_case_id", "version");--> statement-breakpoint
CREATE UNIQUE INDEX "bank_verification_submissions_active_case_idx" ON "bank_verification_submissions" USING btree ("verification_case_id") WHERE "bank_verification_submissions"."status" in ('draft', 'pending');--> statement-breakpoint
CREATE INDEX "bank_verification_submissions_status_submitted_at_idx" ON "bank_verification_submissions" USING btree ("status", "submitted_at");--> statement-breakpoint
CREATE INDEX "bank_verification_submissions_iban_idx" ON "bank_verification_submissions" USING btree ("iban");--> statement-breakpoint

ALTER TABLE "verification_case_events" ADD COLUMN "bank_submission_id" uuid REFERENCES "bank_verification_submissions"("id") ON DELETE set null;--> statement-breakpoint
CREATE INDEX "verification_case_events_bank_submission_id_idx" ON "verification_case_events" USING btree ("bank_submission_id");
