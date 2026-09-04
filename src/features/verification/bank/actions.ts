'use server';

import 'server-only';

import { auth } from '@clerk/nextjs/server';
import { assertSessionSecurity, getDeviceGrantCookieName } from '@/features/security/server';
import { and, desc, eq } from 'drizzle-orm';
import {
  canStartBankVerification,
  canSubmitVerification
} from '@/features/verification/case-status';
import { db } from '@/lib/db';
import { reportServerError } from '@/lib/error-reporting';
import {
  bankVerificationSubmissions,
  businesses,
  users,
  verificationCaseEvents,
  verificationCases
} from '@/lib/db/schema';
import { syncSignedInActor } from '@/lib/db/sync';
import { bankAccountBlindIndex, encryptBankAccountIdentifier } from '@/lib/verification/identity';
import { bankVerificationSubmissionSchema, type BankVerificationDraft } from './schema';
import { cookies, headers } from 'next/headers';

export type SubmitBankVerificationResult =
  | { success: true }
  | { success: false; error: 'unauthorized' | 'invalid' | 'locked' | 'prerequisite' | 'failed' };

export async function submitBankVerification(
  input: BankVerificationDraft
): Promise<SubmitBankVerificationResult> {
  const authObject = await auth();
  if (!authObject.userId || !authObject.orgId || authObject.orgRole !== 'org:admin')
    return { success: false, error: 'unauthorized' };
  const [cookieStore, requestHeaders] = await Promise.all([cookies(), headers()]);
  if (
    !authObject.sessionId ||
    !(await assertSessionSecurity({
      clerkUserId: authObject.userId,
      sessionId: authObject.sessionId,
      deviceGrant: cookieStore.get(getDeviceGrantCookieName())?.value,
      headers: requestHeaders
    }))
  ) {
    return { success: false, error: 'unauthorized' };
  }

  const parsed = bankVerificationSubmissionSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: 'invalid' };

  try {
    await syncSignedInActor({
      userId: authObject.userId,
      orgId: authObject.orgId,
      orgRole: authObject.orgRole
    });
    await db.transaction(async (tx) => {
      const [business, user] = await Promise.all([
        tx.query.businesses.findFirst({ where: eq(businesses.clerkId, authObject.orgId!) }),
        tx.query.users.findFirst({ where: eq(users.clerkId, authObject.userId!) })
      ]);
      if (!business || !user) throw new Error('ACTOR_SYNC_FAILED');

      const prerequisiteType =
        business.businessType === 'registered-business' ? 'business' : 'identity';
      const prerequisiteCase = await tx.query.verificationCases.findFirst({
        where: and(
          eq(verificationCases.businessId, business.id),
          eq(verificationCases.type, prerequisiteType)
        )
      });
      if (!canStartBankVerification(prerequisiteCase?.status))
        throw new Error('PREREQUISITE_NOT_MET');

      await tx
        .insert(verificationCases)
        .values({ businessId: business.id, type: 'bank', status: 'draft' })
        .onConflictDoNothing();
      const verificationCase = await tx.query.verificationCases.findFirst({
        where: and(
          eq(verificationCases.businessId, business.id),
          eq(verificationCases.type, 'bank')
        )
      });
      if (!verificationCase || !canSubmitVerification(verificationCase.status))
        throw new Error('CASE_LOCKED');

      const now = new Date();
      if (verificationCase.status === 'changes_requested' && verificationCase.currentSubmissionId) {
        await tx
          .update(bankVerificationSubmissions)
          .set({ status: 'changes_requested', updatedAt: now })
          .where(
            and(
              eq(bankVerificationSubmissions.id, verificationCase.currentSubmissionId),
              eq(bankVerificationSubmissions.status, 'pending')
            )
          );
      }

      const draft = await tx.query.bankVerificationSubmissions.findFirst({
        where: and(
          eq(bankVerificationSubmissions.verificationCaseId, verificationCase.id),
          eq(bankVerificationSubmissions.status, 'draft')
        )
      });
      const latest = draft
        ? null
        : await tx.query.bankVerificationSubmissions.findFirst({
            where: eq(bankVerificationSubmissions.verificationCaseId, verificationCase.id),
            orderBy: [desc(bankVerificationSubmissions.version)]
          });
      const values = {
        phoneCountryCode: parsed.data.phoneCountryCode,
        phoneE164: parsed.data.phoneE164,
        registeredAddressCountry: parsed.data.registeredAddressCountry,
        registeredAddressLine1: parsed.data.registeredAddressLine1,
        registeredAddressCity: parsed.data.registeredAddressCity,
        registeredAddressState: parsed.data.registeredAddressState,
        registeredAddressPostalCode: parsed.data.registeredAddressPostalCode,
        bankAccountCountry: parsed.data.bankAccountCountry,
        payoutCurrency: parsed.data.payoutCurrency,
        transferMethod: parsed.data.transferMethod,
        accountHolderName: parsed.data.accountHolderName,
        ibanCiphertext: encryptBankAccountIdentifier(parsed.data.iban),
        ibanBlindIndex: bankAccountBlindIndex(parsed.data.iban),
        ibanLastFour: parsed.data.iban.slice(-4),
        swiftBicCiphertext: parsed.data.swiftBic
          ? encryptBankAccountIdentifier(parsed.data.swiftBic)
          : null,
        bankAddressCountry: parsed.data.bankAddressCountry,
        bankAddressLine1: parsed.data.bankAddressLine1,
        bankCity: parsed.data.bankCity,
        bankState: parsed.data.bankState,
        bankPostalCode: parsed.data.bankPostalCode,
        status: 'pending' as const,
        submittedByUserId: user.id,
        submittedAt: now,
        updatedAt: now
      };
      const submission = draft
        ? (
            await tx
              .update(bankVerificationSubmissions)
              .set(values)
              .where(eq(bankVerificationSubmissions.id, draft.id))
              .returning()
          )[0]
        : (
            await tx
              .insert(bankVerificationSubmissions)
              .values({
                verificationCaseId: verificationCase.id,
                version: (latest?.version ?? 0) + 1,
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
        bankSubmissionId: submission.id,
        actorUserId: user.id,
        event: 'submitted'
      });
    });
    return { success: true };
  } catch (error) {
    if (error instanceof Error && error.message === 'CASE_LOCKED')
      return { success: false, error: 'locked' };
    if (error instanceof Error && error.message === 'PREREQUISITE_NOT_MET')
      return { success: false, error: 'prerequisite' };
    reportServerError(error, 'verification.bank.submit');
    return { success: false, error: 'failed' };
  }
}
