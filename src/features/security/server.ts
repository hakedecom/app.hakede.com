import 'server-only';

import { upsertUserRecord } from '@/lib/db/sync';
import {
  sessionSecurityChallenges,
  sessionSecurityContexts,
  trustedDevices
} from '@/lib/db/schema';
import { db } from '@/lib/db';
import { clerkClient } from '@clerk/nextjs/server';
import { getLocalTotpGateState } from '@/features/security/local-totp';
import { and, eq, gt, isNull, sql } from 'drizzle-orm';
import { cookies } from 'next/headers';
import { createHmac, createHash, randomBytes, timingSafeEqual, webcrypto } from 'node:crypto';

const DEVICE_GRANT_TTL_SECONDS = 10 * 60;
const CHALLENGE_TTL_MS = 2 * 60 * 1000;
const CONTEXT_OBSERVATION_INTERVAL_MS = 5 * 60 * 1000;
const DEVICE_GRANT_COOKIE =
  process.env.NODE_ENV === 'production' ? '__Host-hakede-device-grant' : 'hakede-device-grant';

type RequestContext = {
  countryCode: string | null;
  autonomousSystemNumber: number | null;
  userAgentHash: string | null;
  ipPrefixHash: string | null;
};

type DeviceGrant = {
  deviceId: string;
  sessionHash: string;
  expiresAt: number;
};

function getSecret() {
  const secret = process.env.SESSION_GUARD_SECRET;
  return secret && secret.length >= 32 ? secret : null;
}

export function isSessionGuardEnabled() {
  return Boolean(getSecret());
}

function hmac(value: string) {
  const secret = getSecret();
  if (!secret) throw new Error('SESSION_GUARD_SECRET is not configured');
  return createHmac('sha256', secret).update(value).digest('hex');
}

function sha256(value: string) {
  return createHash('sha256').update(value).digest('hex');
}

function constantTimeEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

export function hashSessionId(sessionId: string) {
  return hmac(`session:${sessionId}`);
}

export async function getSessionSecurityGate({
  clerkUserId,
  sessionId,
  deviceGrant,
  headers
}: {
  clerkUserId: string;
  sessionId: string;
  deviceGrant: string | undefined;
  headers: Headers;
}) {
  if (isSessionGuardEnabled()) {
    const grant = parseDeviceGrant(deviceGrant, sessionId);
    if (!grant) return { allowed: false as const, reason: 'device' as const };

    const user = await findOrCreateUser(clerkUserId);
    const device = await db.query.trustedDevices.findFirst({
      where: and(
        eq(trustedDevices.id, grant.deviceId),
        eq(trustedDevices.userId, user.id),
        isNull(trustedDevices.revokedAt)
      )
    });
    if (!device) return { allowed: false as const, reason: 'device' as const };

    const context = await observeSessionContext({
      clerkUserId,
      sessionId,
      deviceId: device.id,
      headers,
      force: true
    });
    if (context.action === 'logout') {
      await revokeCurrentSession(sessionId);
      return { allowed: false as const, reason: 'revoked' as const };
    }
  }

  const totp = await getLocalTotpGateState({ clerkUserId, sessionId });
  if (totp.required && !totp.verified) {
    return { allowed: false as const, reason: 'totp' as const };
  }

  return { allowed: true as const, reason: 'ok' as const };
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
  const configuredProxy = process.env.SESSION_GUARD_TRUSTED_PROXY;
  if (configuredProxy === 'cloudflare' && headers.has('cf-ray')) return 'cloudflare';
  if (configuredProxy === 'vercel' && headers.has('x-vercel-id')) return 'vercel';
  return null;
}

function getTrustedIp(headers: Headers, proxy: 'cloudflare' | 'vercel' | null) {
  if (proxy === 'cloudflare') return headers.get('cf-connecting-ip');
  if (proxy === 'vercel')
    return headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim() ?? null;
  return null;
}

function getIpPrefix(ip: string) {
  if (ip.includes('.')) return ip.split('.').slice(0, 3).join('.');
  return ip.split(':').slice(0, 4).join(':');
}

export function getRequestContext(headers: Headers): RequestContext {
  const proxy = trustedProxy(headers);
  const ip = getTrustedIp(headers, proxy);
  const countryCode =
    proxy === 'cloudflare'
      ? normalizeCountry(headers.get('cf-ipcountry'))
      : proxy === 'vercel'
        ? normalizeCountry(headers.get('x-vercel-ip-country'))
        : null;
  const configuredAsnHeader = process.env.SESSION_GUARD_ASN_HEADER?.toLowerCase();
  const rawAsn = configuredAsnHeader && proxy ? headers.get(configuredAsnHeader) : null;
  const autonomousSystemNumber = rawAsn && /^\d{1,10}$/.test(rawAsn) ? Number(rawAsn) : null;

  return {
    countryCode,
    autonomousSystemNumber,
    userAgentHash: normalizeUserAgent(headers.get('user-agent'))
      ? hmac(`ua:${normalizeUserAgent(headers.get('user-agent'))}`)
      : null,
    ipPrefixHash: ip ? hmac(`ip-prefix:${getIpPrefix(ip)}`) : null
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
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${encodedPayload}.${hmac(`grant:${encodedPayload}`)}`;
}

export function parseDeviceGrant(value: string | undefined, sessionId: string) {
  if (!value || !isSessionGuardEnabled()) return null;
  const [encodedPayload, signature] = value.split('.');
  if (
    !encodedPayload ||
    !signature ||
    !constantTimeEqual(signature, hmac(`grant:${encodedPayload}`))
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    ) as DeviceGrant;
    if (
      typeof payload.deviceId !== 'string' ||
      payload.expiresAt < Date.now() ||
      !constantTimeEqual(payload.sessionHash, hashSessionId(sessionId))
    ) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export async function findOrCreateUser(clerkUserId: string) {
  return upsertUserRecord(clerkUserId);
}

export async function registerTrustedDevice({
  clerkUserId,
  deviceId,
  publicKeyJwk,
  label
}: {
  clerkUserId: string;
  deviceId: string;
  publicKeyJwk: JsonWebKey;
  label: string;
}) {
  const user = await findOrCreateUser(clerkUserId);
  const canonicalKey = JSON.stringify({
    crv: publicKeyJwk.crv,
    kty: publicKeyJwk.kty,
    x: publicKeyJwk.x,
    y: publicKeyJwk.y
  });
  if (
    publicKeyJwk.kty !== 'EC' ||
    publicKeyJwk.crv !== 'P-256' ||
    typeof publicKeyJwk.x !== 'string' ||
    typeof publicKeyJwk.y !== 'string' ||
    canonicalKey.length > 1024
  ) {
    return { ok: false as const, reason: 'INVALID_KEY' as const };
  }

  const publicKeyFingerprint = sha256(canonicalKey);
  return db.transaction(async (tx) => {
    // Serializes first-device enrollment so two replayed sessions cannot both become trusted.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`trusted-device:${user.id}`}))`);

    const matchingDevice = await tx.query.trustedDevices.findFirst({
      where: and(
        eq(trustedDevices.userId, user.id),
        eq(trustedDevices.publicKeyFingerprint, publicKeyFingerprint),
        isNull(trustedDevices.revokedAt)
      )
    });
    if (matchingDevice) return { ok: true as const, deviceId: matchingDevice.id };

    // Once a device has existed, adding another one requires a separate recovery flow.
    const anyExistingDevice = await tx.query.trustedDevices.findFirst({
      where: eq(trustedDevices.userId, user.id)
    });
    if (anyExistingDevice) return { ok: false as const, reason: 'DEVICE_NOT_TRUSTED' as const };

    const [device] = await tx
      .insert(trustedDevices)
      .values({
        id: deviceId,
        userId: user.id,
        publicKeyJwk: canonicalKey,
        publicKeyFingerprint,
        label: label.slice(0, 120)
      })
      .returning({ id: trustedDevices.id });
    return { ok: true as const, deviceId: device.id };
  });
}

export async function createDeviceChallenge({
  clerkUserId,
  sessionId,
  deviceId
}: {
  clerkUserId: string;
  sessionId: string;
  deviceId: string;
}) {
  const user = await findOrCreateUser(clerkUserId);
  const device = await db.query.trustedDevices.findFirst({
    where: and(
      eq(trustedDevices.id, deviceId),
      eq(trustedDevices.userId, user.id),
      isNull(trustedDevices.revokedAt)
    )
  });
  if (!device) return null;

  const nonce = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + CHALLENGE_TTL_MS);
  const [challenge] = await db
    .insert(sessionSecurityChallenges)
    .values({
      userId: user.id,
      deviceId: device.id,
      sessionHash: hashSessionId(sessionId),
      nonceHash: sha256(nonce),
      expiresAt
    })
    .returning({ id: sessionSecurityChallenges.id });

  return { challengeId: challenge.id, nonce };
}

export async function verifyDeviceChallenge({
  clerkUserId,
  sessionId,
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
  const user = await findOrCreateUser(clerkUserId);
  const challenge = await db.query.sessionSecurityChallenges.findFirst({
    where: and(
      eq(sessionSecurityChallenges.id, challengeId),
      eq(sessionSecurityChallenges.userId, user.id),
      eq(sessionSecurityChallenges.sessionHash, hashSessionId(sessionId)),
      eq(sessionSecurityChallenges.nonceHash, sha256(nonce)),
      isNull(sessionSecurityChallenges.consumedAt),
      gt(sessionSecurityChallenges.expiresAt, new Date())
    )
  });
  if (!challenge) return null;

  const device = await db.query.trustedDevices.findFirst({
    where: and(
      eq(trustedDevices.id, challenge.deviceId),
      eq(trustedDevices.userId, user.id),
      isNull(trustedDevices.revokedAt)
    )
  });
  if (!device) return null;

  let isValid = false;
  try {
    const publicKey = await webcrypto.subtle.importKey(
      'jwk',
      JSON.parse(device.publicKeyJwk) as JsonWebKey,
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['verify']
    );
    isValid = await webcrypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      publicKey,
      Buffer.from(signature, 'base64url'),
      new TextEncoder().encode(nonce)
    );
  } catch {
    return null;
  }
  if (!isValid) return null;

  const now = new Date();
  const consumed = await db
    .update(sessionSecurityChallenges)
    .set({ consumedAt: now })
    .where(
      and(
        eq(sessionSecurityChallenges.id, challenge.id),
        isNull(sessionSecurityChallenges.consumedAt)
      )
    )
    .returning({ id: sessionSecurityChallenges.id });
  if (consumed.length === 0) return null;

  await db.update(trustedDevices).set({ lastSeenAt: now }).where(eq(trustedDevices.id, device.id));
  return { deviceId: device.id };
}

function scoreContextChange(previous: RequestContext, next: RequestContext, lastObservedAt: Date) {
  let score = 0;
  const elapsedMs = Date.now() - lastObservedAt.getTime();
  if (
    previous.userAgentHash &&
    next.userAgentHash &&
    previous.userAgentHash !== next.userAgentHash
  ) {
    score += 60;
  }
  if (previous.countryCode && next.countryCode && previous.countryCode !== next.countryCode) {
    score += elapsedMs < 15 * 60 * 1000 ? 45 : 20;
  }
  if (
    previous.autonomousSystemNumber &&
    next.autonomousSystemNumber &&
    previous.autonomousSystemNumber !== next.autonomousSystemNumber
  ) {
    score += 15;
  }
  if (previous.ipPrefixHash && next.ipPrefixHash && previous.ipPrefixHash !== next.ipPrefixHash) {
    score += 5;
  }
  return score;
}

export async function observeSessionContext({
  clerkUserId,
  sessionId,
  deviceId,
  headers,
  force = false
}: {
  clerkUserId: string;
  sessionId: string;
  deviceId: string;
  headers: Headers;
  force?: boolean;
}) {
  if (!isSessionGuardEnabled()) return { action: 'allow' as const };

  const user = await findOrCreateUser(clerkUserId);
  const sessionHash = hashSessionId(sessionId);
  const context = getRequestContext(headers);
  const existing = await db.query.sessionSecurityContexts.findFirst({
    where: eq(sessionSecurityContexts.sessionHash, sessionHash)
  });
  if (existing?.blockedAt) return { action: 'logout' as const };

  const now = new Date();
  if (!existing) {
    await db.insert(sessionSecurityContexts).values({
      userId: user.id,
      deviceId,
      sessionHash,
      ...context,
      lastObservedAt: now,
      updatedAt: now
    });
    return { action: 'allow' as const };
  }

  if (
    !force &&
    now.getTime() - existing.lastObservedAt.getTime() < CONTEXT_OBSERVATION_INTERVAL_MS
  ) {
    return { action: 'allow' as const };
  }

  const riskScore = scoreContextChange(existing, context, existing.lastObservedAt);
  const shouldLogout = riskScore >= 80;
  await db
    .update(sessionSecurityContexts)
    .set({
      deviceId,
      ...context,
      riskScore,
      lastObservedAt: now,
      updatedAt: now,
      ...(shouldLogout ? { blockedAt: now } : {})
    })
    .where(eq(sessionSecurityContexts.id, existing.id));

  return { action: shouldLogout ? ('logout' as const) : ('allow' as const) };
}

/** Checks a fresh device grant before an operation that changes payment or verification data. */
export async function assertSessionSecurity({
  clerkUserId,
  sessionId,
  deviceGrant,
  headers
}: {
  clerkUserId: string;
  sessionId: string;
  deviceGrant: string | undefined;
  headers: Headers;
}) {
  const result = await getSessionSecurityGate({
    clerkUserId,
    sessionId,
    deviceGrant,
    headers
  });
  return result.allowed;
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

export async function revokeCurrentSession(sessionId: string) {
  const clerk = await clerkClient();
  await clerk.sessions.revokeSession(sessionId);
}
