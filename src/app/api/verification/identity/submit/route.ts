import { randomUUID } from 'node:crypto';
import { auth } from '@clerk/nextjs/server';
import { assertCurrentRequestSessionSecurity } from '@/features/security/server';
import { and, desc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { reportServerError } from '@/lib/error-reporting';
import {
  businesses,
  identityVerificationSubmissions,
  users,
  verificationCaseEvents,
  verificationCases
} from '@/lib/db/schema';
import { syncSignedInActor } from '@/lib/db/sync';
import {
  canStartIdentityVerification,
  canSubmitVerification
} from '@/features/verification/case-status';
import {
  encryptIdentityDocument,
  encryptNationalId,
  IDENTITY_DOCUMENT_MAX_BYTES,
  isAdultBirthDate,
  isPdf,
  isValidTurkishNationalId,
  nationalIdBlindIndex,
  sha256
} from '@/lib/verification/identity';
import {
  deleteEncryptedIdentityDocument,
  uploadEncryptedIdentityDocument
} from '@/lib/verification/supabase-storage';

export const runtime = 'nodejs';

const MAX_MULTIPART_BYTES = IDENTITY_DOCUMENT_MAX_BYTES + 64 * 1024;

function jsonError(status: number) {
  return NextResponse.json({ success: false }, { status });
}

function stringField(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === 'string' ? value.trim() : '';
}

export async function POST(request: Request) {
  const authObject = await auth();

  if (!authObject.userId || !authObject.orgId || authObject.orgRole !== 'org:admin') {
    return jsonError(403);
  }
  if (
    !authObject.sessionId ||
    !(await assertCurrentRequestSessionSecurity({
      clerkUserId: authObject.userId,
      sessionId: authObject.sessionId,
      headers: request.headers
    }))
  ) {
    return jsonError(401);
  }

  const contentLength = Number(request.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > MAX_MULTIPART_BYTES) return jsonError(413);

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return jsonError(400);
  }

  const firstName = stringField(formData, 'firstName');
  const lastName = stringField(formData, 'lastName');
  const nationalId = stringField(formData, 'nationalId');
  const birthDate = stringField(formData, 'birthDate');
  const document = formData.get('document');

  if (
    !firstName ||
    firstName.length > 100 ||
    !lastName ||
    lastName.length > 100 ||
    !isValidTurkishNationalId(nationalId) ||
    !isAdultBirthDate(birthDate) ||
    !(document instanceof File) ||
    document.type !== 'application/pdf' ||
    document.size <= 0 ||
    document.size > IDENTITY_DOCUMENT_MAX_BYTES
  ) {
    return jsonError(422);
  }

  let newObjectKey: string | null = null;
  let previousObjectKey: string | null = null;

  try {
    await syncSignedInActor({
      userId: authObject.userId,
      orgId: authObject.orgId,
      orgRole: authObject.orgRole
    });

    const [business, user] = await Promise.all([
      db.query.businesses.findFirst({ where: eq(businesses.clerkId, authObject.orgId) }),
      db.query.users.findFirst({ where: eq(users.clerkId, authObject.userId) })
    ]);

    if (!business || !user) return jsonError(403);

    const productInformationCase = await db.query.verificationCases.findFirst({
      where: and(
        eq(verificationCases.businessId, business.id),
        eq(verificationCases.type, 'product_information')
      )
    });

    if (!canStartIdentityVerification(productInformationCase?.status)) return jsonError(409);

    const documentBytes = Buffer.from(await document.arrayBuffer());
    if (!isPdf(documentBytes)) return jsonError(422);

    await db
      .insert(verificationCases)
      .values({
        businessId: business.id,
        type: 'identity',
        status: 'draft'
      })
      .onConflictDoNothing();

    const verificationCase = await db.query.verificationCases.findFirst({
      where: and(
        eq(verificationCases.businessId, business.id),
        eq(verificationCases.type, 'identity')
      )
    });

    if (!verificationCase || !canSubmitVerification(verificationCase.status)) {
      return jsonError(409);
    }

    const encryptedDocument = encryptIdentityDocument(documentBytes);
    newObjectKey = `v1/${business.id}/${verificationCase.id}/${randomUUID()}.bin`;
    await uploadEncryptedIdentityDocument(newObjectKey, encryptedDocument.ciphertext);

    const now = new Date();
    const encryptedNationalId = encryptNationalId(nationalId);
    const nationalIdIndex = nationalIdBlindIndex(nationalId);
    const documentHash = sha256(documentBytes);

    await db.transaction(async (tx) => {
      if (verificationCase.status === 'changes_requested' && verificationCase.currentSubmissionId) {
        await tx
          .update(identityVerificationSubmissions)
          .set({ status: 'changes_requested', updatedAt: now })
          .where(
            and(
              eq(identityVerificationSubmissions.id, verificationCase.currentSubmissionId),
              eq(identityVerificationSubmissions.status, 'pending')
            )
          );
      }

      const existingDraft = await tx.query.identityVerificationSubmissions.findFirst({
        where: and(
          eq(identityVerificationSubmissions.verificationCaseId, verificationCase.id),
          eq(identityVerificationSubmissions.status, 'draft')
        )
      });
      const latestSubmission = existingDraft
        ? null
        : await tx.query.identityVerificationSubmissions.findFirst({
            where: eq(identityVerificationSubmissions.verificationCaseId, verificationCase.id),
            orderBy: [desc(identityVerificationSubmissions.version)]
          });

      previousObjectKey = existingDraft?.residenceDocumentObjectKey ?? null;
      const values = {
        status: 'pending' as const,
        submittedByUserId: user.id,
        firstName,
        lastName,
        nationalIdCiphertext: encryptedNationalId,
        nationalIdBlindIndex: nationalIdIndex,
        nationalIdLastFour: nationalId.slice(-4),
        birthDate,
        residenceDocumentObjectKey: newObjectKey!,
        residenceDocumentContentType: 'application/pdf',
        residenceDocumentSizeBytes: documentBytes.length,
        residenceDocumentSha256: documentHash,
        residenceDocumentEncryptionKeyVersion: encryptedDocument.keyVersion,
        residenceDocumentEncryptionIv: encryptedDocument.iv,
        residenceDocumentEncryptionTag: encryptedDocument.tag,
        submittedAt: now,
        updatedAt: now
      };

      const submission = existingDraft
        ? (
            await tx
              .update(identityVerificationSubmissions)
              .set(values)
              .where(eq(identityVerificationSubmissions.id, existingDraft.id))
              .returning()
          )[0]
        : (
            await tx
              .insert(identityVerificationSubmissions)
              .values({
                verificationCaseId: verificationCase.id,
                version: (latestSubmission?.version ?? 0) + 1,
                ...values
              })
              .returning()
          )[0];

      if (!submission) throw new Error('SUBMISSION_SAVE_FAILED');

      await tx
        .update(verificationCases)
        .set({
          status: 'pending',
          currentSubmissionId: submission.id,
          submittedAt: now,
          updatedAt: now
        })
        .where(eq(verificationCases.id, verificationCase.id));

      await tx.insert(verificationCaseEvents).values({
        verificationCaseId: verificationCase.id,
        identitySubmissionId: submission.id,
        actorUserId: user.id,
        event: 'submitted'
      });
    });

    if (previousObjectKey && previousObjectKey !== newObjectKey) {
      await deleteEncryptedIdentityDocument(previousObjectKey).catch(() => undefined);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    reportServerError(error, 'verification.identity.submit');
    if (newObjectKey) await deleteEncryptedIdentityDocument(newObjectKey).catch(() => undefined);
    return jsonError(500);
  }
}
