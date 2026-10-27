import KBar from '@/components/kbar';
import { Icons } from '@/components/icons';
import { InternalApiOffline } from '@/components/internal-api-offline';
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
import {
  DashboardHeader,
  DashboardOnboarding,
  DashboardSidebar,
  loadVerificationNavigationState
} from './dashboard/dashboard-data';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { cookies, headers } from 'next/headers';
import { isInternalApiUnavailableError } from '@/lib/internal-api';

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
  const showElementsNav = cookieStore.get('hakede_show_elements_nav')?.value !== '0';
  const deviceGrant = cookieStore.get(getDeviceGrantCookieName())?.value;

  // A new session must complete TOTP before it can enroll a browser device.
  // Device enrollment is step-up protected by the internal API.
  let localTotpGate;
  try {
    localTotpGate = await getLocalTotpGateState({
      clerkUserId: authObject.userId,
      sessionId: authObject.sessionId
    });
  } catch (error) {
    if (isInternalApiUnavailableError(error)) return <InternalApiOffline />;
    if (
      error instanceof Error &&
      (error.message === 'SESSION_EXPIRED' || error.message === 'Unauthorized')
    ) {
      redirect(`/auth/sign-in?returnTo=${encodeURIComponent(requestedDashboardPath)}`);
    }
    throw error;
  }
  if (localTotpGate.required && !localTotpGate.verified) {
    redirect(`/2fa?returnTo=${encodeURIComponent(requestedDashboardPath)}`);
  }

  let gate;
  try {
    gate = await getSessionSecurityGate({
      clerkUserId: authObject.userId,
      sessionId: authObject.sessionId,
      deviceGrant,
      headers: requestHeaders
    });
  } catch (error) {
    if (isInternalApiUnavailableError(error)) return <InternalApiOffline />;
    throw error;
  }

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

  return (
    <KBar messages={messages} showElementsNav={showElementsNav}>
      {sessionGuardEnabled ? <DeviceGrantRefresher /> : null}
      <DashboardShell
        defaultOpen={defaultOpen}
        clerkUserId={authObject.userId}
        currentOrgId={authObject.orgId ?? null}
        skipToContent={t('meta.skipToContent')}
        verificationTitle={t('verificationBanner.title')}
        verificationDescription={t('verificationBanner.description')}
        verificationAction={t('verificationBanner.action')}
        showElementsNav={showElementsNav}
      >
        {children}
      </DashboardShell>
    </KBar>
  );
}

async function DashboardShell({
  children,
  defaultOpen,
  clerkUserId,
  currentOrgId,
  skipToContent,
  verificationTitle,
  verificationDescription,
  verificationAction,
  showElementsNav
}: {
  children: React.ReactNode;
  defaultOpen: boolean;
  clerkUserId: string;
  currentOrgId: string | null;
  skipToContent: string;
  verificationTitle: string;
  verificationDescription: string;
  verificationAction: string;
  showElementsNav: boolean;
}) {
  let showVerificationBanner, header, sidebar;
  try {
    [showVerificationBanner, header] = await Promise.all([
      loadVerificationNavigationState(),
      DashboardHeader({ clerkUserId })
    ]);
    sidebar = await DashboardSidebar({
      clerkUserId,
      currentOrgId,
      showVerificationLink: showVerificationBanner,
      showElementsNav
    });
  } catch (error) {
    if (isInternalApiUnavailableError(error)) return <InternalApiOffline />;
    throw error;
  }

  return (
    <div className='dashboard-enter'>
      {showVerificationBanner ? (
        <div className='bg-destructive border-destructive sticky top-0 z-30 flex h-9 items-center gap-2 border-t px-4 text-xs text-white'>
          <Icons.info className='size-4 shrink-0' aria-hidden />
          <p className='min-w-0 flex-1 truncate'>
            <strong className='font-semibold'>{verificationTitle}</strong>{' '}
            <span>{verificationDescription}</span>
          </p>
          <Link
            href='/dashboard/verification'
            className='shrink-0 font-medium underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
          >
            {verificationAction}
          </Link>
        </div>
      ) : null}
      <SidebarProvider
        defaultOpen={defaultOpen}
        style={
          {
            '--sidebar-top': showVerificationBanner ? '2.25rem' : '0px'
          } as React.CSSProperties
        }
        className={showVerificationBanner ? 'min-h-[calc(100svh-2.25rem)]' : undefined}
      >
        <a
          href='#main-content'
          className='bg-background ring-ring sr-only rounded-md px-3 py-2 text-sm font-medium shadow focus:not-sr-only focus:absolute focus:top-2 focus:start-2 focus:z-50 focus:ring-2'
        >
          {skipToContent}
        </a>
        {sidebar}
        <SidebarInset id='main-content' tabIndex={-1} className='scroll-mt-16'>
          {header}
          <InfobarProvider defaultOpen={false}>
            <Suspense fallback={null}>
              <DashboardOnboarding clerkUserId={clerkUserId} currentOrgId={currentOrgId} />
            </Suspense>
            {children}
            <InfoSidebar side='right' />
          </InfobarProvider>
        </SidebarInset>
      </SidebarProvider>
    </div>
  );
}
