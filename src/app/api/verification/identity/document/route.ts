import { auth } from '@clerk/nextjs/server';
import { assertCurrentRequestSessionSecurity } from '@/features/security/server';
import { and, eq, ne } from 'drizzle-orm';
import { db } from '@/lib/db';
import { businesses, identityVerificationSubmissions, verificationCases } from '@/lib/db/schema';
import { decryptIdentityDocument } from '@/lib/verification/identity';
import { downloadEncryptedIdentityDocument } from '@/lib/verification/supabase-storage';

export const runtime = 'nodejs';

// Keep platform-admin document access separate; see docs/identity-document-admin-access.md.
export async function GET(request: Request) {
  const authObject = await auth();
  if (!authObject.userId || !authObject.orgId || authObject.orgRole !== 'org:admin') {
    return new Response(null, { status: 403 });
  }
  if (
    !authObject.sessionId ||
    !(await assertCurrentRequestSessionSecurity({
      clerkUserId: authObject.userId,
      sessionId: authObject.sessionId,
      headers: request.headers
    }))
  ) {
    return new Response(null, { status: 401 });
  }

  try {
    const business = await db.query.businesses.findFirst({
      where: eq(businesses.clerkId, authObject.orgId)
    });
    if (!business || business.businessType !== 'individual')
      return new Response(null, { status: 404 });

    const verificationCase = await db.query.verificationCases.findFirst({
      where: and(
        eq(verificationCases.businessId, business.id),
        eq(verificationCases.type, 'identity'),
        ne(verificationCases.status, 'disabled')
      )
    });
    if (!verificationCase?.currentSubmissionId) return new Response(null, { status: 404 });

    const submission = await db.query.identityVerificationSubmissions.findFirst({
      where: and(
        eq(identityVerificationSubmissions.id, verificationCase.currentSubmissionId),
        eq(identityVerificationSubmissions.verificationCaseId, verificationCase.id)
      )
    });

    if (
      !submission?.residenceDocumentObjectKey ||
      !submission.residenceDocumentEncryptionIv ||
      !submission.residenceDocumentEncryptionTag ||
      !submission.residenceDocumentEncryptionKeyVersion
    ) {
      return new Response(null, { status: 404 });
    }

    const ciphertext = await downloadEncryptedIdentityDocument(
      submission.residenceDocumentObjectKey
    );
    const document = decryptIdentityDocument({
      ciphertext,
      iv: submission.residenceDocumentEncryptionIv,
      tag: submission.residenceDocumentEncryptionTag,
      keyVersion: submission.residenceDocumentEncryptionKeyVersion
    });

    return new Response(document, {
      headers: {
        'content-type': 'application/pdf',
        'content-disposition': 'inline; filename="residence-certificate.pdf"',
        'cache-control': 'private, no-store, max-age=0',
        // Browser PDF viewers need their own renderer; a CSP sandbox prevents
        // Chromium from painting the document even though the response is valid.
        'content-security-policy':
          "default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'",
        'x-content-type-options': 'nosniff',
        'x-frame-options': 'SAMEORIGIN'
      }
    });
  } catch {
    return new Response(null, { status: 500 });
  }
}
