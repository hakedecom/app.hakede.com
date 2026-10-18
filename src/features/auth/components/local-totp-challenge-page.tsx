import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { unstable_noStore as noStore } from 'next/cache';
import { LocalTotpGate } from '@/features/auth/components/local-totp-gate';
import { getLocalTotpGateState, sanitizeDashboardReturnTo } from '@/features/security/local-totp';

type LocalTotpChallengePageProps = {
  method: 'totp' | 'recovery';
  returnTo: string | undefined;
};

export async function LocalTotpChallengePage({ method, returnTo }: LocalTotpChallengePageProps) {
  noStore();
  const { userId, sessionId } = await auth.protect();
  const target = sanitizeDashboardReturnTo(returnTo);

  if (!sessionId) redirect('/auth/sign-in');

  const totpGate = await getLocalTotpGateState({ clerkUserId: userId, sessionId });
  if (!totpGate.required || totpGate.verified) redirect(target);

  return <LocalTotpGate returnTo={target} method={method} />;
}
