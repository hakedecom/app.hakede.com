'use server';

import 'server-only';

import { auth } from '@clerk/nextjs/server';
import { onboardingSchema, type OnboardingSchemaValues } from '@/features/auth/schemas/onboarding';
import { internalApiRequest } from '@/lib/internal-api';

export interface CompleteOnboardingResult {
  error?: string;
  fieldErrors?: Partial<Record<keyof OnboardingSchemaValues, string>>;
  organizationId?: string;
}

export async function completeOnboarding(
  input: OnboardingSchemaValues
): Promise<CompleteOnboardingResult> {
  const authObject = await auth();

  if (!authObject.userId) {
    return {
      error: 'Unauthorized'
    };
  }

  const parsed = onboardingSchema.safeParse(input);

  if (!parsed.success) {
    const flattened = parsed.error.flatten().fieldErrors;

    return {
      error: 'Invalid form data',
      fieldErrors: {
        firstName: flattened.firstName?.[0],
        lastName: flattened.lastName?.[0],
        businessName: flattened.businessName?.[0],
        websiteUrl: flattened.websiteUrl?.[0],
        productCategory: flattened.productCategory?.[0],
        countryCode: flattened.countryCode?.[0],
        referralSource: flattened.referralSource?.[0],
        acceptedLegal: flattened.acceptedLegal?.[0]
      }
    };
  }

  const values = parsed.data;
  const response = await internalApiRequest('/onboarding', {
    method: 'POST',
    body: JSON.stringify(values)
  });
  if (!response.ok) {
    return {
      error: response.status === 422 ? 'Invalid form data' : 'Could not complete onboarding'
    };
  }
  const result = (await response.json()) as { organization_id?: string };
  return { organizationId: result.organization_id };
}
