import KBar from '@/components/kbar';
import Header from '@/components/layout/header';
import { InfoSidebar } from '@/components/layout/info-sidebar';
import { InfobarProvider } from '@/components/ui/infobar';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { getServerI18n } from '@/i18n/server';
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
import { auth } from '@clerk/nextjs/server';
import { DashboardHeader, DashboardOnboarding, DashboardSidebar } from './dashboard-data';
import type { Metadata } from 'next';
import { Suspense } from 'react';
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
        <Suspense fallback={<DashboardSidebarFallback />}>
          <DashboardSidebar
            clerkUserId={authObject.userId}
            currentOrgId={authObject.orgId ?? null}
          />
        </Suspense>
        <SidebarInset id='main-content' tabIndex={-1} className='scroll-mt-16'>
          <Suspense fallback={<HeaderFallback />}>
            <DashboardHeader clerkUserId={authObject.userId} />
          </Suspense>
          <InfobarProvider defaultOpen={false}>
            <Suspense fallback={null}>
              <DashboardOnboarding
                clerkUserId={authObject.userId}
                currentOrgId={authObject.orgId ?? null}
              />
            </Suspense>
            {children}
            <InfoSidebar side='right' />
          </InfobarProvider>
        </SidebarInset>
      </SidebarProvider>
    </KBar>
  );
}

function HeaderFallback() {
  return <Header initialNotifications={[]} initialUnreadCount={0} />;
}

function DashboardSidebarFallback() {
  return (
    <div className='bg-sidebar text-sidebar-foreground hidden h-svh w-[--sidebar-width] flex-col md:flex'>
      <div className='p-4'>
        <div className='bg-sidebar-accent h-10 animate-pulse rounded-lg' />
      </div>
      <div className='space-y-3 p-4'>
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className='bg-sidebar-accent h-8 animate-pulse rounded-md' />
        ))}
      </div>
    </div>
  );
}
