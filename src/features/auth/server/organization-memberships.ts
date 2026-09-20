import 'server-only';

import type { OrgSwitcherMembership } from '@/components/org-switcher';

async function fetchOrganizationMemberships(clerkUserId: string): Promise<OrgSwitcherMembership[]> {
  const { internalApiRequest } = await import('@/lib/internal-api');
  const response = await internalApiRequest('/organizations/memberships');
  if (response.status === 502) return [];
  if (!response.ok) throw new Error(`Organization memberships failed with ${response.status}`);
  const result = (await response.json()) as { memberships: OrgSwitcherMembership[] };
  return result.memberships;
}

export function getOrganizationMemberships(clerkUserId: string) {
  return fetchOrganizationMemberships(clerkUserId);
}
