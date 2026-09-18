import AccountSettingsPage from '@/features/settings/components/account-settings-page';
import { getLocalTotpGateState, getLocalTotpStatus } from '@/features/security/local-totp';
import { getBusinessCheckoutSettings } from '@/features/settings/business-settings';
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
import { internalApiRequest } from '@/lib/internal-api';
import type { Metadata } from 'next';
import { unstable_noStore as noStore } from 'next/cache';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';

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

  const [meResponse, totpState, businessSettings] = await Promise.all([
    internalApiRequest('/me'),
    getLocalTotpStatus(authObject.userId),
    getBusinessCheckoutSettings(authObject.orgId ?? null)
  ]);

  if (!meResponse.ok) throw new Error(`Could not load user profile (HTTP ${meResponse.status})`);
  const me = (await meResponse.json()) as { phone_number?: string | null };

  return (
    <>
      {isSessionGuardEnabled() ? <DeviceGrantRefresher /> : null}
      <AccountSettingsPage
        initialPhoneNumber={me.phone_number ?? null}
        localTotpEnabled={totpState.enabled}
        businessSettings={businessSettings}
        canManageBusiness={authObject.orgRole === 'org:admin'}
      />
    </>
  );
}
