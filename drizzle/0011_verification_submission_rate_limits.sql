CREATE TABLE "verification_submission_rate_limits" (
	"business_id" uuid NOT NULL,
	"verification_type" "verification_type" NOT NULL,
	"user_id" uuid NOT NULL,
	"window_started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"request_count" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "verification_submission_rate_limits" ADD CONSTRAINT "verification_submission_rate_limits_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "verification_submission_rate_limits" ADD CONSTRAINT "verification_submission_rate_limits_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE UNIQUE INDEX "verification_submission_rate_limits_scope_idx" ON "verification_submission_rate_limits" USING btree ("business_id","verification_type","user_id");
--> statement-breakpoint
CREATE INDEX "verification_submission_rate_limits_window_idx" ON "verification_submission_rate_limits" USING btree ("window_started_at");
