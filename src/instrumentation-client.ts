// This file configures the initialization of Sentry on the client.
// The added config here will be used whenever a users loads a page in their browser.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/
import * as Sentry from '@sentry/nextjs';
import { filterClerkSessionEvent } from '@/lib/sentry-session-filter';

const isSentryEnabled =
  process.env.NEXT_PUBLIC_SENTRY_DISABLED !== 'true' &&
  Boolean(process.env.NEXT_PUBLIC_SENTRY_DSN?.trim());

if (isSentryEnabled) {
  Sentry.init({
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

    // Adds request headers and IP for users, for more info visit
    sendDefaultPii: true,

    // Define how likely traces are sampled. Adjust this value in production, or use tracesSampler for greater control.
    tracesSampleRate: 1,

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
  });
}

// Required by Next.js to instrument router transitions for Sentry tracing.
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- Sentry SDK v10 typing mismatch
export const onRouterTransitionStart = (Sentry as any).captureRouterTransitionStart;
