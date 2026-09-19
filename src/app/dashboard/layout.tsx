import KBar from '@/components/kbar';
import AppSidebar from '@/components/layout/app-sidebar';
import Header from '@/components/layout/header';
import type { OrgSwitcherMembership } from '@/components/org-switcher';
import { InfoSidebar } from '@/components/layout/info-sidebar';
import { InfobarProvider } from '@/components/ui/infobar';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { OnboardingGate } from '@/features/auth/components/onboarding-gate';
import { getServerI18n } from '@/i18n/server';
import { shouldShowVerificationNavigation } from '@/features/verification/navigation';
import { getUserNotifications } from '@/features/notifications/server';
import { getOrganizationMemberships } from '@/features/auth/server/organization-memberships';
import { DeviceGrantRefresher } from '@/features/security/components/device-grant-refresher';
import {
  ORIGINAL_PATH_HEADER,
  sanitizeDashboardReturnTo
} from '@/features/security/dashboard-return-to';
import { getLocalTotpGateState } from '@/features/security/local-totp';
import {
  getDeviceGrantCookieName,
  getSessionSecurityGate,
  isDeviceGrantEnvelopeValid,
  isSessionGuardEnabled,
  parseDeviceGrant,
  revokeCurrentSession
} from '@/features/security/server';
import type { UserNotification } from '@/features/notifications/types';
import { internalApiRequest } from '@/lib/internal-api';
import { auth } from '@clerk/nextjs/server';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { cookies, headers } from 'next/headers';

export const metadata: Metadata = {
  title: 'Hakede',
  description: 'Hakede dashboard',
  robots: {
    index: false,
    follow: false
  }
};

function isExpectedUnauthorized(error: unknown) {
  return (
    error instanceof Error &&
    (/HTTP (401|403)\b/.test(error.message) ||
      /failed with (401|403)\b/i.test(error.message) ||
      error.message === 'Unauthorized')
  );
}

async function loadNotificationState(clerkUserId: string | null | undefined) {
  if (!clerkUserId) {
    return { notifications: [] as UserNotification[], unreadCount: 0 };
  }

  try {
    return await getUserNotifications(clerkUserId, 5);
  } catch (error) {
    // Notifications must never block the rest of the dashboard.
    if (!isExpectedUnauthorized(error)) {
      console.error('Failed to load user notifications', error);
    }
    return { notifications: [] as UserNotification[], unreadCount: 0 };
  }
}

async function loadVerificationNavigationState() {
  try {
    const response = await internalApiRequest('/dashboard/context');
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
    // Keep the verification entry available if this optional navigation read fails.
    console.error('Failed to load verification navigation state', error);
    return true;
  }
}

async function loadOrganizationMemberships(
  clerkUserId: string | null | undefined
): Promise<OrgSwitcherMembership[]> {
  if (!clerkUserId) return [];

  try {
    return await getOrganizationMemberships(clerkUserId);
  } catch (error) {
    if (!isExpectedUnauthorized(error)) {
      console.error('Failed to fetch Clerk organization memberships', error);
    }
    return [];
  }
}

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [authObject, cookieStore, requestHeaders, { messages, t }] = await Promise.all([
    auth(),
    cookies(),
    headers(),
    getServerI18n()
  ]);
  const requestedDashboardPath = sanitizeDashboardReturnTo(
    requestHeaders.get(ORIGINAL_PATH_HEADER)
  );

  if (!authObject.userId || !authObject.sessionId) {
    redirect(`/auth/sign-in?returnTo=${encodeURIComponent(requestedDashboardPath)}`);
  }

  const sidebarStateCookie = cookieStore.get('sidebar_state')?.value;
  const defaultOpen = sidebarStateCookie ? sidebarStateCookie === 'true' : true;
  const sessionGuardEnabled = isSessionGuardEnabled();
  const deviceGrant = cookieStore.get(getDeviceGrantCookieName())?.value;

  const gate = await getSessionSecurityGate({
    clerkUserId: authObject.userId,
    sessionId: authObject.sessionId,
    deviceGrant,
    headers: requestHeaders
  });

  if (!gate.allowed && gate.reason === 'device') {
    const grantMatchesSession = Boolean(
      deviceGrant && parseDeviceGrant(deviceGrant, authObject.sessionId)
    );
    if (!deviceGrant || (!grantMatchesSession && isDeviceGrantEnvelopeValid(deviceGrant))) {
      redirect(`/security/device-check?returnTo=${encodeURIComponent(requestedDashboardPath)}`);
    }
    await revokeCurrentSession(authObject.sessionId);
    redirect('/auth/session-revoked');
  }

  if (!gate.allowed && gate.reason === 'totp') {
    redirect(`/2fa?returnTo=${encodeURIComponent(requestedDashboardPath)}`);
  }

  if (!gate.allowed && gate.reason === 'revoked') {
    redirect('/auth/session-revoked');
  }

  // TOTP is an account-level login requirement. It must not depend on the
  // optional device/session guard, which can be disabled in local or simpler
  // deployments.
  const localTotpGate = await getLocalTotpGateState({
    clerkUserId: authObject.userId,
    sessionId: authObject.sessionId
  });
  if (localTotpGate.required && !localTotpGate.verified) {
    redirect(`/2fa?returnTo=${encodeURIComponent(requestedDashboardPath)}`);
  }

  const [notificationState, showVerificationLink, organizationMemberships] = await Promise.all([
    loadNotificationState(authObject.userId),
    loadVerificationNavigationState(),
    loadOrganizationMemberships(authObject.userId)
  ]);
  // Clerk's active organization is authoritative immediately after onboarding.
  // The membership list is still needed for the switcher, but must not reopen
  // onboarding while a newly-created membership is propagating through Clerk.
  const shouldRequireOnboarding = !authObject.orgId && organizationMemberships.length === 0;

  return (
    <KBar messages={messages}>
      {sessionGuardEnabled ? <DeviceGrantRefresher /> : null}
      <SidebarProvider defaultOpen={defaultOpen}>
        <a
          href='#main-content'
          className='bg-background ring-ring sr-only rounded-md px-3 py-2 text-sm font-medium shadow focus:not-sr-only focus:absolute focus:top-2 focus:start-2 focus:z-50 focus:ring-2'
        >
          {t('meta.skipToContent')}
        </a>
        <AppSidebar
          organizationMemberships={organizationMemberships}
          currentOrgId={authObject.orgId ?? null}
          showVerificationLink={showVerificationLink}
        />
        <SidebarInset id='main-content' tabIndex={-1} className='scroll-mt-16'>
          <Header
            initialNotifications={notificationState.notifications}
            initialUnreadCount={notificationState.unreadCount}
          />
          <InfobarProvider defaultOpen={false}>
            {shouldRequireOnboarding ? <OnboardingGate forceOpen /> : null}
            {children}
            <InfoSidebar side='right' />
          </InfobarProvider>
        </SidebarInset>
      </SidebarProvider>
    </KBar>
  );
}
