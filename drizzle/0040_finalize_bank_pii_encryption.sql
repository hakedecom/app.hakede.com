ALTER TABLE "bank_verification_submissions"
  ALTER COLUMN "phone_e164_ciphertext" SET NOT NULL,
  ALTER COLUMN "registered_address_line_1_ciphertext" SET NOT NULL,
  ALTER COLUMN "registered_address_city_ciphertext" SET NOT NULL,
  ALTER COLUMN "registered_address_state_ciphertext" SET NOT NULL,
  ALTER COLUMN "registered_address_postal_code_ciphertext" SET NOT NULL,
  ALTER COLUMN "account_holder_name_ciphertext" SET NOT NULL,
  ALTER COLUMN "bank_address_line_1_ciphertext" SET NOT NULL,
  ALTER COLUMN "bank_city_ciphertext" SET NOT NULL,
  ALTER COLUMN "bank_state_ciphertext" SET NOT NULL,
  ALTER COLUMN "bank_postal_code_ciphertext" SET NOT NULL;

ALTER TABLE "bank_verification_submissions"
  DROP COLUMN "phone_e164",
  DROP COLUMN "registered_address_line_1",
  DROP COLUMN "registered_address_city",
  DROP COLUMN "registered_address_state",
  DROP COLUMN "registered_address_postal_code",
  DROP COLUMN "account_holder_name",
  DROP COLUMN "bank_address_line_1",
  DROP COLUMN "bank_city",
  DROP COLUMN "bank_state",
  DROP COLUMN "bank_postal_code";
