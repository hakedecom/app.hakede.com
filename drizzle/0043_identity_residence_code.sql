ALTER TABLE "identity_verification_submissions"
  ADD COLUMN "residence_code_ciphertext" text,
  ADD COLUMN "residence_code_last_four" varchar(4);
