import * as Sentry from '@sentry/nextjs';
import { filterClerkSessionEvent } from '@/lib/sentry-session-filter';

const isSentryEnabled =
  process.env.NEXT_PUBLIC_SENTRY_DISABLED !== 'true' &&
  Boolean(process.env.NEXT_PUBLIC_SENTRY_DSN?.trim());

const sentryOptions: Sentry.NodeOptions | Sentry.EdgeOptions = {
  // Sentry DSN
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

  // Enable Spotlight in development
  spotlight: process.env.NODE_ENV === 'development',

  // Adds request headers and IP for users, for more info visit
  sendDefaultPii: true,

  // Adjust this value in production, or use tracesSampler for greater control
  // Keep error reporting enabled without adding Sentry's per-request tracing
  // listeners on top of Next.js 16's response lifecycle.
  tracesSampleRate: 0,

  // Setting this option to true will print useful information to the console while you're setting up Sentry.
  debug: false,

  // Keep operational request context while removing credentials and user identifiers.
  beforeSend(event) {
    const filteredEvent = filterClerkSessionEvent(event);
    if (!filteredEvent) return null;

    const request = event.request;
    if (request) {
      const headers = Object.fromEntries(
        Object.entries(request.headers ?? {}).filter(([name]) =>
          ['accept-language', 'content-type', 'user-agent'].includes(name.toLowerCase())
        )
      );
      let url: URL | null = null;
      try {
        url = request.url ? new URL(request.url) : null;
      } catch {
        // Preserve the event even when an integration reports a malformed URL.
      }

      event.request = {
        ...request,
        url: url ? `${url.origin}${url.pathname}` : request.url,
        query_string: undefined,
        data: undefined,
        cookies: undefined,
        headers
      };
    }

    event.user = event.user?.ip_address ? { ip_address: event.user.ip_address } : undefined;
    return event;
  }
};

export async function register() {
  if (process.env.NODE_ENV === 'production') {
    const sessionGuardSecret = process.env.SESSION_GUARD_SECRET?.trim();
    if (!sessionGuardSecret || sessionGuardSecret.length < 32) {
      throw new Error('SESSION_GUARD_SECRET must contain at least 32 characters in production');
    }
  }

  if (isSentryEnabled) {
    if (process.env.NEXT_RUNTIME === 'nodejs') {
      // Node.js Sentry configuration
      Sentry.init(sentryOptions);
    }

    if (process.env.NEXT_RUNTIME === 'edge') {
      // Edge Sentry configuration
      Sentry.init(sentryOptions);
    }
  }
}

export const onRequestError = Sentry.captureRequestError;
