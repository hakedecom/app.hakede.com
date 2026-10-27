import 'server-only';

import AppSidebar from '@/components/layout/app-sidebar';
import Header from '@/components/layout/header';
import { OnboardingGate } from '@/features/auth/components/onboarding-gate';
import { getOrganizationMemberships } from '@/features/auth/server/organization-memberships';
import { getUserNotifications } from '@/features/notifications/server';
import type { UserNotification } from '@/features/notifications/types';
import { internalApiRequest, isInternalApiUnavailableResponse } from '@/lib/internal-api';
import { shouldShowVerificationNavigation } from '@/features/verification/navigation';
import type { OrgSwitcherMembership } from '@/components/org-switcher';
import { cache } from 'react';
import { isInternalApiUnavailableError } from '@/lib/internal-api';
import { INTERNAL_API_UNAVAILABLE } from '@/lib/internal-api-error';

function isExpectedUnauthorized(error: unknown) {
  return (
    error instanceof Error &&
    (/HTTP (401|403)\b/.test(error.message) ||
      /failed with (401|403)\b/i.test(error.message) ||
      error.message === 'Unauthorized')
  );
}

const loadMemberships = cache(async (clerkUserId: string): Promise<OrgSwitcherMembership[]> => {
  try {
    return await getOrganizationMemberships(clerkUserId);
  } catch (error) {
    if (isInternalApiUnavailableError(error)) throw error;
    if (!isExpectedUnauthorized(error)) {
      console.error('Failed to fetch Clerk organization memberships', error);
    }
    return [];
  }
});

async function loadNotifications(clerkUserId: string): Promise<{
  notifications: UserNotification[];
  unreadCount: number;
}> {
  try {
    return await getUserNotifications(clerkUserId, 5);
  } catch (error) {
    if (isInternalApiUnavailableError(error)) throw error;
    if (!isExpectedUnauthorized(error)) {
      console.error('Failed to load user notifications', error);
    }
    return { notifications: [], unreadCount: 0 };
  }
}

export const loadVerificationNavigationState = cache(async () => {
  try {
    const response = await internalApiRequest('/dashboard/context');
    if (isInternalApiUnavailableResponse(response)) {
      throw new Error(INTERNAL_API_UNAVAILABLE);
    }
    if (!response.ok) return true;
    const context = (await response.json()) as {
      business?: { business_type?: string | null } | null;
      verification_cases?: Array<{ type: string | null; status: string | null }>;
    };

    return shouldShowVerificationNavigation(
      context.business?.business_type ?? null,
      context.verification_cases ?? []
    );
  } catch (error) {
    if (isInternalApiUnavailableError(error)) throw error;
    console.error('Failed to load verification navigation state', error);
    return true;
  }
});

export async function DashboardHeader({ clerkUserId }: { clerkUserId: string }) {
  const notificationState = await loadNotifications(clerkUserId);
  return (
    <Header
      initialNotifications={notificationState.notifications}
      initialUnreadCount={notificationState.unreadCount}
    />
  );
}

export async function DashboardSidebar({
  clerkUserId,
  currentOrgId,
  showVerificationLink,
  showElementsNav
}: {
  clerkUserId: string;
  currentOrgId: string | null;
  showVerificationLink: boolean;
  showElementsNav: boolean;
}) {
  const organizationMemberships = await loadMemberships(clerkUserId);

  return (
    <AppSidebar
      organizationMemberships={organizationMemberships}
      currentOrgId={currentOrgId}
      showVerificationLink={showVerificationLink}
      showElementsNav={showElementsNav}
    />
  );
}

export async function DashboardOnboarding({
  clerkUserId,
  currentOrgId
}: {
  clerkUserId: string;
  currentOrgId: string | null;
}) {
  const memberships = await loadMemberships(clerkUserId);
  const shouldRequireOnboarding = !currentOrgId && memberships.length === 0;
  return shouldRequireOnboarding ? <OnboardingGate forceOpen /> : null;
}
