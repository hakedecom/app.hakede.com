CREATE TABLE "business_archive_otp_challenges" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "business_id" uuid NOT NULL,
  "clerk_user_id" varchar(255) NOT NULL,
  "code_hash" varchar(64) NOT NULL,
  "attempts" integer DEFAULT 0 NOT NULL,
  "expires_at" timestamp with time zone NOT NULL,
  "consumed_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "business_archive_otp_challenges_business_id_businesses_id_fk"
    FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id")
    ON DELETE cascade ON UPDATE no action
);
--> statement-breakpoint
CREATE INDEX "business_archive_otp_challenges_lookup_idx"
  ON "business_archive_otp_challenges" USING btree ("business_id", "clerk_user_id", "created_at");
--> statement-breakpoint
CREATE INDEX "business_archive_otp_challenges_expires_at_idx"
  ON "business_archive_otp_challenges" USING btree ("expires_at");
