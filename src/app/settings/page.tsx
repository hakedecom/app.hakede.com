import { getLocalTotpGateState } from '@/features/security/local-totp';
import { DeviceGrantRefresher } from '@/features/security/components/device-grant-refresher';
import {
  getDeviceGrantCookieName,
  getSessionSecurityGate,
  isDeviceGrantEnvelopeValid,
  isSessionGuardEnabled,
  parseDeviceGrant,
  revokeCurrentSession
} from '@/features/security/server';
import { auth } from '@clerk/nextjs/server';
import type { Metadata } from 'next';
import { unstable_noStore as noStore } from 'next/cache';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import SettingsData from './settings-data';

export const metadata: Metadata = {
  title: 'Hakede | Settings',
  robots: {
    index: false,
    follow: false
  }
};

export default async function SettingsPage() {
  noStore();
  const authObject = await auth.protect();

  if (authObject.sessionId) {
    const [cookieStore, requestHeaders] = await Promise.all([cookies(), headers()]);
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
        redirect('/security/device-check?returnTo=/settings');
      }
      await revokeCurrentSession(authObject.sessionId);
      redirect('/auth/session-revoked');
    }

    if (!gate.allowed && gate.reason === 'totp') {
      redirect('/2fa?returnTo=/dashboard/overview');
    }

    if (!gate.allowed && gate.reason === 'revoked') {
      redirect('/auth/session-revoked');
    }

    const localTotpGate = await getLocalTotpGateState({
      clerkUserId: authObject.userId,
      sessionId: authObject.sessionId
    });
    if (localTotpGate.required && !localTotpGate.verified) {
      redirect('/2fa?returnTo=/settings');
    }
  }

  return (
    <>
      {isSessionGuardEnabled() ? <DeviceGrantRefresher /> : null}
      <Suspense fallback={<SettingsSkeleton />}>
        <SettingsData
          userId={authObject.userId}
          organizationId={authObject.orgId ?? null}
          canManageBusiness={authObject.orgRole === 'org:admin'}
        />
      </Suspense>
    </>
  );
}

function SettingsSkeleton() {
  return (
    <div className='flex flex-1 flex-col gap-4 p-4 md:p-6'>
      <div className='bg-muted h-9 w-56 animate-pulse rounded-md' />
      <div className='bg-muted h-48 w-full animate-pulse rounded-xl' />
      <div className='bg-muted h-48 w-full animate-pulse rounded-xl' />
    </div>
  );
}
