'use server';

import { auth } from '@clerk/nextjs/server';
import {
  consumeLocalTotpRecoveryCode,
  getLocalTotpGateState,
  sanitizeDashboardReturnTo,
  verifyLocalTotpForSession
} from '@/features/security/local-totp';
import { reportServerError } from '@/lib/error-reporting';

export async function verifyLocalTotpChallenge(input: {
  method: 'totp' | 'recovery';
  value: string;
  returnTo?: string;
}) {
  const { userId, sessionId } = await auth();
  if (!userId || !sessionId) return { ok: false as const, code: 'UNAUTHORIZED' as const };

  try {
    const gate = await getLocalTotpGateState({
      clerkUserId: userId,
      sessionId
    });
    if (!gate.required) {
      return {
        ok: true as const,
        redirectTo: sanitizeDashboardReturnTo(input.returnTo)
      };
    }

    const result =
      input.method === 'totp'
        ? await verifyLocalTotpForSession({
            clerkUserId: userId,
            sessionId,
            token: input.value
          })
        : await consumeLocalTotpRecoveryCode({
            clerkUserId: userId,
            sessionId,
            recoveryCode: input.value
          });

    if (!result.ok) {
      return {
        ok: false as const,
        code: result.code,
        retryAfterSeconds: result.retryAfterSeconds
      };
    }

    return {
      ok: true as const,
      redirectTo: sanitizeDashboardReturnTo(input.returnTo)
    };
  } catch (error) {
    reportServerError(error, 'auth.totp.verify');
    return { ok: false as const, code: 'UNKNOWN' as const };
  }
}
