CREATE TABLE "user_notifications" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "title" varchar(200) NOT NULL,
  "body" text NOT NULL,
  "href" varchar(500),
  "is_read" boolean DEFAULT false NOT NULL,
  "read_at" timestamp with time zone,
  "send_mail" boolean DEFAULT false NOT NULL,
  "sent_mail" boolean DEFAULT false NOT NULL,
  "mail_sent_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "user_notifications_user_created_at_idx" ON "user_notifications" USING btree ("user_id","created_at");
--> statement-breakpoint
CREATE INDEX "user_notifications_user_unread_idx" ON "user_notifications" USING btree ("user_id","is_read");
