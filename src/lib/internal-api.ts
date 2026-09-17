import 'server-only';

import { auth } from '@clerk/nextjs/server';

function internalApiBaseUrl() {
  const value = process.env.INTERNAL_API_URL ?? process.env.NEXT_PUBLIC_INTERNAL_API_URL;
  if (!value) throw new Error('INTERNAL_API_URL is not configured');
  return value.replace(/\/$/, '');
}

function internalApiClientToken() {
  const value = process.env.INTERNAL_API_SERVICE_TOKEN;
  if (!value) throw new Error('INTERNAL_API_SERVICE_TOKEN is not configured');
  return value;
}

export async function internalApiRequest(path: string, init: RequestInit = {}) {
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

  return fetch(`${internalApiBaseUrl()}${path}`, {
    ...init,
    headers,
    cache: 'no-store'
  });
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
  return fetch(`${internalApiBaseUrl()}${path}`, { ...init, headers, cache: 'no-store' });
}
