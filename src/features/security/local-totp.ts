import 'server-only';

import { upsertUserRecord } from '@/lib/db/sync';
import { db } from '@/lib/db';
import {
  authRateLimits,
  sessionSecurityContexts,
  userTotpFactors,
  userTotpRecoveryCodes,
  users
} from '@/lib/db/schema';
import {
  hashRecoveryCode,
  normalizeRecoveryCode,
  generateRecoveryCodes
} from '@/features/security/totp-recovery';
import { and, desc, eq, gt, isNull, sql } from 'drizzle-orm';
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual
} from 'node:crypto';
import QRCode from 'qrcode';
export { sanitizeDashboardReturnTo } from './dashboard-return-to';

const TOTP_ISSUER = 'Hakede';
const TOTP_ALGORITHM = 'SHA1';
const TOTP_DIGITS = 6;
const TOTP_PERIOD_SECONDS = 30;
const TOTP_WINDOW = 1;
const TOTP_PENDING_TTL_MS = 10 * 60 * 1000;
const TOTP_SECRET_BYTES = 20;
const TOTP_LOGIN_FAILURE_SCOPE = 'totp-login-session-failure-lock';
const TOTP_LOGIN_FAILURE_LIMIT = 3;
const TOTP_LOGIN_FAILURE_LOCK_MS = 60_000;

type TotpFactorRow = typeof userTotpFactors.$inferSelect;
type DbTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
type DbExecutor = typeof db | DbTransaction;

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

type TotpRateLimitResult =
  | { allowed: true; retryAfterSeconds: 0 }
  | { allowed: false; retryAfterSeconds: number };

type ConsumeLocalTotpResult =
  | { ok: true }
  | {
      ok: false;
      code: 'INVALID' | 'RATE_LIMITED' | 'UNAVAILABLE';
      retryAfterSeconds?: number;
    };

function getTotpEncryptionKey() {
  const secret = process.env.TOTP_ENCRYPTION_KEY;
  if (!secret || secret.length < 32) throw new Error('TOTP_ENCRYPTION_KEY is not configured');
  return createHash('sha256').update(secret).digest();
}

function getRateLimitSecret() {
  const secret = process.env.RATE_LIMIT_SECRET ?? process.env.CLERK_SECRET_KEY;
  if (!secret) throw new Error('A server-side rate limit secret is required');
  return secret;
}

// Local TOTP also works when the optional device-session guard is disabled.
// Use the guard secret when present so both protections share the same context.
function hashTotpSessionId(sessionId: string) {
  const secret = process.env.SESSION_GUARD_SECRET ?? process.env.TOTP_ENCRYPTION_KEY;
  if (!secret) throw new Error('A server-side TOTP session secret is required');
  return createHmac('sha256', secret).update(`session:${sessionId}`).digest('hex');
}

function hashRateLimitKey(value: string) {
  return createHmac('sha256', getRateLimitSecret()).update(value).digest('hex');
}

function getWindowStart(windowMs: number) {
  return new Date(Math.floor(Date.now() / windowMs) * windowMs);
}

async function consumeRateLimitRule(input: {
  scope: string;
  key: string;
  maxRequests: number;
  windowMs: number;
}): Promise<TotpRateLimitResult> {
  const windowStartedAt = getWindowStart(input.windowMs);
  const [row] = await db
    .insert(authRateLimits)
    .values({
      scope: input.scope,
      keyHash: hashRateLimitKey(input.key),
      windowStartedAt,
      requestCount: 1,
      updatedAt: new Date()
    })
    .onConflictDoUpdate({
      target: [authRateLimits.scope, authRateLimits.keyHash, authRateLimits.windowStartedAt],
      set: {
        requestCount: sql`${authRateLimits.requestCount} + 1`,
        updatedAt: new Date()
      },
      setWhere: sql`${authRateLimits.requestCount} < ${input.maxRequests}`
    })
    .returning({ requestCount: authRateLimits.requestCount });

  if (row) return { allowed: true, retryAfterSeconds: 0 };

  return {
    allowed: false,
    retryAfterSeconds: Math.max(
      1,
      Math.ceil((windowStartedAt.getTime() + input.windowMs - Date.now()) / 1000)
    )
  };
}

async function consumeTotpVerifyRateLimit({
  clerkUserId,
  sessionId,
  scope
}: {
  clerkUserId: string;
  sessionId: string;
  scope: 'enrollment' | 'login';
}): Promise<TotpRateLimitResult> {
  const rules = [
    {
      scope: `totp-${scope}-session-5m`,
      key: sessionId,
      maxRequests: 10,
      windowMs: 5 * 60_000
    },
    {
      scope: `totp-${scope}-user-5m`,
      key: clerkUserId,
      maxRequests: 20,
      windowMs: 5 * 60_000
    }
  ];

  for (const rule of rules) {
    const result = await consumeRateLimitRule(rule);
    if (!result.allowed) return result;
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

async function getSessionFailureLock(tx: DbExecutor, sessionId: string) {
  const now = new Date();
  const keyHash = hashRateLimitKey(sessionId);
  const [entry] = await tx
    .select({
      requestCount: authRateLimits.requestCount,
      windowStartedAt: authRateLimits.windowStartedAt
    })
    .from(authRateLimits)
    .where(
      and(
        eq(authRateLimits.scope, TOTP_LOGIN_FAILURE_SCOPE),
        eq(authRateLimits.keyHash, keyHash),
        gt(authRateLimits.windowStartedAt, new Date(now.getTime() - TOTP_LOGIN_FAILURE_LOCK_MS))
      )
    )
    .orderBy(desc(authRateLimits.windowStartedAt))
    .limit(1);

  if (!entry || entry.requestCount < TOTP_LOGIN_FAILURE_LIMIT) return null;

  return Math.max(
    1,
    Math.ceil((entry.windowStartedAt.getTime() + TOTP_LOGIN_FAILURE_LOCK_MS - now.getTime()) / 1000)
  );
}

async function recordSessionFailure(tx: DbExecutor, sessionId: string) {
  const now = new Date();
  const keyHash = hashRateLimitKey(sessionId);
  const [entry] = await tx
    .select({
      requestCount: authRateLimits.requestCount,
      windowStartedAt: authRateLimits.windowStartedAt
    })
    .from(authRateLimits)
    .where(
      and(
        eq(authRateLimits.scope, TOTP_LOGIN_FAILURE_SCOPE),
        eq(authRateLimits.keyHash, keyHash),
        gt(authRateLimits.windowStartedAt, new Date(now.getTime() - TOTP_LOGIN_FAILURE_LOCK_MS))
      )
    )
    .orderBy(desc(authRateLimits.windowStartedAt))
    .limit(1);

  const requestCount = entry
    ? (
        await tx
          .update(authRateLimits)
          .set({
            requestCount: sql`${authRateLimits.requestCount} + 1`,
            windowStartedAt: now,
            updatedAt: now
          })
          .where(
            and(
              eq(authRateLimits.scope, TOTP_LOGIN_FAILURE_SCOPE),
              eq(authRateLimits.keyHash, keyHash),
              eq(authRateLimits.windowStartedAt, entry.windowStartedAt)
            )
          )
          .returning({ requestCount: authRateLimits.requestCount })
      )[0]?.requestCount
    : (
        await tx
          .insert(authRateLimits)
          .values({
            scope: TOTP_LOGIN_FAILURE_SCOPE,
            keyHash,
            windowStartedAt: now,
            requestCount: 1,
            updatedAt: now
          })
          .returning({ requestCount: authRateLimits.requestCount })
      )[0]?.requestCount;

  if (!requestCount || requestCount < TOTP_LOGIN_FAILURE_LIMIT) return null;

  return Math.max(1, Math.ceil(TOTP_LOGIN_FAILURE_LOCK_MS / 1000));
}

async function clearSessionFailures(tx: DbExecutor, sessionId: string) {
  await tx
    .delete(authRateLimits)
    .where(
      and(
        eq(authRateLimits.scope, TOTP_LOGIN_FAILURE_SCOPE),
        eq(authRateLimits.keyHash, hashRateLimitKey(sessionId))
      )
    );
}

function encodeBase32(buffer: Uint8Array) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = 0;
  let value = 0;
  let output = '';

  for (const byte of buffer) {
    value = (value << 8) | byte;
    bits += 8;

    while (bits >= 5) {
      output += alphabet[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }

  if (bits > 0) {
    output += alphabet[(value << (5 - bits)) & 31];
  }

  return output;
}

function decodeBase32(value: string) {
  const normalized = value.toUpperCase().replace(/=+$/g, '');
  let bits = 0;
  let current = 0;
  const output: number[] = [];

  for (const char of normalized) {
    const alphabetIndex = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(char);
    if (alphabetIndex < 0) throw new Error('Invalid base32 secret');
    current = (current << 5) | alphabetIndex;
    bits += 5;

    if (bits >= 8) {
      output.push((current >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }

  return Buffer.from(output);
}

function normalizeTotpCode(value: string) {
  return value.replace(/\D/g, '').slice(0, TOTP_DIGITS);
}

function safeEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

function createOtpAuthUri({
  accountName,
  secretBase32
}: {
  accountName: string;
  secretBase32: string;
}) {
  const label = `${TOTP_ISSUER}:${accountName}`;
  const searchParams = new URLSearchParams({
    secret: secretBase32,
    issuer: TOTP_ISSUER,
    algorithm: TOTP_ALGORITHM,
    digits: String(TOTP_DIGITS),
    period: String(TOTP_PERIOD_SECONDS)
  });

  return `otpauth://totp/${encodeURIComponent(label)}?${searchParams.toString()}`;
}

function encryptTotpSecret(secretBase32: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', getTotpEncryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(secretBase32, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();

  return {
    secretCiphertext: ciphertext.toString('base64url'),
    encryptionIv: iv.toString('base64url'),
    encryptionTag: tag.toString('base64url')
  };
}

function decryptTotpSecret(
  factor: Pick<TotpFactorRow, 'secretCiphertext' | 'encryptionIv' | 'encryptionTag'>
) {
  const decipher = createDecipheriv(
    'aes-256-gcm',
    getTotpEncryptionKey(),
    Buffer.from(factor.encryptionIv, 'base64url')
  );
  decipher.setAuthTag(Buffer.from(factor.encryptionTag, 'base64url'));

  return Buffer.concat([
    decipher.update(Buffer.from(factor.secretCiphertext, 'base64url')),
    decipher.final()
  ]).toString('utf8');
}

function computeHotp(secret: Buffer, counter: number) {
  const counterBuffer = Buffer.alloc(8);
  counterBuffer.writeBigUInt64BE(BigInt(counter));

  const digest = createHmac('sha1', secret).update(counterBuffer).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  const code =
    ((digest[offset] & 0x7f) << 24) |
    ((digest[offset + 1] & 0xff) << 16) |
    ((digest[offset + 2] & 0xff) << 8) |
    (digest[offset + 3] & 0xff);

  return (code % 10 ** TOTP_DIGITS).toString().padStart(TOTP_DIGITS, '0');
}

function verifyTotpToken(secretBase32: string, token: string) {
  const secret = decodeBase32(secretBase32);
  const nowCounter = Math.floor(Date.now() / 1000 / TOTP_PERIOD_SECONDS);

  for (let delta = -TOTP_WINDOW; delta <= TOTP_WINDOW; delta += 1) {
    const counter = nowCounter + delta;
    if (counter < 0) continue;

    const expected = computeHotp(secret, counter);
    if (safeEqual(expected, token)) return counter;
  }

  return null;
}

async function resolveUser(clerkUserId: string) {
  const user = await upsertUserRecord(clerkUserId);
  return user;
}

async function getUserByClerkId(clerkUserId: string) {
  return db.query.users.findFirst({ where: eq(users.clerkId, clerkUserId) });
}

async function markSessionTotpVerified(input: {
  userId: string;
  sessionId: string;
  factorVersion: number;
  tx?: DbExecutor;
}) {
  const client = input.tx ?? db;
  const now = new Date();
  const sessionHash = hashTotpSessionId(input.sessionId);

  await client
    .insert(sessionSecurityContexts)
    .values({
      userId: input.userId,
      sessionHash,
      lastObservedAt: now,
      updatedAt: now,
      totpVerifiedAt: now,
      totpFactorVersion: input.factorVersion
    })
    .onConflictDoUpdate({
      target: sessionSecurityContexts.sessionHash,
      set: {
        userId: input.userId,
        totpVerifiedAt: now,
        totpFactorVersion: input.factorVersion,
        updatedAt: now
      }
    });
}

async function getLockedFactor(tx: DbExecutor, userId: string, status: 'pending' | 'enabled') {
  const factor = await tx.query.userTotpFactors.findFirst({
    where:
      status === 'pending'
        ? and(
            eq(userTotpFactors.userId, userId),
            eq(userTotpFactors.status, 'pending'),
            gt(userTotpFactors.pendingExpiresAt, new Date())
          )
        : and(eq(userTotpFactors.userId, userId), eq(userTotpFactors.status, 'enabled'))
  });

  if (!factor) return null;

  await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`totp-factor:${factor.id}`}))`);
  return tx.query.userTotpFactors.findFirst({
    where:
      status === 'pending'
        ? and(
            eq(userTotpFactors.id, factor.id),
            eq(userTotpFactors.status, 'pending'),
            gt(userTotpFactors.pendingExpiresAt, new Date())
          )
        : and(eq(userTotpFactors.id, factor.id), eq(userTotpFactors.status, 'enabled'))
  });
}

export async function getLocalTotpStatus(clerkUserId: string): Promise<LocalTotpStatus> {
  const user = await getUserByClerkId(clerkUserId);
  if (!user) return { enabled: false, pending: false, pendingExpiresAt: null };

  const factor = await db.query.userTotpFactors.findFirst({
    columns: { status: true, pendingExpiresAt: true },
    where: eq(userTotpFactors.userId, user.id)
  });

  const hasPending = Boolean(
    factor?.status === 'pending' &&
    factor.pendingExpiresAt &&
    factor.pendingExpiresAt.getTime() > Date.now()
  );

  return {
    enabled: factor?.status === 'enabled',
    pending: hasPending,
    pendingExpiresAt: hasPending ? (factor?.pendingExpiresAt?.toISOString() ?? null) : null
  };
}

export async function getLocalTotpGateState(input: {
  clerkUserId: string;
  sessionId: string;
}): Promise<LocalTotpGateState> {
  const user = await getUserByClerkId(input.clerkUserId);
  if (!user) return { required: false, verified: true, factorVersion: null };

  const factor = await db.query.userTotpFactors.findFirst({
    columns: { factorVersion: true },
    where: and(eq(userTotpFactors.userId, user.id), eq(userTotpFactors.status, 'enabled'))
  });
  if (!factor) return { required: false, verified: true, factorVersion: null };

  const sessionHash = hashTotpSessionId(input.sessionId);
  const context = await db.query.sessionSecurityContexts.findFirst({
    columns: { totpVerifiedAt: true, totpFactorVersion: true },
    where: eq(sessionSecurityContexts.sessionHash, sessionHash)
  });

  const verified =
    Boolean(context?.totpVerifiedAt) && context?.totpFactorVersion === factor.factorVersion;

  return {
    required: true,
    verified,
    factorVersion: factor.factorVersion
  };
}

export async function beginLocalTotpEnrollment(input: {
  clerkUserId: string;
  accountName: string;
}) {
  const user = await resolveUser(input.clerkUserId);
  const secretBase32 = encodeBase32(randomBytes(TOTP_SECRET_BYTES));
  const otpauthUri = createOtpAuthUri({
    accountName: input.accountName || input.clerkUserId,
    secretBase32
  });
  const qrCodeDataUrl = await QRCode.toDataURL(otpauthUri, {
    errorCorrectionLevel: 'M',
    margin: 1,
    width: 256
  });
  const encrypted = encryptTotpSecret(secretBase32);
  const pendingExpiresAt = new Date(Date.now() + TOTP_PENDING_TTL_MS);

  await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`totp-user:${user.id}`}))`);
    const existingFactor = await tx.query.userTotpFactors.findFirst({
      where: eq(userTotpFactors.userId, user.id)
    });
    if (existingFactor?.status === 'enabled') {
      throw new Error('TOTP_ALREADY_ENABLED');
    }

    if (existingFactor) {
      await tx
        .update(userTotpFactors)
        .set({
          status: 'pending',
          ...encrypted,
          algorithm: TOTP_ALGORITHM,
          digits: TOTP_DIGITS,
          periodSeconds: TOTP_PERIOD_SECONDS,
          pendingExpiresAt,
          enabledAt: null,
          lastUsedCounter: null,
          failedAttempts: 0,
          lockedUntil: null,
          updatedAt: new Date()
        })
        .where(eq(userTotpFactors.id, existingFactor.id));
      return;
    }

    await tx.insert(userTotpFactors).values({
      userId: user.id,
      status: 'pending',
      ...encrypted,
      algorithm: TOTP_ALGORITHM,
      digits: TOTP_DIGITS,
      periodSeconds: TOTP_PERIOD_SECONDS,
      pendingExpiresAt
    });
  });

  return {
    secret: secretBase32,
    qrCodeDataUrl,
    otpauthUri,
    expiresAt: pendingExpiresAt.toISOString()
  };
}

export async function confirmLocalTotpEnrollment(input: {
  clerkUserId: string;
  sessionId: string;
  token: string;
}): Promise<
  | { ok: true; recoveryCodes: string[] }
  | {
      ok: false;
      code: 'INVALID' | 'RATE_LIMITED' | 'UNAVAILABLE';
      retryAfterSeconds?: number;
    }
> {
  const token = normalizeTotpCode(input.token);
  if (token.length !== TOTP_DIGITS) return { ok: false, code: 'INVALID' };

  try {
    const rateLimit = await consumeTotpVerifyRateLimit({
      clerkUserId: input.clerkUserId,
      sessionId: input.sessionId,
      scope: 'enrollment'
    });
    if (!rateLimit.allowed) {
      return {
        ok: false,
        code: 'RATE_LIMITED',
        retryAfterSeconds: rateLimit.retryAfterSeconds
      };
    }

    const user = await getUserByClerkId(input.clerkUserId);
    if (!user) return { ok: false, code: 'UNAVAILABLE' };

    return db.transaction(async (tx) => {
      const factor = await getLockedFactor(tx, user.id, 'pending');
      if (!factor) return { ok: false as const, code: 'INVALID' as const };

      const secretBase32 = decryptTotpSecret(factor);
      const counter = verifyTotpToken(secretBase32, token);
      if (counter === null) return { ok: false as const, code: 'INVALID' as const };

      const recoveryCodes = generateRecoveryCodes(8);
      const now = new Date();

      await tx.delete(userTotpRecoveryCodes).where(eq(userTotpRecoveryCodes.userId, user.id));
      await tx
        .update(userTotpFactors)
        .set({
          status: 'enabled',
          enabledAt: now,
          pendingExpiresAt: null,
          lastUsedCounter: String(counter),
          failedAttempts: 0,
          lockedUntil: null,
          updatedAt: now
        })
        .where(eq(userTotpFactors.id, factor.id));
      await tx.insert(userTotpRecoveryCodes).values(
        recoveryCodes.map((code) => ({
          userId: user.id,
          codeHash: hashRecoveryCode(code)
        }))
      );
      await markSessionTotpVerified({
        userId: user.id,
        sessionId: input.sessionId,
        factorVersion: factor.factorVersion,
        tx
      });

      return { ok: true as const, recoveryCodes };
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'TOTP_ALREADY_ENABLED') {
      return { ok: false, code: 'UNAVAILABLE' };
    }

    return { ok: false, code: 'UNAVAILABLE' };
  }
}

async function consumeEnabledFactor(input: {
  clerkUserId: string;
  sessionId: string;
  scope: 'login';
  consume: (args: {
    tx: DbExecutor;
    userId: string;
    factor: TotpFactorRow;
  }) => Promise<ConsumeLocalTotpResult>;
}): Promise<ConsumeLocalTotpResult> {
  try {
    const rateLimit = await consumeTotpVerifyRateLimit({
      clerkUserId: input.clerkUserId,
      sessionId: input.sessionId,
      scope: input.scope
    });
    if (!rateLimit.allowed) {
      return {
        ok: false,
        code: 'RATE_LIMITED',
        retryAfterSeconds: rateLimit.retryAfterSeconds
      };
    }

    const user = await getUserByClerkId(input.clerkUserId);
    if (!user) return { ok: false, code: 'UNAVAILABLE' };

    return db.transaction(async (tx) => {
      const factor = await getLockedFactor(tx, user.id, 'enabled');
      if (!factor) return { ok: false as const, code: 'UNAVAILABLE' as const };

      const retryAfterSeconds = await getSessionFailureLock(tx, input.sessionId);
      if (retryAfterSeconds) {
        return { ok: false as const, code: 'RATE_LIMITED' as const, retryAfterSeconds };
      }

      const result = await input.consume({ tx, userId: user.id, factor });
      if (result.ok) {
        await clearSessionFailures(tx, input.sessionId);
        return result;
      }

      if (result.code !== 'INVALID') return result;

      const lockRetryAfterSeconds = await recordSessionFailure(tx, input.sessionId);
      if (lockRetryAfterSeconds) {
        return {
          ok: false as const,
          code: 'RATE_LIMITED' as const,
          retryAfterSeconds: lockRetryAfterSeconds
        };
      }

      return result;
    });
  } catch {
    return { ok: false, code: 'UNAVAILABLE' };
  }
}

export async function verifyLocalTotpForSession(input: {
  clerkUserId: string;
  sessionId: string;
  token: string;
}): Promise<ConsumeLocalTotpResult> {
  const token = normalizeTotpCode(input.token);

  return consumeEnabledFactor({
    clerkUserId: input.clerkUserId,
    sessionId: input.sessionId,
    scope: 'login',
    consume: async ({ tx, userId, factor }) => {
      if (token.length !== TOTP_DIGITS) return { ok: false as const, code: 'INVALID' as const };

      const secretBase32 = decryptTotpSecret(factor);
      const counter = verifyTotpToken(secretBase32, token);
      if (counter === null) return { ok: false, code: 'INVALID' };

      const lastUsedCounter = factor.lastUsedCounter ? Number(factor.lastUsedCounter) : null;
      if (
        lastUsedCounter !== null &&
        Number.isFinite(lastUsedCounter) &&
        counter <= lastUsedCounter
      ) {
        return { ok: false, code: 'INVALID' };
      }

      await tx
        .update(userTotpFactors)
        .set({
          lastUsedCounter: String(counter),
          failedAttempts: 0,
          lockedUntil: null,
          updatedAt: new Date()
        })
        .where(eq(userTotpFactors.id, factor.id));
      await markSessionTotpVerified({
        userId,
        sessionId: input.sessionId,
        factorVersion: factor.factorVersion,
        tx
      });

      return { ok: true };
    }
  });
}

export async function consumeLocalTotpRecoveryCode(input: {
  clerkUserId: string;
  sessionId: string;
  recoveryCode: string;
}): Promise<ConsumeLocalTotpResult> {
  const normalized = normalizeRecoveryCode(input.recoveryCode);

  return consumeEnabledFactor({
    clerkUserId: input.clerkUserId,
    sessionId: input.sessionId,
    scope: 'login',
    consume: async ({ tx, userId, factor }) => {
      if (!normalized || normalized.split('-').length < 2) {
        return { ok: false as const, code: 'INVALID' as const };
      }

      const codeHash = hashRecoveryCode(normalized);
      const [usedCode] = await tx
        .update(userTotpRecoveryCodes)
        .set({ usedAt: new Date() })
        .where(
          and(
            eq(userTotpRecoveryCodes.userId, userId),
            eq(userTotpRecoveryCodes.codeHash, codeHash),
            isNull(userTotpRecoveryCodes.usedAt)
          )
        )
        .returning({ id: userTotpRecoveryCodes.id });

      if (!usedCode) return { ok: false as const, code: 'INVALID' as const };

      await markSessionTotpVerified({
        userId,
        sessionId: input.sessionId,
        factorVersion: factor.factorVersion,
        tx
      });

      return { ok: true };
    }
  });
}
