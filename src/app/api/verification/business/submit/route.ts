import { randomUUID } from 'node:crypto';
import { auth } from '@clerk/nextjs/server';
import { assertCurrentRequestSessionSecurity } from '@/features/security/server';
import { and, desc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { reportServerError } from '@/lib/error-reporting';
import {
  businessVerificationDirectors,
  businessVerificationDocuments,
  businessVerificationSubmissions,
  businesses,
  users,
  verificationCaseEvents,
  verificationCases
} from '@/lib/db/schema';
import { syncSignedInActor } from '@/lib/db/sync';
import {
  canStartBusinessVerification,
  canSubmitVerification
} from '@/features/verification/case-status';
import {
  BUSINESS_VERIFICATION_DOCUMENT_MAX_BYTES,
  encryptBusinessVerificationIdentifier,
  encryptIdentityDocument,
  sha256
} from '@/lib/verification/identity';
import {
  deleteEncryptedIdentityDocument,
  uploadEncryptedIdentityDocument
} from '@/lib/verification/supabase-storage';

export const runtime = 'nodejs';

const MAX_DIRECTORS = 10;
const MAX_MULTIPART_BYTES =
  (MAX_DIRECTORS + 2) * BUSINESS_VERIFICATION_DOCUMENT_MAX_BYTES + 128 * 1024;
const roles = new Set(['director', 'ubo', 'director_and_ubo']);

type DirectorInput = { name: string; identityNumber: string; role: string };
type UploadedDocument = {
  type: 'incorporation_certificate' | 'tax_registration_certificate' | 'director_identity_document';
  directorIndex?: number;
  file: File;
  bytes: Buffer;
  objectKey: string;
  encrypted: ReturnType<typeof encryptIdentityDocument>;
};

function jsonError(status: number) {
  return NextResponse.json({ success: false }, { status });
}

function field(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === 'string' ? value.trim() : '';
}

function isAllowedDocument(bytes: Buffer, declaredType: string) {
  const pdf = bytes.subarray(0, 5).toString('ascii') === '%PDF-';
  const jpeg = bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
  const png = bytes
    .subarray(0, 8)
    .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const doc = bytes
    .subarray(0, 8)
    .equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]));
  const docx =
    declaredType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' &&
    bytes.subarray(0, 2).equals(Buffer.from('PK'));
  return pdf || jpeg || png || doc || docx;
}

export async function POST(request: Request) {
  const authObject = await auth();
  if (!authObject.userId || !authObject.orgId || authObject.orgRole !== 'org:admin')
    return jsonError(403);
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

  const registeredName = field(formData, 'registeredName');
  const registrationNumber = field(formData, 'registrationNumber');
  const taxCountryCode = field(formData, 'taxCountryCode').toUpperCase();
  const taxRegistrationNumber = field(formData, 'taxRegistrationNumber');
  const declaration = field(formData, 'declaration');
  const incorporationDocument = formData.get('incorporationDocument');
  const taxDocument = formData.get('taxDocument');
  let directors: DirectorInput[];
  try {
    directors = JSON.parse(field(formData, 'directors'));
  } catch {
    return jsonError(422);
  }

  if (
    !registeredName ||
    registeredName.length > 255 ||
    !registrationNumber ||
    registrationNumber.length > 100 ||
    taxCountryCode !== 'TR' ||
    !taxRegistrationNumber ||
    taxRegistrationNumber.length > 100 ||
    declaration !== 'true' ||
    !Array.isArray(directors) ||
    !directors.length ||
    directors.length > MAX_DIRECTORS ||
    !(incorporationDocument instanceof File) ||
    !(taxDocument instanceof File) ||
    directors.some(
      (director) =>
        !director ||
        typeof director.name !== 'string' ||
        !director.name.trim() ||
        director.name.trim().length > 200 ||
        typeof director.identityNumber !== 'string' ||
        !director.identityNumber.trim() ||
        director.identityNumber.trim().length > 100 ||
        !roles.has(director.role)
    )
  )
    return jsonError(422);

  const documents: Omit<UploadedDocument, 'bytes' | 'objectKey' | 'encrypted'>[] = [
    { type: 'incorporation_certificate', file: incorporationDocument },
    { type: 'tax_registration_certificate', file: taxDocument },
    ...directors.map((_, directorIndex) => ({
      type: 'director_identity_document' as const,
      directorIndex,
      file: formData.get(`directorDocument-${directorIndex}`)
    }))
  ].filter(
    (document): document is Omit<UploadedDocument, 'bytes' | 'objectKey' | 'encrypted'> =>
      document.file instanceof File
  );
  if (documents.length !== directors.length + 2) return jsonError(422);

  const uploadedKeys: string[] = [];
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
    if (!business || !user || business.businessType !== 'registered-business')
      return jsonError(403);

    const identityCase = await db.query.verificationCases.findFirst({
      where: and(
        eq(verificationCases.businessId, business.id),
        eq(verificationCases.type, 'identity')
      )
    });
    if (!canStartBusinessVerification(identityCase?.status)) return jsonError(409);

    await db
      .insert(verificationCases)
      .values({ businessId: business.id, type: 'business', status: 'draft' })
      .onConflictDoNothing();
    const verificationCase = await db.query.verificationCases.findFirst({
      where: and(
        eq(verificationCases.businessId, business.id),
        eq(verificationCases.type, 'business')
      )
    });
    if (!verificationCase || !canSubmitVerification(verificationCase.status)) return jsonError(409);

    const preparedDocuments: UploadedDocument[] = [];
    for (const document of documents) {
      if (document.file.size <= 0 || document.file.size > BUSINESS_VERIFICATION_DOCUMENT_MAX_BYTES)
        return jsonError(422);
      const bytes = Buffer.from(await document.file.arrayBuffer());
      if (!isAllowedDocument(bytes, document.file.type)) return jsonError(422);
      const encrypted = encryptIdentityDocument(bytes);
      const objectKey = `business/v1/${business.id}/${verificationCase.id}/${randomUUID()}.bin`;
      await uploadEncryptedIdentityDocument(objectKey, encrypted.ciphertext);
      uploadedKeys.push(objectKey);
      preparedDocuments.push({ ...document, bytes, objectKey, encrypted });
    }

    await db.transaction(async (tx) => {
      const now = new Date();
      if (verificationCase.status === 'changes_requested' && verificationCase.currentSubmissionId) {
        await tx
          .update(businessVerificationSubmissions)
          .set({ status: 'changes_requested', updatedAt: now })
          .where(
            and(
              eq(businessVerificationSubmissions.id, verificationCase.currentSubmissionId),
              eq(businessVerificationSubmissions.status, 'pending')
            )
          );
      }
      const latest = await tx.query.businessVerificationSubmissions.findFirst({
        where: eq(businessVerificationSubmissions.verificationCaseId, verificationCase.id),
        orderBy: [desc(businessVerificationSubmissions.version)]
      });
      const [submission] = await tx
        .insert(businessVerificationSubmissions)
        .values({
          verificationCaseId: verificationCase.id,
          version: (latest?.version ?? 0) + 1,
          status: 'pending',
          submittedByUserId: user.id,
          registeredName,
          registrationNumberCiphertext: encryptBusinessVerificationIdentifier(registrationNumber),
          registrationNumberLastFour: registrationNumber.slice(-4),
          taxCountryCode,
          taxRegistrationNumberCiphertext:
            encryptBusinessVerificationIdentifier(taxRegistrationNumber),
          taxRegistrationNumberLastFour: taxRegistrationNumber.slice(-4),
          declarationConfirmedAt: now,
          declarationConfirmedByUserId: user.id,
          submittedAt: now,
          updatedAt: now
        })
        .returning();
      if (!submission) throw new Error('SUBMISSION_SAVE_FAILED');
      const directorRows = await tx
        .insert(businessVerificationDirectors)
        .values(
          directors.map((director) => ({
            submissionId: submission.id,
            fullName: director.name.trim(),
            identityNumberCiphertext: encryptBusinessVerificationIdentifier(
              director.identityNumber.trim()
            ),
            identityNumberLastFour: director.identityNumber.trim().slice(-4),
            role: director.role as 'director' | 'ubo' | 'director_and_ubo'
          }))
        )
        .returning();
      await tx.insert(businessVerificationDocuments).values(
        preparedDocuments.map((document) => ({
          submissionId: submission.id,
          directorId:
            document.directorIndex === undefined
              ? null
              : (directorRows[document.directorIndex]?.id ?? null),
          type: document.type,
          objectKey: document.objectKey,
          contentType: document.file.type || 'application/octet-stream',
          sizeBytes: document.bytes.length,
          sha256: sha256(document.bytes),
          encryptionKeyVersion: document.encrypted.keyVersion,
          encryptionIv: document.encrypted.iv,
          encryptionTag: document.encrypted.tag
        }))
      );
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
        businessSubmissionId: submission.id,
        actorUserId: user.id,
        event: 'submitted'
      });
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    reportServerError(error, 'verification.business.submit');
    await Promise.all(
      uploadedKeys.map((key) => deleteEncryptedIdentityDocument(key).catch(() => undefined))
    );
    return jsonError(500);
  }
}
