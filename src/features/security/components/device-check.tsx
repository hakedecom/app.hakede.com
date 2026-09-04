'use client';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { establishDeviceGrant } from '@/features/security/device-key';
import { IconDeviceDesktop, IconShieldLock } from '@tabler/icons-react';
import { useEffect, useEffectEvent, useState } from 'react';

type DeviceCheckState = 'checking' | 'blocked' | 'failed';

export function DeviceCheck({ returnTo }: { returnTo: string }) {
  const [state, setState] = useState<DeviceCheckState>('checking');

  async function verifyDevice() {
    setState('checking');
    try {
      await establishDeviceGrant({ allowEnrollment: true });
      window.location.assign(returnTo);
    } catch (error) {
      if (error instanceof Error && error.message === 'SESSION_REVOKED') {
        window.location.assign('/auth/session-revoked');
        return;
      }
      setState(
        error instanceof Error && error.message === 'DEVICE_NOT_TRUSTED' ? 'blocked' : 'failed'
      );
    }
  }

  const verifyDeviceOnMount = useEffectEvent(() => void verifyDevice());

  useEffect(() => {
    verifyDeviceOnMount();
  }, []);

  return (
    <main className='bg-muted/30 flex min-h-screen items-center justify-center px-4'>
      <section className='bg-background w-full max-w-md rounded-xl border p-7 shadow-sm'>
        <div className='bg-primary/10 text-primary mb-5 flex size-11 items-center justify-center rounded-full'>
          <IconShieldLock className='size-5' />
        </div>
        {state === 'checking' ? (
          <>
            <h1 className='flex items-center gap-2 text-lg font-semibold'>
              <Spinner className='size-4' />
              Cihazınız doğrulanıyor
            </h1>
            <p className='text-muted-foreground mt-2 text-sm'>Güvenli oturumunuz hazırlanıyor.</p>
          </>
        ) : state === 'blocked' ? (
          <>
            <h1 className='text-lg font-semibold'>Bu cihaz tanınmıyor</h1>
            <p className='text-muted-foreground mt-2 text-sm'>
              Hesabınız başka bir cihazla eşleştirilmiş. Güvenlik nedeniyle bu oturum kapatıldı.
            </p>
          </>
        ) : (
          <>
            <h1 className='text-lg font-semibold'>Cihaz doğrulanamadı</h1>
            <p className='text-muted-foreground mt-2 text-sm'>
              Tarayıcınızın site verilerine izin verin ve tekrar deneyin.
            </p>
          </>
        )}
        {state !== 'checking' ? (
          <Button className='mt-6 w-full' onClick={verifyDevice}>
            <IconDeviceDesktop className='mr-2 size-4' />
            Tekrar dene
          </Button>
        ) : null}
      </section>
    </main>
  );
}
