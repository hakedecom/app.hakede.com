'use client';

import { renewDeviceGrant } from '@/features/security/device-key';
import { useEffect } from 'react';

export function SilentDeviceGrantRecovery({ returnTo }: { returnTo: string }) {
  useEffect(() => {
    let cancelled = false;

    async function recover() {
      try {
        await renewDeviceGrant();
        if (!cancelled) window.location.replace(returnTo);
      } catch (error) {
        if (cancelled) return;

        const reason = error instanceof Error ? error.message : 'DEVICE_RUNTIME_FAILURE';
        if (process.env.NODE_ENV === 'development') {
          console.warn('[AuthDebug] silent device grant recovery failed', { reason });
        }

        if (reason === 'DEVICE_CHALLENGE_HTTP_401' || reason === 'DEVICE_VERIFY_HTTP_401') {
          window.location.replace(`/auth/session-revoked?returnTo=${encodeURIComponent(returnTo)}`);
          return;
        }

        window.location.replace(`/security/device-check?returnTo=${encodeURIComponent(returnTo)}`);
      }
    }

    void recover();
    return () => {
      cancelled = true;
    };
  }, [returnTo]);

  return null;
}
