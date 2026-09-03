CREATE TYPE "public"."product_information_option_group" AS ENUM('fulfilment', 'risk_flag', 'integration', 'acquisition');--> statement-breakpoint
CREATE TYPE "public"."product_information_url_type" AS ENUM('website', 'social_profile');--> statement-breakpoint
CREATE TYPE "public"."verification_event" AS ENUM('draft_saved', 'submitted', 'changes_requested', 'approved', 'rejected', 'withdrawn');--> statement-breakpoint
CREATE TYPE "public"."verification_status" AS ENUM('draft', 'pending', 'changes_requested', 'approved', 'rejected', 'withdrawn', 'superseded');--> statement-breakpoint
CREATE TYPE "public"."verification_type" AS ENUM('product_information', 'identity', 'business', 'bank');--> statement-breakpoint
CREATE TABLE "legal_documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"key" varchar(128) NOT NULL,
	"version" varchar(64) NOT NULL,
	"url" text NOT NULL,
	"content_hash" varchar(128) NOT NULL,
	"published_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "product_information_options" (
	"submission_id" uuid NOT NULL,
	"group" "product_information_option_group" NOT NULL,
	"code" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "product_information_submissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"verification_case_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"status" "verification_status" DEFAULT 'draft' NOT NULL,
	"submitted_by_user_id" uuid,
	"product_description" text,
	"product_category" varchar(64),
	"fulfilment_details" text,
	"delivery_model" varchar(64),
	"product_stage" varchar(64),
	"current_payment_provider" varchar(255),
	"acceptance_document_id" uuid,
	"acceptance_confirmed_at" timestamp with time zone,
	"acceptance_confirmed_by_user_id" uuid,
	"submitted_at" timestamp with time zone,
	"reviewed_at" timestamp with time zone,
	"reviewed_by_user_id" uuid,
	"review_note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "product_information_urls" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"submission_id" uuid NOT NULL,
	"type" "product_information_url_type" NOT NULL,
	"url" text NOT NULL,
	"normalized_host" varchar(255) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "verification_case_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"verification_case_id" uuid NOT NULL,
	"submission_id" uuid,
	"actor_user_id" uuid,
	"event" "verification_event" NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "verification_cases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"business_id" uuid NOT NULL,
	"type" "verification_type" NOT NULL,
	"status" "verification_status" DEFAULT 'draft' NOT NULL,
	"current_submission_id" uuid,
	"submitted_at" timestamp with time zone,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "product_information_options" ADD CONSTRAINT "product_information_options_submission_id_product_information_submissions_id_fk" FOREIGN KEY ("submission_id") REFERENCES "public"."product_information_submissions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_information_submissions" ADD CONSTRAINT "product_information_submissions_verification_case_id_verification_cases_id_fk" FOREIGN KEY ("verification_case_id") REFERENCES "public"."verification_cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_information_submissions" ADD CONSTRAINT "product_information_submissions_submitted_by_user_id_users_id_fk" FOREIGN KEY ("submitted_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_information_submissions" ADD CONSTRAINT "product_information_submissions_acceptance_document_id_legal_documents_id_fk" FOREIGN KEY ("acceptance_document_id") REFERENCES "public"."legal_documents"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_information_submissions" ADD CONSTRAINT "product_information_submissions_acceptance_confirmed_by_user_id_users_id_fk" FOREIGN KEY ("acceptance_confirmed_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_information_submissions" ADD CONSTRAINT "product_information_submissions_reviewed_by_user_id_users_id_fk" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_information_urls" ADD CONSTRAINT "product_information_urls_submission_id_product_information_submissions_id_fk" FOREIGN KEY ("submission_id") REFERENCES "public"."product_information_submissions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "verification_case_events" ADD CONSTRAINT "verification_case_events_verification_case_id_verification_cases_id_fk" FOREIGN KEY ("verification_case_id") REFERENCES "public"."verification_cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "verification_case_events" ADD CONSTRAINT "verification_case_events_submission_id_product_information_submissions_id_fk" FOREIGN KEY ("submission_id") REFERENCES "public"."product_information_submissions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "verification_case_events" ADD CONSTRAINT "verification_case_events_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "verification_cases" ADD CONSTRAINT "verification_cases_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "legal_documents_key_version_idx" ON "legal_documents" USING btree ("key","version");--> statement-breakpoint
CREATE UNIQUE INDEX "product_information_options_submission_group_code_idx" ON "product_information_options" USING btree ("submission_id","group","code");--> statement-breakpoint
CREATE INDEX "product_information_options_group_code_submission_idx" ON "product_information_options" USING btree ("group","code","submission_id");--> statement-breakpoint
CREATE UNIQUE INDEX "product_information_submissions_case_version_idx" ON "product_information_submissions" USING btree ("verification_case_id","version");--> statement-breakpoint
CREATE UNIQUE INDEX "product_information_submissions_active_case_idx" ON "product_information_submissions" USING btree ("verification_case_id") WHERE "product_information_submissions"."status" in ('draft', 'pending');--> statement-breakpoint
CREATE INDEX "product_information_submissions_status_submitted_at_idx" ON "product_information_submissions" USING btree ("status","submitted_at");--> statement-breakpoint
CREATE UNIQUE INDEX "product_information_urls_submission_type_url_idx" ON "product_information_urls" USING btree ("submission_id","type","url");--> statement-breakpoint
CREATE INDEX "product_information_urls_submission_id_idx" ON "product_information_urls" USING btree ("submission_id");--> statement-breakpoint
CREATE INDEX "product_information_urls_normalized_host_idx" ON "product_information_urls" USING btree ("normalized_host");--> statement-breakpoint
CREATE INDEX "verification_case_events_case_created_at_idx" ON "verification_case_events" USING btree ("verification_case_id","created_at");--> statement-breakpoint
CREATE INDEX "verification_case_events_submission_id_idx" ON "verification_case_events" USING btree ("submission_id");--> statement-breakpoint
CREATE UNIQUE INDEX "verification_cases_business_type_idx" ON "verification_cases" USING btree ("business_id","type");--> statement-breakpoint
CREATE INDEX "verification_cases_status_submitted_at_idx" ON "verification_cases" USING btree ("status","submitted_at");--> statement-breakpoint
CREATE INDEX "verification_cases_business_id_idx" ON "verification_cases" USING btree ("business_id");