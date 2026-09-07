CREATE TABLE "business_payment_methods" (
  "business_id" uuid NOT NULL REFERENCES "businesses"("id") ON DELETE CASCADE,
  "method_id" varchar(64) NOT NULL,
  "enabled" boolean DEFAULT true NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "business_payment_methods_business_method_idx" ON "business_payment_methods" USING btree ("business_id", "method_id");
--> statement-breakpoint
CREATE INDEX "business_payment_methods_business_id_idx" ON "business_payment_methods" USING btree ("business_id");
