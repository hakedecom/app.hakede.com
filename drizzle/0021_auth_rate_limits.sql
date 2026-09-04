CREATE TABLE "auth_rate_limits" (
  "scope" varchar(64) NOT NULL,
  "key_hash" varchar(64) NOT NULL,
  "window_started_at" timestamp with time zone NOT NULL,
  "request_count" integer DEFAULT 0 NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "auth_rate_limits_scope_key_window_idx"
  ON "auth_rate_limits" USING btree ("scope", "key_hash", "window_started_at");
--> statement-breakpoint
CREATE INDEX "auth_rate_limits_window_started_at_idx"
  ON "auth_rate_limits" USING btree ("window_started_at");
