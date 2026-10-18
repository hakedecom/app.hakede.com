'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useClerk } from '@clerk/nextjs';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { useI18n } from '@/i18n/provider';

/** Clears any stale Clerk client state before rendering the sign-in flow again. */
export function SessionRevokedPage() {
  const clerk = useClerk();
  const { t } = useI18n();
  const hasStartedRef = useRef(false);
  const redirectToSignIn = useCallback(() => {
    window.location.replace('/auth/sign-in');
  }, []);

  useEffect(() => {
    if (hasStartedRef.current) {
      return;
    }

    hasStartedRef.current = true;
    const fallbackTimer = window.setTimeout(redirectToSignIn, 2000);

    void clerk
      .signOut()
      .catch(() => undefined)
      .finally(() => {
        window.setTimeout(redirectToSignIn, 400);
      });

    return () => window.clearTimeout(fallbackTimer);
  }, [clerk, redirectToSignIn]);

  return (
    <main
      className='bg-background flex min-h-screen items-center justify-center px-4 py-10'
      aria-busy='true'
    >
      <div className='w-full max-w-md space-y-5 text-center'>
        <Spinner className='mx-auto size-6' aria-hidden='true' />
        <div className='space-y-2'>
          <h1 className='text-xl font-semibold'>{t('auth.sessionRevoked.title')}</h1>
          <p className='text-muted-foreground text-sm'>{t('auth.sessionRevoked.description')}</p>
          <p className='text-muted-foreground text-sm' role='status' aria-live='polite'>
            {t('auth.sessionRevoked.redirecting')}
          </p>
        </div>
        <Button variant='outline' onClick={redirectToSignIn}>
          {t('auth.sessionRevoked.signIn')}
        </Button>
      </div>
    </main>
  );
}
