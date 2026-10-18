'use client';

import { establishDeviceGrant } from '@/features/security/device-key';
import { DeviceCheckStatus } from './device-check-status';
import { useEffect, useState } from 'react';
import { useAuth } from '@clerk/nextjs';

export function DeviceCheck({ returnTo }: { returnTo: string }) {
  const { isLoaded, isSignedIn } = useAuth();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      window.location.replace('/auth/sign-in');
      return;
    }

    let cancelled = false;

    async function verifyDevice() {
      try {
        await establishDeviceGrant({ allowEnrollment: true });
        if (!cancelled) window.location.assign(returnTo);
      } catch (error) {
        if (process.env.NODE_ENV === 'development') {
          console.warn('[AuthDebug] device enrollment failed', {
            reason: error instanceof Error ? error.message : 'DEVICE_RUNTIME_FAILURE'
          });
        }
        const sessionRevoked = error instanceof Error && error.message === 'DEVICE_VERIFY_HTTP_401';
        if (sessionRevoked) {
          await fetch('/api/security/device/logout', {
            method: 'POST',
            credentials: 'same-origin',
            cache: 'no-store'
          }).catch(() => undefined);
          if (!cancelled) window.location.assign('/auth/session-revoked');
        } else if (!cancelled) {
          setFailed(true);
        }
      }
    }

    void verifyDevice();

    return () => {
      cancelled = true;
    };
  }, [isLoaded, isSignedIn, returnTo, attempt]);

  return (
    <DeviceCheckStatus
      failed={failed}
      onRetry={() => {
        setFailed(false);
        setAttempt((current) => current + 1);
      }}
    />
  );
}
