'use client';

import { establishDeviceGrant } from '@/features/security/device-key';
import { useEffect } from 'react';
import { useAuth } from '@clerk/nextjs';

const REFRESH_INTERVAL_MS = 4 * 60 * 1000;

/** Renews the short-lived, HttpOnly dashboard grant without interrupting a trusted browser. */
export function DeviceGrantRefresher() {
  const { isLoaded, isSignedIn } = useAuth();

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;

    let cancelled = false;
    let inFlight = false;

    async function refresh() {
      if (cancelled || inFlight) return;
      inFlight = true;
      try {
        await establishDeviceGrant({ allowEnrollment: false });
      } catch (error) {
        if (cancelled) return;
        if (process.env.NODE_ENV === 'development') {
          console.warn('[AuthDebug] device grant refresh failed', {
            reason: error instanceof Error ? error.message : 'DEVICE_RUNTIME_FAILURE'
          });
        }
      } finally {
        inFlight = false;
      }
    }

    void refresh();
    const interval = window.setInterval(() => void refresh(), REFRESH_INTERVAL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [isLoaded, isSignedIn]);

  return null;
}
