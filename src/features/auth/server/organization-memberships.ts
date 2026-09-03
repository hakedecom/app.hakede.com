import 'server-only';

import { unstable_cache } from 'next/cache';
import type { OrgSwitcherMembership } from '@/components/org-switcher';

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
      cache: 'force-cache'
    }
  );

  if (!response.ok) {
    throw new Error(`Clerk membership request failed with ${response.status}`);
  }

  const result = (await response.json()) as ClerkMembershipResponse;

  return result.data.map((membership) => ({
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

// The Clerk SDK reads request headers internally and cannot run in unstable_cache.
// This direct Backend API call is keyed by the authenticated Clerk user ID only.
const getCachedOrganizationMemberships = unstable_cache(
  fetchOrganizationMemberships,
  ['organization-memberships'],
  { revalidate: 60 }
);

export function getOrganizationMemberships(clerkUserId: string) {
  return getCachedOrganizationMemberships(clerkUserId);
}
