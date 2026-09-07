CREATE TABLE "business_communication_settings" (
  "business_id" uuid PRIMARY KEY NOT NULL REFERENCES "businesses"("id") ON DELETE CASCADE,
  "recipients" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
