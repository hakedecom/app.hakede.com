'use server';

import 'server-only';

import { auth, clerkClient } from '@clerk/nextjs/server';
import { onboardingSchema, type OnboardingSchemaValues } from '@/features/auth/schemas/onboarding';
import {
  upsertBusinessMembershipRecord,
  upsertBusinessRecord,
  upsertUserRecord
} from '@/lib/db/sync';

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
  const client = await clerkClient();
  const memberships = await client.users.getOrganizationMembershipList({
    userId: authObject.userId,
    limit: 1
  });

  if (memberships.data.length > 0) {
    return {
      organizationId: memberships.data[0]?.organization.id
    };
  }

  await client.users.updateUser(authObject.userId, {
    firstName: values.firstName,
    lastName: values.lastName
  });

  const organization = await client.organizations.createOrganization({
    name: values.businessName,
    createdBy: authObject.userId
  });

  await Promise.all([
    upsertUserRecord({
      clerkId: authObject.userId,
      referralSource: values.referralSource
    }),
    upsertBusinessRecord({
      clerkId: organization.id,
      websiteUrl: values.websiteUrl,
      productCategory: values.productCategory,
      countryCode: values.countryCode
    }),
    upsertBusinessMembershipRecord({
      clerkUserId: authObject.userId,
      clerkOrgId: organization.id,
      role: 'org:admin'
    })
  ]);

  return {
    organizationId: organization.id
  };
}
