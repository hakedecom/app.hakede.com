import { clerkMiddleware } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { LOCALE_COOKIE_NAME } from '@/i18n/config';
import { getLocaleFromRequest } from '@/i18n/server';

// Route protection lives in the /dashboard layout via `auth.protect()`.
// clerkMiddleware() only attaches the auth context to every request.
export default clerkMiddleware(async (_, req) => {
  if (process.env.NODE_ENV === 'development') {
    console.info('[AuthDebug] proxy request', {
      method: req.method,
      pathname: req.nextUrl.pathname,
      isReactServerComponentRequest: req.headers.get('rsc') === '1',
      hasLocaleCookie: Boolean(req.cookies.get(LOCALE_COOKIE_NAME)?.value)
    });
  }

  const response = NextResponse.next();
  const cookieLocale = req.cookies.get(LOCALE_COOKIE_NAME)?.value;

  if (!cookieLocale) {
    const locale = getLocaleFromRequest(req.headers.get('accept-language') ?? '');
    response.cookies.set(LOCALE_COOKIE_NAME, locale, {
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
      sameSite: 'lax'
    });
  }

  return response;
});

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)'
  ]
};
