'use client';

import { useEffect, useRef } from 'react';
import { useClerk, useSignIn } from '@clerk/nextjs';
import { useRouter, useSearchParams } from 'next/navigation';
import { Spinner } from '@/components/ui/spinner';
import { sanitizeDashboardReturnTo } from '@/features/security/dashboard-return-to';

function getSignInUrl(returnTo: string, accountNotFound: boolean): string {
  const params = new URLSearchParams();

  if (accountNotFound) {
    params.set('sso', 'account-not-found');
  }

  if (returnTo !== '/dashboard/overview') {
    params.set('returnTo', returnTo);
  }

  const query = params.toString();
  return query ? `/auth/sign-in?${query}` : '/auth/sign-in';
}

export function SsoSignInCallback() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const clerk = useClerk();
  const { signIn } = useSignIn();
  const handledRef = useRef(false);
  const returnTo = sanitizeDashboardReturnTo(searchParams.get('returnTo'));

  useEffect(() => {
    if (!clerk.loaded || !signIn || handledRef.current) {
      return;
    }

    handledRef.current = true;

    void (async () => {
      // An unassociated social account is transferable to sign-up. This app
      // keeps sign-in and sign-up separate, so cancel the transfer instead.
      if (signIn.isTransferable) {
        await signIn.reset();
        router.replace(getSignInUrl(returnTo, true));
        return;
      }

      if (signIn.status === 'complete') {
        const { error } = await signIn.finalize({
          navigate: ({ decorateUrl }) => {
            const destination = decorateUrl(returnTo);
            if (destination.startsWith('http')) {
              window.location.assign(destination);
              return;
            }
            router.replace(destination);
          }
        });

        if (!error) {
          return;
        }
      }

      await signIn.reset();
      router.replace(getSignInUrl(returnTo, false));
    })();
  }, [clerk.loaded, returnTo, router, signIn]);

  return (
    <main className='bg-background flex min-h-screen items-center justify-center' aria-busy='true'>
      <Spinner className='size-5' />
    </main>
  );
}
