import 'server-only';

import { authRateLimits } from '@/lib/db/schema';
import { db } from '@/lib/db';
import { createHmac } from 'node:crypto';
import { sql } from 'drizzle-orm';

type RateLimitRule = {
  scope: string;
  key: string;
  maxRequests: number;
  windowMs: number;
};

function getRateLimitSecret() {
  const secret = process.env.RATE_LIMIT_SECRET ?? process.env.CLERK_SECRET_KEY;
  if (!secret) throw new Error('A server-side rate limit secret is required');
  return secret;
}

function hashRateLimitKey(value: string) {
  return createHmac('sha256', getRateLimitSecret()).update(value).digest('hex');
}

function getWindowStart(windowMs: number) {
  return new Date(Math.floor(Date.now() / windowMs) * windowMs);
}

async function consumeRule(rule: RateLimitRule) {
  const windowStartedAt = getWindowStart(rule.windowMs);
  const [row] = await db
    .insert(authRateLimits)
    .values({
      scope: rule.scope,
      keyHash: hashRateLimitKey(rule.key),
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
      setWhere: sql`${authRateLimits.requestCount} < ${rule.maxRequests}`
    })
    .returning({ requestCount: authRateLimits.requestCount });

  return {
    allowed: Boolean(row),
    retryAfterSeconds: Math.max(1, Math.ceil((windowStartedAt.getTime() + rule.windowMs - Date.now()) / 1000))
  };
}

export async function consumePasswordResetRateLimit({ email, ipAddress }: { email: string; ipAddress: string }) {
  const rules: RateLimitRule[] = [
    { scope: 'password-reset-ip-minute', key: ipAddress, maxRequests: 10, windowMs: 60_000 },
    { scope: 'password-reset-ip-hour', key: ipAddress, maxRequests: 50, windowMs: 3_600_000 },
    { scope: 'password-reset-email-minute', key: email, maxRequests: 1, windowMs: 60_000 },
    { scope: 'password-reset-email-day', key: email, maxRequests: 5, windowMs: 86_400_000 }
  ];

  for (const rule of rules) {
    const result = await consumeRule(rule);
    if (!result.allowed) return result;
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export function getRequestIpAddress(headers: Headers) {
  // Reverse proxies append the client address first; direct local requests use a stable fallback.
  return headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'direct-connection';
}
