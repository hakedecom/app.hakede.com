ALTER TABLE "bank_verification_submissions"
  ADD COLUMN "phone_e164_ciphertext" text,
  ADD COLUMN "registered_address_line_1_ciphertext" text,
  ADD COLUMN "registered_address_city_ciphertext" text,
  ADD COLUMN "registered_address_state_ciphertext" text,
  ADD COLUMN "registered_address_postal_code_ciphertext" text,
  ADD COLUMN "account_holder_name_ciphertext" text,
  ADD COLUMN "bank_address_line_1_ciphertext" text,
  ADD COLUMN "bank_city_ciphertext" text,
  ADD COLUMN "bank_state_ciphertext" text,
  ADD COLUMN "bank_postal_code_ciphertext" text;
