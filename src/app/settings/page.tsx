import AccountSettingsPage from '@/features/settings/components/account-settings-page';
import { getLocalTotpStatus } from '@/features/security/local-totp';
import { getBusinessCheckoutSettings } from '@/features/settings/business-settings';
import { DeviceGrantRefresher } from '@/features/security/components/device-grant-refresher';
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import {
  getDeviceGrantCookieName,
  getSessionSecurityGate,
  isSessionGuardEnabled
} from '@/features/security/server';
import { auth } from '@clerk/nextjs/server';
import { eq } from 'drizzle-orm';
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
    const gate = await getSessionSecurityGate({
      clerkUserId: authObject.userId,
      sessionId: authObject.sessionId,
      deviceGrant: cookieStore.get(getDeviceGrantCookieName())?.value,
      headers: requestHeaders
    });

    if (!gate.allowed && gate.reason === 'device') {
      redirect('/security/device-check?returnTo=/settings');
    }

    if (!gate.allowed && gate.reason === 'totp') {
      redirect('/2fa?returnTo=/dashboard/overview');
    }

    if (!gate.allowed && gate.reason === 'revoked') {
      redirect('/auth/session-revoked');
    }
  }

  const [user, totpState, businessSettings] = await Promise.all([
    db.query.users.findFirst({
      columns: { phNumber: true },
      where: eq(users.clerkId, authObject.userId)
    }),
    getLocalTotpStatus(authObject.userId),
    getBusinessCheckoutSettings(authObject.orgId ?? null)
  ]);

  return (
    <>
      {isSessionGuardEnabled() ? <DeviceGrantRefresher /> : null}
      <AccountSettingsPage
        initialPhoneNumber={user?.phNumber ?? null}
        localTotpEnabled={totpState.enabled}
        businessSettings={businessSettings}
        canManageBusiness={authObject.orgRole === 'org:admin'}
      />
    </>
  );
}
