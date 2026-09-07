import 'server-only';

import type { OrgSwitcherMembership } from '@/components/org-switcher';
import { db } from '@/lib/db';
import { businessBrands } from '@/lib/db/schema';
import { isNotNull } from 'drizzle-orm';

const CLERK_API_URL = 'https://api.clerk.com/v1';

type ClerkMembershipResponse = {
  data: Array<{
    id: string;
    role: string | null;
    organization: {
      id: string;
      name: string;
      image_url: string | null;
      has_image: boolean;
    };
  }>;
};

async function fetchOrganizationMemberships(clerkUserId: string): Promise<OrgSwitcherMembership[]> {
  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey) throw new Error('CLERK_SECRET_KEY is not configured');

  const response = await fetch(
    `${CLERK_API_URL}/users/${encodeURIComponent(clerkUserId)}/organization_memberships?limit=100`,
    {
      headers: {
        Authorization: `Bearer ${secretKey}`
      },
      // Membership changes must be visible immediately after onboarding and org switching.
      cache: 'no-store'
    }
  );

  if (!response.ok) {
    throw new Error(`Clerk membership request failed with ${response.status}`);
  }

  const result = (await response.json()) as ClerkMembershipResponse;

  const brandOrganizations = await db.query.businessBrands.findMany({
    columns: { clerkOrgId: true },
    where: isNotNull(businessBrands.clerkOrgId)
  });
  const brandOrganizationIds = new Set(
    brandOrganizations.flatMap((brand) => (brand.clerkOrgId ? [brand.clerkOrgId] : []))
  );

  return result.data
    .filter((membership) => !brandOrganizationIds.has(membership.organization.id))
    .map((membership) => ({
      id: membership.id,
      role: membership.role,
      organization: {
        id: membership.organization.id,
        name: membership.organization.name,
        imageUrl: membership.organization.image_url,
        hasImage: membership.organization.has_image
      }
    }));
}

export function getOrganizationMemberships(clerkUserId: string) {
  return fetchOrganizationMemberships(clerkUserId);
}
