'use client';

import { establishDeviceGrant } from '@/features/security/device-key';
import { useEffect } from 'react';

const REFRESH_INTERVAL_MS = 4 * 60 * 1000;

/** Renews the short-lived, HttpOnly dashboard grant without interrupting a trusted browser. */
export function DeviceGrantRefresher() {
  useEffect(() => {
    let cancelled = false;

    async function refresh() {
      try {
        await establishDeviceGrant({ allowEnrollment: false });
      } catch {
        if (!cancelled) window.location.assign('/security/device-check');
      }
    }

    void refresh();
    const interval = window.setInterval(() => void refresh(), REFRESH_INTERVAL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, []);

  return null;
}
