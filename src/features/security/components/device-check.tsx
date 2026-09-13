'use client';

import { establishDeviceGrant } from '@/features/security/device-key';
import { useEffect } from 'react';

export function DeviceCheck({ returnTo }: { returnTo: string }) {
  useEffect(() => {
    let cancelled = false;

    async function verifyDevice() {
      try {
        await establishDeviceGrant({ allowEnrollment: true });
        if (!cancelled) window.location.assign(returnTo);
      } catch {
        await fetch('/api/security/device/logout', {
          method: 'POST',
          credentials: 'same-origin',
          cache: 'no-store'
        }).catch(() => undefined);
        if (!cancelled) window.location.assign('/auth/session-revoked');
      }
    }

    void verifyDevice();

    return () => {
      cancelled = true;
    };
  }, [returnTo]);

  return null;
}
