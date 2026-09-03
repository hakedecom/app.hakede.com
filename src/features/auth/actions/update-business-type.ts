'use server';

import 'server-only';

import { auth } from '@clerk/nextjs/server';
import {
  businessTypeValues,
  type BusinessType
} from '@/features/auth/constants/onboarding-options';
import { eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { businesses, verificationCases } from '@/lib/db/schema';
import { upsertBusinessRecord } from '@/lib/db/sync';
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

  const business = await db.query.businesses.findFirst({
    where: eq(businesses.clerkId, authObject.orgId)
  });

  if (business?.businessType) {
    const cases = await db.query.verificationCases.findMany({
      where: eq(verificationCases.businessId, business.id)
    });
    if (
      cases.some(
        (verificationCase) =>
          verificationCase.status === 'pending' || verificationCase.status === 'approved'
      )
    )
      return { error: 'Verification started' };
  }

  await upsertBusinessRecord({
    clerkId: authObject.orgId,
    businessType: parsed.data.businessType
  });

  return {
    businessType: parsed.data.businessType
  };
}
