CREATE TABLE "trusted_devices" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL,
  "public_key_jwk" text NOT NULL,
  "public_key_fingerprint" varchar(64) NOT NULL,
  "label" varchar(120) NOT NULL,
  "revoked_at" timestamp with time zone,
  "last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "trusted_devices_user_id_users_id_fk"
    FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX "trusted_devices_user_key_idx"
  ON "trusted_devices" USING btree ("user_id", "public_key_fingerprint");
--> statement-breakpoint
CREATE INDEX "trusted_devices_user_active_idx"
  ON "trusted_devices" USING btree ("user_id", "revoked_at");
--> statement-breakpoint
CREATE TABLE "session_security_contexts" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL,
  "device_id" uuid,
  "session_hash" varchar(64) NOT NULL,
  "country_code" varchar(2),
  "autonomous_system_number" integer,
  "user_agent_hash" varchar(64),
  "ip_prefix_hash" varchar(64),
  "risk_score" integer DEFAULT 0 NOT NULL,
  "last_observed_at" timestamp with time zone DEFAULT now() NOT NULL,
  "blocked_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "session_security_contexts_user_id_users_id_fk"
    FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade,
  CONSTRAINT "session_security_contexts_device_id_trusted_devices_id_fk"
    FOREIGN KEY ("device_id") REFERENCES "public"."trusted_devices"("id") ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX "session_security_contexts_session_hash_idx"
  ON "session_security_contexts" USING btree ("session_hash");
--> statement-breakpoint
CREATE INDEX "session_security_contexts_user_observed_idx"
  ON "session_security_contexts" USING btree ("user_id", "last_observed_at");
--> statement-breakpoint
CREATE TABLE "session_security_challenges" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL,
  "device_id" uuid NOT NULL,
  "session_hash" varchar(64) NOT NULL,
  "nonce_hash" varchar(64) NOT NULL,
  "expires_at" timestamp with time zone NOT NULL,
  "consumed_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "session_security_challenges_user_id_users_id_fk"
    FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade,
  CONSTRAINT "session_security_challenges_device_id_trusted_devices_id_fk"
    FOREIGN KEY ("device_id") REFERENCES "public"."trusted_devices"("id") ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX "session_security_challenges_nonce_hash_idx"
  ON "session_security_challenges" USING btree ("nonce_hash");
--> statement-breakpoint
CREATE INDEX "session_security_challenges_session_expiry_idx"
  ON "session_security_challenges" USING btree ("session_hash", "expires_at");
