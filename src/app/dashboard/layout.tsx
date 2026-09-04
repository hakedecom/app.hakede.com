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
  getDeviceGrantCookieName,
  isSessionGuardEnabled,
  parseDeviceGrant
} from '@/features/security/server';
import type { UserNotification } from '@/features/notifications/types';
import { db } from '@/lib/db';
import { businesses, verificationCases } from '@/lib/db/schema';
import { auth } from '@clerk/nextjs/server';
import { eq } from 'drizzle-orm';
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

async function loadNotificationState(clerkUserId: string | null | undefined) {
  if (!clerkUserId) {
    return { notifications: [] as UserNotification[], unreadCount: 0 };
  }

  try {
    return await getUserNotifications(clerkUserId, 5);
  } catch (error) {
    // Notifications must never block the rest of the dashboard.
    console.error('Failed to load user notifications', error);
    return { notifications: [] as UserNotification[], unreadCount: 0 };
  }
}

async function loadVerificationNavigationState(clerkOrgId: string | null | undefined) {
  if (!clerkOrgId) return true;

  try {
    const verificationNavigationRows = await db
      .select({
        businessType: businesses.businessType,
        type: verificationCases.type,
        status: verificationCases.status
      })
      .from(businesses)
      .leftJoin(verificationCases, eq(verificationCases.businessId, businesses.id))
      .where(eq(businesses.clerkId, clerkOrgId));

    return shouldShowVerificationNavigation(
      verificationNavigationRows[0]?.businessType ?? null,
      verificationNavigationRows.map(({ type, status }) => ({ type, status }))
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
    console.error('Failed to fetch Clerk organization memberships', error);
    return [];
  }
}

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const authObject = await auth.protect();

  const [cookieStore, requestHeaders, { t }] = await Promise.all([
    cookies(),
    headers(),
    getServerI18n()
  ]);
  const sidebarStateCookie = cookieStore.get('sidebar_state')?.value;
  const defaultOpen = sidebarStateCookie ? sidebarStateCookie === 'true' : true;
  const sessionGuardEnabled = isSessionGuardEnabled();
  const deviceGrant =
    sessionGuardEnabled && authObject.sessionId
      ? parseDeviceGrant(cookieStore.get(getDeviceGrantCookieName())?.value, authObject.sessionId)
      : null;

  if (sessionGuardEnabled && !deviceGrant) {
    redirect('/security/device-check?returnTo=/dashboard/overview');
  }
  const [notificationState, showVerificationLink, organizationMemberships] = await Promise.all([
    loadNotificationState(authObject.userId),
    loadVerificationNavigationState(authObject.orgId),
    loadOrganizationMemberships(authObject.userId)
  ]);
  const shouldRequireOnboarding = organizationMemberships.length === 0;

  if (process.env.NODE_ENV === 'development') {
    console.info('[DashboardLayout] organization state', {
      activeOrganizationId: authObject.orgId ?? null,
      membershipCount: organizationMemberships.length
    });
    console.info('[DashboardLayout] request source', {
      isReactServerComponentRequest: requestHeaders.get('rsc') === '1',
      // Request headers describe router-driven refreshes without exposing session cookies.
      nextRouterStateTree: requestHeaders.get('next-router-state-tree') !== null,
      referer: requestHeaders.get('referer') ?? null
    });
  }

  return (
    <KBar>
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
