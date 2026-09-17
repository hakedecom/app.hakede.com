'use server';

import 'server-only';

import { auth } from '@clerk/nextjs/server';
import { assertSessionSecurity, getDeviceGrantCookieName } from '@/features/security/server';
import { internalApiRequest } from '@/lib/internal-api';
import { bankVerificationSubmissionSchema, type BankVerificationDraft } from './schema';
import { cookies, headers } from 'next/headers';

export type SubmitBankVerificationResult =
  | { success: true }
  | {
      success: false;
      error: 'unauthorized' | 'invalid' | 'locked' | 'prerequisite' | 'failed';
      fields?: string[];
    };

export async function submitBankVerification(
  input: BankVerificationDraft
): Promise<SubmitBankVerificationResult> {
  const authObject = await auth();
  if (!authObject.userId || !authObject.orgId || authObject.orgRole !== 'org:admin') {
    return { success: false, error: 'unauthorized' };
  }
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
  if (!parsed.success) {
    console.warn(
      '[BankVerification] validation failed:',
      parsed.error.issues.map((issue) => issue.path.join('.'))
    );
    return {
      success: false,
      error: 'invalid',
      fields: parsed.error.issues.map((issue) => issue.path.join('.'))
    };
  }

  try {
    const response = await internalApiRequest('/verification/bank/submit', {
      method: 'POST',
      body: JSON.stringify(parsed.data)
    });
    if (response.ok) return { success: true };
    if (response.status === 401 || response.status === 403) {
      return { success: false, error: 'unauthorized' };
    }
    if (response.status === 409) {
      const body = (await response.json().catch(() => null)) as { message?: string } | null;
      return {
        success: false,
        error: body?.message?.includes('prerequisite') ? 'prerequisite' : 'locked'
      };
    }
    return { success: false, error: 'failed' };
  } catch {
    return { success: false, error: 'failed' };
  }
}
