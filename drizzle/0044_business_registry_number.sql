DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='business_verification_submissions' AND column_name='registration_number_ciphertext')
     AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='business_verification_submissions' AND column_name='mersis_number_ciphertext') THEN
    ALTER TABLE public.business_verification_submissions RENAME COLUMN registration_number_ciphertext TO mersis_number_ciphertext;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='business_verification_submissions' AND column_name='registration_number_last_four')
     AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='business_verification_submissions' AND column_name='mersis_number_last_four') THEN
    ALTER TABLE public.business_verification_submissions RENAME COLUMN registration_number_last_four TO mersis_number_last_four;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='business_verification_submissions' AND column_name='tax_registration_number_ciphertext')
     AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='business_verification_submissions' AND column_name='tax_number_ciphertext') THEN
    ALTER TABLE public.business_verification_submissions RENAME COLUMN tax_registration_number_ciphertext TO tax_number_ciphertext;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='business_verification_submissions' AND column_name='tax_registration_number_last_four')
     AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='business_verification_submissions' AND column_name='tax_number_last_four') THEN
    ALTER TABLE public.business_verification_submissions RENAME COLUMN tax_registration_number_last_four TO tax_number_last_four;
  END IF;
END $$;

ALTER TABLE public.business_verification_submissions
  ADD COLUMN IF NOT EXISTS registry_number_ciphertext text,
  ADD COLUMN IF NOT EXISTS registry_number_last_four varchar(4);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_enum e
    JOIN pg_type t ON t.oid=e.enumtypid
    JOIN pg_namespace n ON n.oid=t.typnamespace
    WHERE n.nspname='public' AND t.typname='business_verification_document_type'
      AND e.enumlabel='incorporation_certificate'
  ) THEN
    IF EXISTS (SELECT 1 FROM public.business_verification_documents WHERE type::text='incorporation_certificate') THEN
      RAISE EXCEPTION 'Cannot remove incorporation_certificate while existing documents are present';
    END IF;

    ALTER TABLE public.business_verification_documents ALTER COLUMN type TYPE text USING type::text;
    DROP TYPE public.business_verification_document_type;
    CREATE TYPE public.business_verification_document_type AS ENUM ('tax_registration_certificate', 'director_identity_document');
    ALTER TABLE public.business_verification_documents
      ALTER COLUMN type TYPE public.business_verification_document_type
      USING type::public.business_verification_document_type;
  END IF;
END $$;
