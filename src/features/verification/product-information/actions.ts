'use server';

import 'server-only';

import { auth } from '@clerk/nextjs/server';
import { assertSessionSecurity, getDeviceGrantCookieName } from '@/features/security/server';
import { internalApiRequest } from '@/lib/internal-api';
import { cookies, headers } from 'next/headers';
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

async function trustedAdmin() {
  const authObject = await auth();
  if (!authObject.userId || !authObject.orgId || authObject.orgRole !== 'org:admin') return false;
  if (!authObject.sessionId) return false;
  const [cookieStore, requestHeaders] = await Promise.all([cookies(), headers()]);
  return assertSessionSecurity({
    clerkUserId: authObject.userId,
    sessionId: authObject.sessionId,
    deviceGrant: cookieStore.get(getDeviceGrantCookieName())?.value,
    headers: requestHeaders
  });
}

function mapVerificationError(status: number): 'unauthorized' | 'invalid' | 'locked' | 'failed' {
  if (status === 401 || status === 403) return 'unauthorized';
  if (status === 409) return 'locked';
  if (status === 422) return 'invalid';
  return 'failed';
}

export async function saveProductInformationDraft(
  input: ProductInformationDraft,
  policyAccepted = false
): Promise<SaveProductInformationDraftResult> {
  if (!(await trustedAdmin())) return { success: false, error: 'unauthorized' };
  const parsed = productInformationDraftSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: 'invalid' };
  try {
    const response = await internalApiRequest('/verification/product-information/draft', {
      method: 'POST',
      body: JSON.stringify({ ...parsed.data, policyAccepted })
    });
    if (!response.ok) return { success: false, error: mapVerificationError(response.status) };
    const result = (await response.json()) as { saved_at?: string };
    return {
      success: true,
      draft: parsed.data,
      savedAt: result.saved_at ?? new Date().toISOString()
    };
  } catch {
    return { success: false, error: 'failed' };
  }
}

export async function submitProductInformation(
  input: ProductInformationDraft,
  policyAccepted: boolean
): Promise<SubmitProductInformationResult> {
  if (!(await trustedAdmin())) return { success: false, error: 'unauthorized' };
  const parsed = productInformationSubmissionSchema.safeParse({ ...input, policyAccepted });
  if (!parsed.success) return { success: false, error: 'invalid' };
  try {
    const response = await internalApiRequest('/verification/product-information/submit', {
      method: 'POST',
      body: JSON.stringify(parsed.data)
    });
    return response.ok
      ? { success: true }
      : { success: false, error: mapVerificationError(response.status) };
  } catch {
    return { success: false, error: 'failed' };
  }
}

export async function clearProductInformationDraft(): Promise<ClearProductInformationDraftResult> {
  if (!(await trustedAdmin())) return { success: false, error: 'unauthorized' };
  try {
    const response = await internalApiRequest('/verification/product-information/draft', {
      method: 'DELETE'
    });
    if (response.ok) return { success: true };
    if (response.status === 404) return { success: false, error: 'not_found' };
    if (response.status === 409) return { success: false, error: 'locked' };
    return { success: false, error: 'failed' };
  } catch {
    return { success: false, error: 'failed' };
  }
}
