import 'server-only';

import { cookies } from 'next/headers';
import { createHmac, timingSafeEqual } from 'node:crypto';
import {
  internalApiRequestUnsafe as internalApiRequest,
  isInternalApiUnavailableResponse
} from '@/lib/internal-api';
import { INTERNAL_API_UNAVAILABLE } from '@/lib/internal-api-error';

const DEVICE_GRANT_TTL_SECONDS = 10 * 60;
const DEVICE_GRANT_COOKIE =
  process.env.NODE_ENV === 'production' ? '__Host-hakede-device-grant' : 'hakede-device-grant';

type RequestContext = {
  countryCode: string | null;
  autonomousSystemNumber: number | null;
  userAgentHash: string | null;
  ipPrefixHash: string | null;
};

type DeviceGrant = { deviceId: string; sessionHash: string; expiresAt: number };

function getSecret() {
  const secret = process.env.SESSION_GUARD_SECRET;
  return secret && secret.length >= 32 ? secret : null;
}

export function isSessionGuardEnabled() {
  return Boolean(getSecret());
}

function logAuthDebug(event: string, details: Record<string, boolean | number | string>) {
  if (process.env.NODE_ENV === 'development') {
    console.warn(`[AuthDebug] ${event}`, details);
  }
}

function hmac(value: string) {
  const secret = getSecret();
  if (!secret) throw new Error('SESSION_GUARD_SECRET is not configured');
  return createHmac('sha256', secret).update(value).digest('hex');
}

function constantTimeEqual(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function hashSessionId(sessionId: string) {
  return hmac(`session:${sessionId}`);
}

function normalizeCountry(value: string | null) {
  const country = value?.toUpperCase() ?? '';
  return /^[A-Z]{2}$/.test(country) && country !== 'XX' ? country : null;
}

function normalizeUserAgent(value: string | null) {
  const userAgent = value ?? '';
  const browser = userAgent.includes('Edg/')
    ? 'edge'
    : userAgent.includes('Firefox/')
      ? 'firefox'
      : userAgent.includes('Chrome/')
        ? 'chrome'
        : userAgent.includes('Safari/')
          ? 'safari'
          : 'other';
  const operatingSystem = userAgent.includes('Windows')
    ? 'windows'
    : userAgent.includes('Android')
      ? 'android'
      : userAgent.includes('iPhone') || userAgent.includes('iPad')
        ? 'ios'
        : userAgent.includes('Mac OS X')
          ? 'macos'
          : userAgent.includes('Linux')
            ? 'linux'
            : 'other';
  return userAgent ? `${browser}:${operatingSystem}` : null;
}

function trustedProxy(headers: Headers) {
  const configured = process.env.SESSION_GUARD_TRUSTED_PROXY;
  if (configured === 'cloudflare' && headers.has('cf-ray')) return 'cloudflare';
  if (configured === 'vercel' && headers.has('x-vercel-id')) return 'vercel';
  return null;
}

export function getRequestContext(headers: Headers): RequestContext {
  const proxy = trustedProxy(headers);
  const ip =
    proxy === 'cloudflare'
      ? headers.get('cf-connecting-ip')
      : proxy === 'vercel'
        ? (headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim() ?? null)
        : null;
  const countryCode =
    proxy === 'cloudflare'
      ? normalizeCountry(headers.get('cf-ipcountry'))
      : proxy === 'vercel'
        ? normalizeCountry(headers.get('x-vercel-ip-country'))
        : null;
  const asnHeader = process.env.SESSION_GUARD_ASN_HEADER?.toLowerCase();
  const rawAsn = asnHeader && proxy ? headers.get(asnHeader) : null;
  return {
    countryCode,
    autonomousSystemNumber: rawAsn && /^\d{1,10}$/.test(rawAsn) ? Number(rawAsn) : null,
    userAgentHash: normalizeUserAgent(headers.get('user-agent'))
      ? hmac(`ua:${normalizeUserAgent(headers.get('user-agent'))}`)
      : null,
    ipPrefixHash: ip
      ? hmac(
          `ip-prefix:${ip.includes('.') ? ip.split('.').slice(0, 3).join('.') : ip.split(':').slice(0, 4).join(':')}`
        )
      : null
  };
}

export function getDeviceGrantCookieName() {
  return DEVICE_GRANT_COOKIE;
}

export function createDeviceGrant(deviceId: string, sessionId: string) {
  const payload: DeviceGrant = {
    deviceId,
    sessionHash: hashSessionId(sessionId),
    expiresAt: Date.now() + DEVICE_GRANT_TTL_SECONDS * 1000
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${encoded}.${hmac(`grant:${encoded}`)}`;
}

export function parseDeviceGrant(value: string | undefined, sessionId: string) {
  if (!value || !isSessionGuardEnabled()) return null;
  const [encoded, signature] = value.split('.');
  if (!encoded || !signature || !constantTimeEqual(signature, hmac(`grant:${encoded}`)))
    return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as DeviceGrant;
    return payload.deviceId &&
      payload.expiresAt >= Date.now() &&
      constantTimeEqual(payload.sessionHash, hashSessionId(sessionId))
      ? payload
      : null;
  } catch {
    return null;
  }
}

export function isDeviceGrantEnvelopeValid(value: string | undefined) {
  if (!value || !isSessionGuardEnabled()) return false;
  const [encoded, signature] = value.split('.');
  if (!encoded || !signature || !constantTimeEqual(signature, hmac(`grant:${encoded}`)))
    return false;
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as DeviceGrant;
    return Boolean(payload.deviceId && payload.expiresAt >= Date.now());
  } catch {
    return false;
  }
}

export async function getSessionSecurityGate({
  clerkUserId: _clerkUserId,
  sessionId: _sessionId,
  deviceGrant,
  headers
}: {
  clerkUserId: string;
  sessionId: string;
  deviceGrant: string | undefined;
  headers: Headers;
}) {
  if (!isSessionGuardEnabled()) {
    logAuthDebug('session gate denied', { cause: 'SESSION_GUARD_SECRET_UNAVAILABLE' });
    return { allowed: false as const, reason: 'device' as const };
  }
  if (!parseDeviceGrant(deviceGrant, _sessionId)) {
    logAuthDebug('session gate denied', {
      cause: deviceGrant ? 'DEVICE_GRANT_INVALID_OR_DIFFERENT_SESSION' : 'DEVICE_GRANT_MISSING'
    });
    return { allowed: false as const, reason: 'device' as const };
  }
  const response = await internalApiRequest('/security/session/gate', {
    method: 'POST',
    body: JSON.stringify({ deviceGrant, context: getRequestContext(headers) })
  });
  if (isInternalApiUnavailableResponse(response)) {
    throw new Error(INTERNAL_API_UNAVAILABLE);
  }
  if (!response.ok) {
    logAuthDebug('session gate denied', {
      cause: 'INTERNAL_SESSION_GATE_UNAVAILABLE',
      status: response.status
    });
    throw new Error('SESSION_GATE_UNAVAILABLE');
  }
  return (await response.json()) as {
    allowed: boolean;
    reason: 'ok' | 'totp' | 'device' | 'revoked';
  };
}

export async function registerTrustedDevice({
  deviceId,
  publicKeyJwk,
  label,
  token,
  recoveryCode
}: {
  clerkUserId: string;
  deviceId: string;
  publicKeyJwk: JsonWebKey;
  label: string;
  token?: string;
  recoveryCode?: string;
}) {
  const response = await internalApiRequest('/security/device/register', {
    method: 'POST',
    body: JSON.stringify({ deviceId, publicKeyJwk, label, token, recoveryCode })
  });
  if (response.ok) return (await response.json()) as { ok: true; deviceId: string };

  const payload = (await response.json().catch(() => null)) as {
    error?: { message?: string };
  } | null;
  const reason =
    response.status === 403
      ? ('DEVICE_NOT_TRUSTED' as const)
      : response.status === 422
        ? ('INVALID_KEY' as const)
        : response.status >= 500
          ? ('DEVICE_REGISTER_UNAVAILABLE' as const)
          : ('DEVICE_REGISTER_REJECTED' as const);
  logAuthDebug('trusted device registration rejected', {
    status: response.status,
    upstreamMessage: payload?.error?.message ?? 'unknown'
  });
  return {
    ok: false as const,
    reason,
    status: response.status
  };
}

export async function createDeviceChallenge({
  deviceId
}: {
  clerkUserId: string;
  sessionId: string;
  deviceId: string;
}) {
  const response = await internalApiRequest('/security/device/challenge', {
    method: 'POST',
    body: JSON.stringify({ deviceId })
  });
  if (!response.ok) {
    logAuthDebug('device challenge rejected', { status: response.status });
    return { ok: false as const, status: response.status };
  }
  return {
    ok: true as const,
    challenge: (await response.json()) as { challengeId: string; nonce: string }
  };
}

export async function verifyDeviceChallenge({
  challengeId,
  nonce,
  signature
}: {
  clerkUserId: string;
  sessionId: string;
  challengeId: string;
  nonce: string;
  signature: string;
}) {
  const response = await internalApiRequest('/security/device/verify', {
    method: 'POST',
    body: JSON.stringify({ challengeId, nonce, signature })
  });
  return response.ok ? ((await response.json()) as { deviceId: string }) : null;
}

export async function observeSessionContext(_input: {
  clerkUserId: string;
  sessionId: string;
  deviceId: string;
  headers: Headers;
  force?: boolean;
}) {
  return { action: 'allow' as 'allow' | 'logout' };
}

export async function assertSessionSecurity(input: {
  clerkUserId: string;
  sessionId: string;
  deviceGrant: string | undefined;
  headers: Headers;
}) {
  return (await getSessionSecurityGate(input)).allowed;
}

export async function assertCurrentRequestSessionSecurity({
  clerkUserId,
  sessionId,
  headers
}: {
  clerkUserId: string;
  sessionId: string;
  headers: Headers;
}) {
  const cookieStore = await cookies();
  return assertSessionSecurity({
    clerkUserId,
    sessionId,
    deviceGrant: cookieStore.get(getDeviceGrantCookieName())?.value,
    headers
  });
}

export async function revokeCurrentSession(_sessionId: string) {
  const response = await internalApiRequest('/security/session/revoke', { method: 'POST' });
  return response.ok;
}
