import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { unstable_noStore as noStore } from 'next/cache';
import { cookies, headers } from 'next/headers';
import { LocalTotpGate } from '@/features/auth/components/local-totp-gate';
import { getLocalTotpGateState, sanitizeDashboardReturnTo } from '@/features/security/local-totp';
import {
  getDeviceGrantCookieName,
  getSessionSecurityGate,
  isSessionGuardEnabled
} from '@/features/security/server';

type LocalTotpChallengePageProps = {
  method: 'totp' | 'recovery';
  returnTo: string | undefined;
};

export async function LocalTotpChallengePage({ method, returnTo }: LocalTotpChallengePageProps) {
  noStore();
  const { userId, sessionId } = await auth.protect();
  const target = sanitizeDashboardReturnTo(returnTo);
  const challengePath = method === 'totp' ? '/2fa' : '/2fa/backup';

  if (!sessionId) redirect('/auth/sign-in');

  const [cookieStore, requestHeaders] = await Promise.all([cookies(), headers()]);
  if (isSessionGuardEnabled()) {
    const gate = await getSessionSecurityGate({
      clerkUserId: userId,
      sessionId,
      deviceGrant: cookieStore.get(getDeviceGrantCookieName())?.value,
      headers: requestHeaders
    });

    if (!gate.allowed && gate.reason === 'device') {
      redirect(
        `/security/device-check?returnTo=${encodeURIComponent(`${challengePath}?returnTo=${target}`)}`
      );
    }

    if (!gate.allowed && gate.reason === 'revoked') redirect('/auth/session-revoked');
  }

  const totpGate = await getLocalTotpGateState({ clerkUserId: userId, sessionId });
  if (!totpGate.required || totpGate.verified) redirect(target);

  return <LocalTotpGate returnTo={target} method={method} />;
}
