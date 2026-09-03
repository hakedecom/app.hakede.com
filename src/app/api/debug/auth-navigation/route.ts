import { NextResponse } from 'next/server';

const ALLOWED_EVENTS = new Set([
  'mount',
  'pagehide',
  'beforeunload',
  'error',
  'unhandledrejection',
  'location-reload',
  'history-navigation'
]);
const ALLOWED_NAVIGATION_TYPES = new Set(['navigate', 'reload', 'back_forward', 'prerender']);

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== 'development') {
    return new NextResponse(null, { status: 404 });
  }

  const payload = await request.json().catch(() => null);
  const event = typeof payload?.event === 'string' ? payload.event : 'unknown';
  const navigationType =
    typeof payload?.navigationType === 'string' ? payload.navigationType : 'unknown';

  if (!ALLOWED_EVENTS.has(event) || !ALLOWED_NAVIGATION_TYPES.has(navigationType)) {
    return new NextResponse(null, { status: 400 });
  }

  console.info('[AuthDebug] browser lifecycle', {
    event,
    navigationType,
    isPersisted: payload?.isPersisted === true,
    errorName: typeof payload?.errorName === 'string' ? payload.errorName.slice(0, 80) : null
  });

  return new NextResponse(null, { status: 204 });
}
