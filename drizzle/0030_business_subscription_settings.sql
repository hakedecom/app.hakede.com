ALTER TABLE "business_checkout_settings" ADD COLUMN "allow_multiple_subscriptions" boolean DEFAULT true NOT NULL;
--> statement-breakpoint
ALTER TABLE "business_checkout_settings" ADD COLUMN "prevent_trial_misuse" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
ALTER TABLE "business_checkout_settings" ADD COLUMN "allow_subscription_updates" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
ALTER TABLE "business_checkout_settings" ADD COLUMN "collect_plan_change_by_payment_link" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
ALTER TABLE "business_checkout_settings" ADD COLUMN "allow_immediate_cancellation" boolean DEFAULT true NOT NULL;
--> statement-breakpoint
ALTER TABLE "business_checkout_settings" ADD COLUMN "allow_cancellation_at_next_billing_date" boolean DEFAULT true NOT NULL;
--> statement-breakpoint
ALTER TABLE "business_checkout_settings" ADD COLUMN "allow_subscription_pause" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
ALTER TABLE "business_checkout_settings" ADD COLUMN "bill_usage_at_pause" boolean DEFAULT true NOT NULL;
--> statement-breakpoint
ALTER TABLE "business_checkout_settings" ADD COLUMN "subscription_grace_period" boolean DEFAULT false NOT NULL;
