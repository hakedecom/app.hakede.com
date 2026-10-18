import 'server-only';

import { auth } from '@clerk/nextjs/server';
import { headers as requestHeaders } from 'next/headers';
import { INTERNAL_API_UNAVAILABLE_HEADER } from '@/lib/internal-api-error';

export {
  isInternalApiUnavailableError,
  isInternalApiUnavailableResponse
} from '@/lib/internal-api-error';

const SESSION_SECURITY_BOOTSTRAP_PATHS = new Set([
  '/security/totp/status',
  '/security/totp/gate',
  '/security/totp/enroll',
  '/security/totp/confirm',
  '/security/totp/verify',
  '/security/totp/recovery',
  '/security/device/register',
  '/security/device/challenge',
  '/security/device/verify',
  '/security/session/gate',
  '/security/session/revoke'
]);

async function fetchInternalApi(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch {
    return new Response(JSON.stringify({ error: { message: 'INTERNAL_API_UNAVAILABLE' } }), {
      status: 503,
      headers: {
        'content-type': 'application/json',
        'cache-control': 'no-store',
        [INTERNAL_API_UNAVAILABLE_HEADER]: '1'
      }
    });
  }
}

function internalApiBaseUrl() {
  const value = process.env.INTERNAL_API_URL;
  if (!value) throw new Error('INTERNAL_API_URL is not configured');
  return value.replace(/\/$/, '');
}

function internalApiClientToken() {
  const value = process.env.INTERNAL_API_SERVICE_TOKEN;
  if (!value) throw new Error('INTERNAL_API_SERVICE_TOKEN is not configured');
  return value;
}

function sessionSecurityDeniedResponse(): Response {
  return new Response(JSON.stringify({ error: { message: 'STEP_UP_REQUIRED' } }), {
    status: 403,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }
  });
}

export async function internalApiRequestUnsafe(path: string, init: RequestInit = {}) {
  const authObject = await auth();
  const token = await authObject.getToken();
  if (!token) throw new Error('Unauthorized');

  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  headers.set('X-Hakede-Internal-Client', process.env.INTERNAL_API_CLIENT_NAME ?? 'app');
  headers.set('X-Hakede-Internal-Token', internalApiClientToken());
  if (authObject.orgId) headers.set('X-Hakede-Organization-Id', authObject.orgId);
  if (init.body && !headers.has('Content-Type') && typeof init.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }

  return fetchInternalApi(`${internalApiBaseUrl()}${path}`, {
    ...init,
    headers,
    cache: 'no-store'
  });
}

/**
 * The default dashboard-to-internal request path requires the current
 * browser's signed device grant. Authentication bootstrap endpoints remain
 * exempt so a new session can complete TOTP and device enrollment.
 */
export async function internalApiRequest(path: string, init: RequestInit = {}) {
  if (!SESSION_SECURITY_BOOTSTRAP_PATHS.has(path)) {
    const authObject = await auth();
    if (!authObject.userId || !authObject.sessionId) return sessionSecurityDeniedResponse();

    const { assertCurrentRequestSessionSecurity } = await import('@/features/security/server');
    const headers = await requestHeaders();
    const allowed = await assertCurrentRequestSessionSecurity({
      clerkUserId: authObject.userId,
      sessionId: authObject.sessionId,
      headers
    });
    if (!allowed) return sessionSecurityDeniedResponse();
  }

  return internalApiRequestUnsafe(path, init);
}

export async function internalServiceApiRequest(path: string, init: RequestInit = {}) {
  const token = internalApiClientToken();
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  headers.set('X-Hakede-Internal-Client', process.env.INTERNAL_API_CLIENT_NAME ?? 'app');
  headers.set('X-Hakede-Internal-Token', token);
  if (init.body && !headers.has('Content-Type') && typeof init.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }
  return fetchInternalApi(`${internalApiBaseUrl()}${path}`, {
    ...init,
    headers,
    cache: 'no-store'
  });
}
