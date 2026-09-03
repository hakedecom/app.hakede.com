CREATE TYPE "business_verification_director_role" AS ENUM('director', 'ubo', 'director_and_ubo');--> statement-breakpoint
CREATE TYPE "business_verification_document_type" AS ENUM('incorporation_certificate', 'tax_registration_certificate', 'director_identity_document');--> statement-breakpoint
CREATE TABLE "business_verification_submissions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "verification_case_id" uuid NOT NULL REFERENCES "verification_cases"("id") ON DELETE cascade,
  "version" integer NOT NULL, "status" "verification_status" DEFAULT 'draft' NOT NULL,
  "submitted_by_user_id" uuid REFERENCES "users"("id") ON DELETE set null,
  "registered_name" varchar(255) NOT NULL, "registration_number_ciphertext" text NOT NULL,
  "registration_number_last_four" varchar(4) NOT NULL, "tax_country_code" varchar(2) NOT NULL,
  "tax_registration_number_ciphertext" text NOT NULL, "tax_registration_number_last_four" varchar(4) NOT NULL,
  "declaration_confirmed_at" timestamp with time zone NOT NULL,
  "declaration_confirmed_by_user_id" uuid REFERENCES "users"("id") ON DELETE set null,
  "submitted_at" timestamp with time zone, "reviewed_at" timestamp with time zone,
  "reviewed_by_user_id" uuid REFERENCES "users"("id") ON DELETE set null, "review_note" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL, "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE TABLE "business_verification_directors" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "submission_id" uuid NOT NULL REFERENCES "business_verification_submissions"("id") ON DELETE cascade,
  "full_name" varchar(200) NOT NULL, "identity_number_ciphertext" text NOT NULL,
  "identity_number_last_four" varchar(4) NOT NULL, "role" "business_verification_director_role" NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE TABLE "business_verification_documents" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "submission_id" uuid NOT NULL REFERENCES "business_verification_submissions"("id") ON DELETE cascade,
  "director_id" uuid REFERENCES "business_verification_directors"("id") ON DELETE cascade,
  "type" "business_verification_document_type" NOT NULL, "object_key" text NOT NULL,
  "content_type" varchar(100) NOT NULL, "size_bytes" integer NOT NULL, "sha256" varchar(64) NOT NULL,
  "encryption_key_version" varchar(32) NOT NULL, "encryption_iv" varchar(32) NOT NULL, "encryption_tag" varchar(32) NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE UNIQUE INDEX "business_verification_submissions_case_version_idx" ON "business_verification_submissions" USING btree ("verification_case_id", "version");--> statement-breakpoint
CREATE UNIQUE INDEX "business_verification_submissions_active_case_idx" ON "business_verification_submissions" USING btree ("verification_case_id") WHERE "business_verification_submissions"."status" in ('draft', 'pending');--> statement-breakpoint
CREATE INDEX "business_verification_submissions_status_submitted_at_idx" ON "business_verification_submissions" USING btree ("status", "submitted_at");--> statement-breakpoint
CREATE INDEX "business_verification_directors_submission_id_idx" ON "business_verification_directors" USING btree ("submission_id");--> statement-breakpoint
CREATE INDEX "business_verification_documents_submission_id_idx" ON "business_verification_documents" USING btree ("submission_id");--> statement-breakpoint
CREATE INDEX "business_verification_documents_director_id_idx" ON "business_verification_documents" USING btree ("director_id");--> statement-breakpoint
ALTER TABLE "verification_case_events" ADD COLUMN "business_submission_id" uuid REFERENCES "business_verification_submissions"("id") ON DELETE set null;--> statement-breakpoint
CREATE INDEX "verification_case_events_business_submission_id_idx" ON "verification_case_events" USING btree ("business_submission_id");
