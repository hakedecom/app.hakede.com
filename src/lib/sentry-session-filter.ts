const STALE_CLERK_SESSION_MESSAGE = 'No session was found with id';
const CLERK_SESSION_ID_PATTERN = /sess_[A-Za-z0-9_-]+/g;

interface SentryEventLike {
  message?: string;
  exception?: {
    values?: Array<{
      value?: string;
    }>;
  };
}

/** Drops expected post-revocation Clerk touch failures and removes session IDs from exceptions. */
export function filterClerkSessionEvent<T extends SentryEventLike>(event: T): T | null {
  const exceptionValues = event.exception?.values ?? [];
  const messages = [event.message, ...exceptionValues.map((exception) => exception.value)].filter(
    (value): value is string => Boolean(value)
  );

  if (messages.some((message) => message.includes(STALE_CLERK_SESSION_MESSAGE))) {
    return null;
  }

  if (event.message) {
    event.message = event.message.replace(CLERK_SESSION_ID_PATTERN, 'sess_[redacted]');
  }
  for (const exception of exceptionValues) {
    if (exception.value) {
      exception.value = exception.value.replace(CLERK_SESSION_ID_PATTERN, 'sess_[redacted]');
    }
  }

  return event;
}
