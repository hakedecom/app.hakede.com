'use server';

import 'server-only';

import { auth } from '@clerk/nextjs/server';
import {
  businessTypeValues,
  type BusinessType
} from '@/features/auth/constants/onboarding-options';
import { internalApiRequest } from '@/lib/internal-api';
import { z } from 'zod';

const updateBusinessTypeSchema = z.object({
  businessType: z.enum(businessTypeValues)
});

export interface UpdateBusinessTypeResult {
  error?: string;
  businessType?: BusinessType;
}

export async function updateBusinessType(input: {
  businessType: BusinessType;
}): Promise<UpdateBusinessTypeResult> {
  const authObject = await auth();

  if (!authObject.userId || !authObject.orgId || authObject.orgRole !== 'org:admin') {
    return {
      error: 'Unauthorized'
    };
  }

  const parsed = updateBusinessTypeSchema.safeParse(input);

  if (!parsed.success) {
    return {
      error: 'Invalid business type'
    };
  }

  const response = await internalApiRequest('/onboarding/business-type', {
    method: 'POST',
    body: JSON.stringify(parsed.data)
  });
  if (!response.ok) {
    return {
      error: response.status === 409 ? 'Verification started' : 'Could not update business type'
    };
  }
  const result = (await response.json()) as { business_type?: BusinessType };
  return { businessType: result.business_type };
}
