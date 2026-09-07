UPDATE "business_payment_methods"
SET "enabled" = false, "updated_at" = now()
WHERE "method_id" NOT IN ('credit_card', 'debit_card');
