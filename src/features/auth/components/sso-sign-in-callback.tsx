'use client';

import { useEffect, useRef } from 'react';
import { useClerk, useSignIn } from '@clerk/nextjs';
import { Spinner } from '@/components/ui/spinner';
import { sanitizeDashboardReturnTo } from '@/features/security/dashboard-return-to';

function getSignInUrl(returnTo: string, failed: boolean): string {
  const params = new URLSearchParams();

  if (failed) {
    params.set('sso', 'failed');
  }

  if (returnTo !== '/dashboard/overview') {
    params.set('returnTo', returnTo);
  }

  const query = params.toString();
  return query ? `/auth/sign-in?${query}` : '/auth/sign-in';
}

export function SsoSignInCallback({ returnTo: rawReturnTo }: { returnTo?: string }) {
  const clerk = useClerk();
  const { signIn } = useSignIn();
  const handledRef = useRef(false);
  const returnTo = sanitizeDashboardReturnTo(rawReturnTo);

  useEffect(() => {
    const fallbackTimer = window.setTimeout(
      () => window.location.replace(getSignInUrl(returnTo, true)),
      15_000
    );
    return () => window.clearTimeout(fallbackTimer);
  }, [returnTo]);

  useEffect(() => {
    if (!clerk.loaded || !signIn || handledRef.current) {
      return;
    }

    const fallbackUrl = getSignInUrl(returnTo, true);

    void (async () => {
      try {
        // An unassociated social account is transferable to sign-up. This app
        // keeps sign-in and sign-up separate, so cancel the transfer instead.
        if (signIn.isTransferable) {
          handledRef.current = true;
          await signIn.reset();
          window.location.replace(fallbackUrl);
          return;
        }

        if (signIn.status === 'complete') {
          handledRef.current = true;
          const { error } = await signIn.finalize({
            navigate: ({ decorateUrl }) => {
              const destination = decorateUrl(returnTo);
              window.location.replace(destination);
            }
          });

          if (!error) {
            return;
          }

          await signIn.reset();
          window.location.replace(fallbackUrl);
        }
      } catch {
        handledRef.current = true;
        window.location.replace(fallbackUrl);
      }
    })();
  }, [clerk.loaded, returnTo, signIn]);

  return (
    <main className='bg-background flex min-h-screen items-center justify-center' aria-busy='true'>
      <Spinner className='size-5' />
    </main>
  );
}
