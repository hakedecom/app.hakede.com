# Identity Document Admin Access

Identity verification PDFs are stored in Supabase Storage as AES-256-GCM ciphertext. The `verification-documents` bucket is not a document viewer and must never be made public.

## Current merchant access

`GET /api/verification/identity/document` is the merchant-side preview endpoint. It permits only the active Clerk organization administrator, reads the encrypted object with the server-only Supabase secret key, decrypts it in memory, and returns an inline PDF response with `Cache-Control: no-store`.

## Future admin dashboard

Implement a dedicated endpoint, for example:

```text
GET /api/admin/verification-cases/:caseId/identity-document
```

The endpoint must:

1. Authenticate the operator through Clerk and check a platform-admin role. Organization membership alone is not sufficient.
2. Load the identity verification case and its current submission by `caseId` using parameterized Drizzle queries.
3. Fetch the ciphertext from private Storage using the server-only secret key. Do not issue a Supabase public URL or expose the Storage key to the browser.
4. Decrypt the object in server memory with the key version, IV, and authentication tag stored on the submission.
5. Return `application/pdf` with `Content-Disposition: inline`, `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff`, and a restrictive CSP.
6. Create a `document_viewed` audit event containing the case ID, submission ID, operator ID, timestamp, and reason code. Never log document bytes, T.C. number, name, date of birth, or the real file name.

The admin UI should render that endpoint in the preview dialog. It must not link to the Supabase Dashboard or offer the raw `.bin` object for download.

## Retention and key rotation

- Delete the object through the Storage API before clearing its database metadata. Do not modify `storage.objects` directly.
- Define retention periods with legal/compliance before production. Draft, withdrawn, and rejected evidence should be deleted as soon as the approved policy allows.
- Keep `residence_document_encryption_key_version`. To rotate keys, decrypt a document with its recorded version, encrypt it with the new version, upload a new opaque object key, update the submission transactionally, then delete the old object.
- Never reuse or overwrite a document object key.
