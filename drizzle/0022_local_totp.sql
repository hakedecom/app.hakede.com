CREATE TYPE "totp_factor_status" AS ENUM ('pending', 'enabled');
--> statement-breakpoint
CREATE TABLE "user_totp_factors" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL,
  "status" "totp_factor_status" DEFAULT 'pending' NOT NULL,
  "secret_ciphertext" text NOT NULL,
  "encryption_iv" varchar(32) NOT NULL,
  "encryption_tag" varchar(32) NOT NULL,
  "encryption_key_version" integer DEFAULT 1 NOT NULL,
  "algorithm" varchar(10) DEFAULT 'SHA1' NOT NULL,
  "digits" integer DEFAULT 6 NOT NULL,
  "period_seconds" integer DEFAULT 30 NOT NULL,
  "factor_version" integer DEFAULT 1 NOT NULL,
  "last_used_counter" varchar(32),
  "failed_attempts" integer DEFAULT 0 NOT NULL,
  "locked_until" timestamp with time zone,
  "pending_expires_at" timestamp with time zone,
  "enabled_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "user_totp_factors_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX "user_totp_factors_user_idx" ON "user_totp_factors" USING btree ("user_id");
--> statement-breakpoint
CREATE TABLE "user_totp_recovery_codes" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL,
  "code_hash" varchar(64) NOT NULL,
  "used_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "user_totp_recovery_codes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX "user_totp_recovery_code_idx" ON "user_totp_recovery_codes" USING btree ("code_hash");
--> statement-breakpoint
CREATE INDEX "user_totp_recovery_codes_user_active_idx" ON "user_totp_recovery_codes" USING btree ("user_id", "used_at");
--> statement-breakpoint
ALTER TABLE "session_security_contexts" ADD COLUMN "totp_verified_at" timestamp with time zone;
--> statement-breakpoint
ALTER TABLE "session_security_contexts" ADD COLUMN "totp_factor_version" integer;
