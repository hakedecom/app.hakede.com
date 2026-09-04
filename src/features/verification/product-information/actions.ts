'use server';

import 'server-only';

import { auth } from '@clerk/nextjs/server';
import { assertSessionSecurity, getDeviceGrantCookieName } from '@/features/security/server';
import { cookies, headers } from 'next/headers';
import { and, desc, eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { reportServerError } from '@/lib/error-reporting';
import {
  businesses,
  productInformationOptions,
  productInformationSubmissions,
  productInformationUrls,
  users,
  verificationCaseEvents,
  verificationCases
} from '@/lib/db/schema';
import { syncSignedInActor } from '@/lib/db/sync';
import { canSubmitVerification } from '@/features/verification/case-status';
import {
  productInformationDraftSchema,
  productInformationSubmissionSchema,
  type ProductInformationDraft
} from './schema';

export type SaveProductInformationDraftResult =
  | { success: true; draft: ProductInformationDraft; savedAt: string }
  | { success: false; error: 'unauthorized' | 'invalid' | 'locked' | 'failed' };

export type ClearProductInformationDraftResult =
  | { success: true }
  | { success: false; error: 'unauthorized' | 'not_found' | 'locked' | 'failed' };

export type SubmitProductInformationResult =
  | { success: true }
  | { success: false; error: 'unauthorized' | 'invalid' | 'locked' | 'failed' };

function normalizedUrls(urls: string[]) {
  const uniqueUrls = new Map<string, { url: string; normalizedHost: string }>();

  for (const value of urls) {
    if (!value) continue;

    const parsed = new URL(value.includes('://') ? value : `https://${value}`);
    const normalizedUrl = parsed.toString();
    uniqueUrls.set(normalizedUrl, {
      url: normalizedUrl,
      normalizedHost: parsed.hostname.toLowerCase()
    });
  }

  return [...uniqueUrls.values()];
}

async function hasTrustedSession(authObject: { userId: string | null; sessionId: string | null }) {
  if (!authObject.userId || !authObject.sessionId) return false;
  const [cookieStore, requestHeaders] = await Promise.all([cookies(), headers()]);
  return assertSessionSecurity({
    clerkUserId: authObject.userId,
    sessionId: authObject.sessionId,
    deviceGrant: cookieStore.get(getDeviceGrantCookieName())?.value,
    headers: requestHeaders
  });
}

export async function saveProductInformationDraft(
  input: ProductInformationDraft
): Promise<SaveProductInformationDraftResult> {
  const authObject = await auth();

  if (!authObject.userId || !authObject.orgId || authObject.orgRole !== 'org:admin') {
    return { success: false, error: 'unauthorized' };
  }
  if (!(await hasTrustedSession(authObject))) return { success: false, error: 'unauthorized' };

  const parsed = productInformationDraftSchema.safeParse(input);

  if (
    !parsed.success ||
    (parsed.data.riskFlags.includes('none') && parsed.data.riskFlags.length > 1)
  ) {
    return { success: false, error: 'invalid' };
  }

  try {
    const savedAt = new Date();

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

      if (!business || !user) {
        throw new Error('ACTOR_SYNC_FAILED');
      }

      await tx
        .insert(verificationCases)
        .values({ businessId: business.id, type: 'product_information', status: 'draft' })
        .onConflictDoNothing();

      const verificationCase = await tx.query.verificationCases.findFirst({
        where: and(
          eq(verificationCases.businessId, business.id),
          eq(verificationCases.type, 'product_information')
        )
      });

      if (!verificationCase || !canSubmitVerification(verificationCase.status)) {
        throw new Error('CASE_LOCKED');
      }

      if (verificationCase.status === 'changes_requested' && verificationCase.currentSubmissionId) {
        await tx
          .update(productInformationSubmissions)
          .set({ status: 'changes_requested', updatedAt: savedAt })
          .where(
            and(
              eq(productInformationSubmissions.id, verificationCase.currentSubmissionId),
              eq(productInformationSubmissions.status, 'pending')
            )
          );
      }

      const existingDraft = await tx.query.productInformationSubmissions.findFirst({
        where: and(
          eq(productInformationSubmissions.verificationCaseId, verificationCase.id),
          eq(productInformationSubmissions.status, 'draft')
        )
      });

      const latestSubmission = existingDraft
        ? null
        : await tx.query.productInformationSubmissions.findFirst({
            where: eq(productInformationSubmissions.verificationCaseId, verificationCase.id),
            orderBy: [desc(productInformationSubmissions.version)]
          });

      const submissionValues = {
        submittedByUserId: user.id,
        productDescription: parsed.data.productDescription || null,
        productCategory: parsed.data.productCategory || null,
        fulfilmentDetails: parsed.data.fulfilmentDetails || null,
        deliveryModel: parsed.data.deliveryModel || null,
        productStage: parsed.data.productStage || null,
        currentPaymentProvider: parsed.data.currentPaymentProvider || null,
        acquisitionDetails: parsed.data.acquisitionDetails || null,
        updatedAt: savedAt
      };

      const submission = existingDraft
        ? (
            await tx
              .update(productInformationSubmissions)
              .set(submissionValues)
              .where(eq(productInformationSubmissions.id, existingDraft.id))
              .returning()
          )[0]
        : (
            await tx
              .insert(productInformationSubmissions)
              .values({
                verificationCaseId: verificationCase.id,
                version: (latestSubmission?.version ?? 0) + 1,
                status: 'draft',
                ...submissionValues
              })
              .returning()
          )[0];

      if (!submission) {
        throw new Error('SUBMISSION_SAVE_FAILED');
      }

      await Promise.all([
        tx
          .delete(productInformationUrls)
          .where(eq(productInformationUrls.submissionId, submission.id)),
        tx
          .delete(productInformationOptions)
          .where(eq(productInformationOptions.submissionId, submission.id))
      ]);

      const websiteUrls = normalizedUrls(parsed.data.websiteUrls).map((url) => ({
        submissionId: submission.id,
        type: 'website' as const,
        ...url
      }));
      const socialUrls = normalizedUrls(parsed.data.socialUrls).map((url) => ({
        submissionId: submission.id,
        type: 'social_profile' as const,
        ...url
      }));
      const options = [
        ...parsed.data.fulfilmentMethods.map((code) => ({
          submissionId: submission.id,
          group: 'fulfilment' as const,
          code
        })),
        ...parsed.data.riskFlags.map((code) => ({
          submissionId: submission.id,
          group: 'risk_flag' as const,
          code
        })),
        ...parsed.data.integrationMethods.map((code) => ({
          submissionId: submission.id,
          group: 'integration' as const,
          code
        })),
        ...parsed.data.acquisitionChannels.map((code) => ({
          submissionId: submission.id,
          group: 'acquisition' as const,
          code
        }))
      ];

      if (websiteUrls.length || socialUrls.length) {
        await tx.insert(productInformationUrls).values([...websiteUrls, ...socialUrls]);
      }

      if (options.length) {
        await tx.insert(productInformationOptions).values(options);
      }

      await tx
        .update(verificationCases)
        .set({
          status: 'draft',
          currentSubmissionId: submission.id,
          updatedAt: savedAt
        })
        .where(eq(verificationCases.id, verificationCase.id));

      await tx.insert(verificationCaseEvents).values({
        verificationCaseId: verificationCase.id,
        submissionId: submission.id,
        actorUserId: user.id,
        event: 'draft_saved'
      });
    });

    return { success: true, draft: parsed.data, savedAt: savedAt.toISOString() };
  } catch (error) {
    if (error instanceof Error && error.message === 'CASE_LOCKED') {
      return { success: false, error: 'locked' };
    }

    reportServerError(error, 'verification.product.save_draft');
    return { success: false, error: 'failed' };
  }
}

export async function submitProductInformation(
  input: ProductInformationDraft,
  policyAccepted: boolean
): Promise<SubmitProductInformationResult> {
  const authObject = await auth();

  if (!authObject.userId || !authObject.orgId || authObject.orgRole !== 'org:admin') {
    return { success: false, error: 'unauthorized' };
  }
  if (!(await hasTrustedSession(authObject))) return { success: false, error: 'unauthorized' };

  const parsed = productInformationSubmissionSchema.safeParse({ ...input, policyAccepted });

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

      await tx
        .insert(verificationCases)
        .values({ businessId: business.id, type: 'product_information', status: 'draft' })
        .onConflictDoNothing();

      const verificationCase = await tx.query.verificationCases.findFirst({
        where: and(
          eq(verificationCases.businessId, business.id),
          eq(verificationCases.type, 'product_information')
        )
      });

      if (!verificationCase || !canSubmitVerification(verificationCase.status)) {
        throw new Error('CASE_LOCKED');
      }

      const now = new Date();

      if (verificationCase.status === 'changes_requested' && verificationCase.currentSubmissionId) {
        await tx
          .update(productInformationSubmissions)
          .set({ status: 'changes_requested', updatedAt: now })
          .where(
            and(
              eq(productInformationSubmissions.id, verificationCase.currentSubmissionId),
              eq(productInformationSubmissions.status, 'pending')
            )
          );
      }

      const existingDraft = await tx.query.productInformationSubmissions.findFirst({
        where: and(
          eq(productInformationSubmissions.verificationCaseId, verificationCase.id),
          eq(productInformationSubmissions.status, 'draft')
        )
      });
      const latestSubmission = existingDraft
        ? null
        : await tx.query.productInformationSubmissions.findFirst({
            where: eq(productInformationSubmissions.verificationCaseId, verificationCase.id),
            orderBy: [desc(productInformationSubmissions.version)]
          });
      const submissionValues = {
        status: 'pending' as const,
        submittedByUserId: user.id,
        productDescription: parsed.data.productDescription,
        productCategory: parsed.data.productCategory,
        fulfilmentDetails: parsed.data.fulfilmentDetails,
        deliveryModel: parsed.data.deliveryModel,
        productStage: parsed.data.productStage,
        currentPaymentProvider: parsed.data.currentPaymentProvider,
        acquisitionDetails: parsed.data.acquisitionDetails || null,
        acceptanceConfirmedAt: now,
        acceptanceConfirmedByUserId: user.id,
        submittedAt: now,
        updatedAt: now
      };

      const submission = existingDraft
        ? (
            await tx
              .update(productInformationSubmissions)
              .set(submissionValues)
              .where(eq(productInformationSubmissions.id, existingDraft.id))
              .returning()
          )[0]
        : (
            await tx
              .insert(productInformationSubmissions)
              .values({
                verificationCaseId: verificationCase.id,
                version: (latestSubmission?.version ?? 0) + 1,
                ...submissionValues
              })
              .returning()
          )[0];

      if (!submission) throw new Error('SUBMISSION_SAVE_FAILED');

      await Promise.all([
        tx
          .delete(productInformationUrls)
          .where(eq(productInformationUrls.submissionId, submission.id)),
        tx
          .delete(productInformationOptions)
          .where(eq(productInformationOptions.submissionId, submission.id))
      ]);

      const websiteUrls = normalizedUrls(parsed.data.websiteUrls).map((url) => ({
        submissionId: submission.id,
        type: 'website' as const,
        ...url
      }));
      const socialUrls = normalizedUrls(parsed.data.socialUrls).map((url) => ({
        submissionId: submission.id,
        type: 'social_profile' as const,
        ...url
      }));
      const options = [
        ...parsed.data.fulfilmentMethods.map((code) => ({
          submissionId: submission.id,
          group: 'fulfilment' as const,
          code
        })),
        ...parsed.data.riskFlags.map((code) => ({
          submissionId: submission.id,
          group: 'risk_flag' as const,
          code
        })),
        ...parsed.data.integrationMethods.map((code) => ({
          submissionId: submission.id,
          group: 'integration' as const,
          code
        })),
        ...parsed.data.acquisitionChannels.map((code) => ({
          submissionId: submission.id,
          group: 'acquisition' as const,
          code
        }))
      ];

      await tx.insert(productInformationUrls).values([...websiteUrls, ...socialUrls]);
      await tx.insert(productInformationOptions).values(options);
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
        submissionId: submission.id,
        actorUserId: user.id,
        event: 'submitted'
      });
    });

    return { success: true };
  } catch (error) {
    if (error instanceof Error && error.message === 'CASE_LOCKED') {
      return { success: false, error: 'locked' };
    }
    reportServerError(error, 'verification.product.submit');
    return { success: false, error: 'failed' };
  }
}

export async function clearProductInformationDraft(): Promise<ClearProductInformationDraftResult> {
  const authObject = await auth();

  if (!authObject.userId || !authObject.orgId || authObject.orgRole !== 'org:admin') {
    return { success: false, error: 'unauthorized' };
  }
  if (!(await hasTrustedSession(authObject))) return { success: false, error: 'unauthorized' };

  try {
    await syncSignedInActor({
      userId: authObject.userId,
      orgId: authObject.orgId,
      orgRole: authObject.orgRole
    });

    const result = await db.transaction(async (tx) => {
      const [business, user] = await Promise.all([
        tx.query.businesses.findFirst({ where: eq(businesses.clerkId, authObject.orgId!) }),
        tx.query.users.findFirst({ where: eq(users.clerkId, authObject.userId!) })
      ]);

      if (!business || !user) throw new Error('ACTOR_SYNC_FAILED');

      const verificationCase = await tx.query.verificationCases.findFirst({
        where: and(
          eq(verificationCases.businessId, business.id),
          eq(verificationCases.type, 'product_information')
        )
      });

      if (!verificationCase?.currentSubmissionId) return 'not_found' as const;
      if (verificationCase.status !== 'draft') return 'locked' as const;

      const draft = await tx.query.productInformationSubmissions.findFirst({
        where: and(
          eq(productInformationSubmissions.id, verificationCase.currentSubmissionId),
          eq(productInformationSubmissions.status, 'draft')
        )
      });

      if (!draft) return 'not_found' as const;

      await tx
        .delete(productInformationSubmissions)
        .where(eq(productInformationSubmissions.id, draft.id));
      await tx
        .update(verificationCases)
        .set({
          currentSubmissionId: null,
          status: 'draft',
          updatedAt: new Date()
        })
        .where(eq(verificationCases.id, verificationCase.id));
      await tx.insert(verificationCaseEvents).values({
        verificationCaseId: verificationCase.id,
        actorUserId: user.id,
        event: 'draft_cleared'
      });

      return 'cleared' as const;
    });

    return result === 'cleared' ? { success: true } : { success: false, error: result };
  } catch {
    return { success: false, error: 'failed' };
  }
}
