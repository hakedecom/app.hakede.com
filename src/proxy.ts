import { clerkMiddleware } from '@clerk/nextjs/server';
import { NextResponse, type NextFetchEvent, type NextRequest } from 'next/server';
import { LOCALE_COOKIE_NAME } from '@/i18n/config';
import { getLocaleFromRequest } from '@/i18n/server';
import { ORIGINAL_PATH_HEADER } from '@/features/security/dashboard-return-to';

// Route protection lives in layouts. The proxy attaches Clerk context and
// establishes the locale cookie for every application request.
const clerkProxy = clerkMiddleware(async (_, req) => {
  if (process.env.NODE_ENV === 'development') {
    console.info('[AuthDebug] proxy request', {
      method: req.method,
      pathname: req.nextUrl.pathname,
      isReactServerComponentRequest: req.headers.get('rsc') === '1',
      hasLocaleCookie: Boolean(req.cookies.get(LOCALE_COOKIE_NAME)?.value)
    });
  }

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set(ORIGINAL_PATH_HEADER, `${req.nextUrl.pathname}${req.nextUrl.search}`);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  const cookieLocale = req.cookies.get(LOCALE_COOKIE_NAME)?.value;

  if (!cookieLocale) {
    const locale = getLocaleFromRequest(req.headers.get('accept-language') ?? '');
    response.cookies.set(LOCALE_COOKIE_NAME, locale, {
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
      sameSite: 'lax'
    });
  }

  if (
    req.nextUrl.pathname === '/dashboard' ||
    req.nextUrl.pathname.startsWith('/dashboard/') ||
    req.nextUrl.pathname === '/settings' ||
    req.nextUrl.pathname.startsWith('/settings/') ||
    req.nextUrl.pathname === '/auth/session-revoked' ||
    req.nextUrl.pathname === '/security/device-check' ||
    req.nextUrl.pathname === '/auth/totp' ||
    req.nextUrl.pathname === '/2fa' ||
    req.nextUrl.pathname.startsWith('/2fa/')
  ) {
    response.headers.set('Cache-Control', 'private, no-store, max-age=0');
    response.headers.set('Pragma', 'no-cache');
  }

  return response;
});

function rejectCrossSiteMutation(request: NextRequest): NextResponse | null {
  if (!request.nextUrl.pathname.startsWith('/api/')) return null;
  if (request.nextUrl.pathname.startsWith('/api/webhooks/')) return null;
  if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return null;

  const fetchSite = request.headers.get('sec-fetch-site');
  if (fetchSite === 'cross-site') {
    return NextResponse.json({ error: 'Cross-site request rejected.' }, { status: 403 });
  }

  const origin = request.headers.get('origin');
  if (!origin) return null;

  const host = request.headers.get('host');
  const forwardedProtocol = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();
  const protocol =
    forwardedProtocol === 'http' || forwardedProtocol === 'https'
      ? `${forwardedProtocol}:`
      : request.nextUrl.protocol;
  const hostOrigin = host ? `${protocol}//${host}` : null;
  const allowedOrigins = new Set([
    hostOrigin,
    ...(process.env.NEXT_PUBLIC_APP_URL ? [new URL(process.env.NEXT_PUBLIC_APP_URL).origin] : [])
  ]);

  if (!allowedOrigins.has(origin)) {
    return NextResponse.json({ error: 'Origin rejected.' }, { status: 403 });
  }
  return null;
}

export function proxy(request: NextRequest, event: NextFetchEvent) {
  const csrfResponse = rejectCrossSiteMutation(request);
  if (csrfResponse) return csrfResponse;
  return clerkProxy(request, event);
}

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)'
  ]
};
