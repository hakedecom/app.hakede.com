CREATE TABLE "identity_verification_submissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"verification_case_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"status" "verification_status" DEFAULT 'draft' NOT NULL,
	"submitted_by_user_id" uuid,
	"first_name" varchar(100),
	"last_name" varchar(100),
	"national_id_ciphertext" text,
	"national_id_blind_index" varchar(64),
	"national_id_last_four" varchar(4),
	"birth_date" date,
	"residence_document_object_key" text,
	"residence_document_original_name" varchar(255),
	"residence_document_content_type" varchar(100),
	"residence_document_size_bytes" integer,
	"residence_document_sha256" varchar(64),
	"submitted_at" timestamp with time zone,
	"reviewed_at" timestamp with time zone,
	"reviewed_by_user_id" uuid,
	"review_note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "verification_case_events" ADD COLUMN "identity_submission_id" uuid;--> statement-breakpoint
ALTER TABLE "identity_verification_submissions" ADD CONSTRAINT "identity_verification_submissions_verification_case_id_verification_cases_id_fk" FOREIGN KEY ("verification_case_id") REFERENCES "public"."verification_cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "identity_verification_submissions" ADD CONSTRAINT "identity_verification_submissions_submitted_by_user_id_users_id_fk" FOREIGN KEY ("submitted_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "identity_verification_submissions" ADD CONSTRAINT "identity_verification_submissions_reviewed_by_user_id_users_id_fk" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "identity_verification_submissions_case_version_idx" ON "identity_verification_submissions" USING btree ("verification_case_id","version");--> statement-breakpoint
CREATE UNIQUE INDEX "identity_verification_submissions_active_case_idx" ON "identity_verification_submissions" USING btree ("verification_case_id") WHERE "identity_verification_submissions"."status" in ('draft', 'pending');--> statement-breakpoint
CREATE INDEX "identity_verification_submissions_status_submitted_at_idx" ON "identity_verification_submissions" USING btree ("status","submitted_at");--> statement-breakpoint
CREATE INDEX "identity_verification_submissions_national_id_blind_index_idx" ON "identity_verification_submissions" USING btree ("national_id_blind_index");--> statement-breakpoint
ALTER TABLE "verification_case_events" ADD CONSTRAINT "verification_case_events_identity_submission_id_identity_verification_submissions_id_fk" FOREIGN KEY ("identity_submission_id") REFERENCES "public"."identity_verification_submissions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "verification_case_events_identity_submission_id_idx" ON "verification_case_events" USING btree ("identity_submission_id");