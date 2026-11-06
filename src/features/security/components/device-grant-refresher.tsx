'use client';

import { deviceGrantFailureDisposition, renewDeviceGrant } from '@/features/security/device-key';
import { useEffect, useRef } from 'react';
import { useAuth } from '@clerk/nextjs';
import { useQueryClient } from '@tanstack/react-query';

const REFRESH_INTERVAL_MS = 4 * 60 * 1000;
const RETRY_INTERVAL_MS = 5 * 1000;

/** Renews the short-lived, HttpOnly dashboard grant without interrupting a trusted browser. */
export function DeviceGrantRefresher() {
  const { isLoaded, isSignedIn } = useAuth();
  const queryClient = useQueryClient();
  const refreshTimer = useRef<number | null>(null);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;

    let cancelled = false;
    let inFlight = false;
    let stopped = false;

    function scheduleRefresh(delay: number) {
      if (refreshTimer.current !== null) window.clearTimeout(refreshTimer.current);
      refreshTimer.current = window.setTimeout(() => void refresh(), delay);
    }

    async function refresh() {
      if (cancelled || inFlight || stopped) return;
      inFlight = true;
      try {
        await renewDeviceGrant();
        if (cancelled) return;
        scheduleRefresh(REFRESH_INTERVAL_MS);
        await queryClient.refetchQueries({
          type: 'active',
          predicate: (query) => query.state.status === 'error'
        });
      } catch (error) {
        if (cancelled) return;
        if (process.env.NODE_ENV === 'development') {
          console.warn('[AuthDebug] device grant refresh failed', {
            reason: error instanceof Error ? error.message : 'DEVICE_RUNTIME_FAILURE'
          });
        }
        if (deviceGrantFailureDisposition(error) === 'retry') {
          scheduleRefresh(RETRY_INTERVAL_MS);
        } else {
          stopped = true;
        }
      } finally {
        inFlight = false;
      }
    }

    function refreshWhenAvailable() {
      if (!stopped && document.visibilityState === 'visible' && navigator.onLine) void refresh();
    }

    void refresh();
    window.addEventListener('focus', refreshWhenAvailable);
    window.addEventListener('online', refreshWhenAvailable);
    window.addEventListener('pageshow', refreshWhenAvailable);
    document.addEventListener('visibilitychange', refreshWhenAvailable);

    return () => {
      cancelled = true;
      if (refreshTimer.current !== null) window.clearTimeout(refreshTimer.current);
      window.removeEventListener('focus', refreshWhenAvailable);
      window.removeEventListener('online', refreshWhenAvailable);
      window.removeEventListener('pageshow', refreshWhenAvailable);
      document.removeEventListener('visibilitychange', refreshWhenAvailable);
    };
  }, [isLoaded, isSignedIn, queryClient]);

  return null;
}
