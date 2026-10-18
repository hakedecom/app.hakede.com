import 'server-only';

import QRCode from 'qrcode';
import {
  internalApiRequestUnsafe as internalApiRequest,
  isInternalApiUnavailableResponse
} from '@/lib/internal-api';
import { INTERNAL_API_UNAVAILABLE } from '@/lib/internal-api-error';
import { sanitizeDashboardReturnTo } from './dashboard-return-to';
export { sanitizeDashboardReturnTo };

export type LocalTotpStatus = {
  enabled: boolean;
  pending: boolean;
  pendingExpiresAt: string | null;
};

export type LocalTotpGateState = {
  required: boolean;
  verified: boolean;
  factorVersion: number | null;
};

type TotpFailure = {
  ok: false;
  code: 'INVALID' | 'RATE_LIMITED' | 'UNAVAILABLE';
  retryAfterSeconds?: number;
};
type TotpResult = { ok: true } | TotpFailure;

function failedResult(response: Response): TotpFailure {
  return {
    ok: false,
    code:
      response.status === 429
        ? 'RATE_LIMITED'
        : response.status === 422
          ? 'INVALID'
          : 'UNAVAILABLE',
    retryAfterSeconds:
      response.status === 429 ? Number(response.headers.get('retry-after') ?? 60) : undefined
  };
}

export async function getLocalTotpStatus(_clerkUserId: string): Promise<LocalTotpStatus> {
  const response = await internalApiRequest('/security/totp/status');
  if (!response.ok) return { enabled: false, pending: false, pendingExpiresAt: null };
  return (await response.json()) as LocalTotpStatus;
}

export async function getLocalTotpGateState(_input: {
  clerkUserId: string;
  sessionId: string;
}): Promise<LocalTotpGateState> {
  const response = await internalApiRequest('/security/totp/gate');
  if (isInternalApiUnavailableResponse(response)) {
    throw new Error(INTERNAL_API_UNAVAILABLE);
  }
  if (response.status === 401) {
    throw new Error('SESSION_EXPIRED');
  }
  if (!response.ok) {
    throw new Error('TOTP_GATE_UNAVAILABLE');
  }
  return (await response.json()) as LocalTotpGateState;
}

export async function beginLocalTotpEnrollment(input: {
  clerkUserId: string;
  accountName: string;
}) {
  const response = await internalApiRequest('/security/totp/enroll', {
    method: 'POST',
    body: JSON.stringify({ accountName: input.accountName })
  });
  if (!response.ok) throw new Error('TOTP_ENROLLMENT_UNAVAILABLE');
  const setup = (await response.json()) as {
    secret: string;
    otpauthUri: string;
    expiresAt: string;
  };
  return {
    ...setup,
    qrCodeDataUrl: await QRCode.toDataURL(setup.otpauthUri, {
      errorCorrectionLevel: 'M',
      margin: 1,
      width: 256
    })
  };
}

export async function confirmLocalTotpEnrollment(input: {
  clerkUserId: string;
  sessionId: string;
  token: string;
}): Promise<
  | { ok: true; recoveryCodes: string[] }
  | { ok: false; code: 'INVALID' | 'RATE_LIMITED' | 'UNAVAILABLE'; retryAfterSeconds?: number }
> {
  const response = await internalApiRequest('/security/totp/confirm', {
    method: 'POST',
    body: JSON.stringify({ token: input.token })
  });
  if (!response.ok) return failedResult(response);
  return (await response.json()) as { ok: true; recoveryCodes: string[] };
}

export async function verifyLocalTotpForSession(input: {
  clerkUserId: string;
  sessionId: string;
  token: string;
}): Promise<TotpResult> {
  const response = await internalApiRequest('/security/totp/verify', {
    method: 'POST',
    body: JSON.stringify({ token: input.token })
  });
  return response.ok ? { ok: true } : failedResult(response);
}

export async function consumeLocalTotpRecoveryCode(input: {
  clerkUserId: string;
  sessionId: string;
  recoveryCode: string;
}): Promise<TotpResult> {
  const response = await internalApiRequest('/security/totp/recovery', {
    method: 'POST',
    body: JSON.stringify({ code: input.recoveryCode })
  });
  return response.ok ? { ok: true } : failedResult(response);
}
