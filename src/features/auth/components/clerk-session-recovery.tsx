'use client';

import { useEffect, useRef } from 'react';
import { useClerk } from '@clerk/nextjs';

const STALE_SESSION_MESSAGE = 'No session was found with id';
const CLERK_NETWORK_ERROR_MESSAGE = 'ClerkJS: Network error';
const RECOVERY_URL = '/auth/session-revoked';

function isStaleSessionError(reason: unknown): boolean {
  if (reason instanceof Error) {
    return reason.message.includes(STALE_SESSION_MESSAGE);
  }

  return typeof reason === 'string' && reason.includes(STALE_SESSION_MESSAGE);
}

function isClerkNetworkError(reason: unknown): boolean {
  if (reason instanceof Error) {
    return reason.message.includes(CLERK_NETWORK_ERROR_MESSAGE);
  }

  return typeof reason === 'string' && reason.includes(CLERK_NETWORK_ERROR_MESSAGE);
}

/** Clears Clerk client state when a session was revoked by the server. */
export function ClerkSessionRecovery() {
  const clerk = useClerk();
  const isRecoveringRef = useRef(false);

  useEffect(() => {
    const recover = (reason: unknown, preventDefault: () => void) => {
      if (isRecoveringRef.current || !isStaleSessionError(reason)) {
        return;
      }

      isRecoveringRef.current = true;
      preventDefault();
      if (process.env.NODE_ENV === 'development') {
        console.warn('[AuthDebug] Clerk reported a stale session');
      }
      void clerk
        .signOut({ redirectUrl: RECOVERY_URL })
        .catch(() => window.location.replace(RECOVERY_URL));
    };

    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      if (isClerkNetworkError(event.reason)) {
        // Clerk retries session touches; do not turn a transient offline request into an app error.
        event.preventDefault();
        return;
      }
      recover(event.reason, () => event.preventDefault());
    };
    const onError = (event: ErrorEvent) => {
      if (isClerkNetworkError(event.error ?? event.message)) {
        event.preventDefault();
        return;
      }
      recover(event.error ?? event.message, () => event.preventDefault());
    };

    window.addEventListener('unhandledrejection', onUnhandledRejection);
    window.addEventListener('error', onError);
    return () => {
      window.removeEventListener('unhandledrejection', onUnhandledRejection);
      window.removeEventListener('error', onError);
    };
  }, [clerk]);

  return null;
}
