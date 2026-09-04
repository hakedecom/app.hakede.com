import 'server-only';

import * as Sentry from '@sentry/nextjs';

/** Records unexpected server failures without attaching request payloads or PII. */
export function reportServerError(error: unknown, operation: string) {
  const exception = error instanceof Error ? error : new Error('Unknown server error');

  return Sentry.captureException(exception, { tags: { operation } });
}

/** Records a security-relevant server event without attaching request payloads or secrets. */
export function captureServerSecurityEvent(
  event: string,
  details: Record<string, string | number | boolean | null>
) {
  return Sentry.captureMessage(event, {
    level: 'info',
    tags: {
      security_event: event
    },
    extra: details
  });
}
