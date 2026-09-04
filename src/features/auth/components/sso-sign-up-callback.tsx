'use client';

import { useEffect, useRef } from 'react';
import { useClerk, useSignUp } from '@clerk/nextjs';
import { useRouter, useSearchParams } from 'next/navigation';
import { Spinner } from '@/components/ui/spinner';
import { sanitizeDashboardReturnTo } from '@/features/security/dashboard-return-to';

function getSignUpUrl(returnTo: string, accountExists: boolean): string {
  const params = new URLSearchParams();

  if (accountExists) {
    params.set('sso', 'account-exists');
  }

  if (returnTo !== '/dashboard/overview') {
    params.set('returnTo', returnTo);
  }

  const query = params.toString();
  return query ? `/auth/sign-up?${query}` : '/auth/sign-up';
}

export function SsoSignUpCallback() {
  const clerk = useClerk();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { signUp } = useSignUp();
  const handledRef = useRef(false);
  const returnTo = sanitizeDashboardReturnTo(searchParams.get('returnTo'));

  useEffect(() => {
    if (!clerk.loaded || !signUp || handledRef.current) {
      return;
    }

    handledRef.current = true;

    void (async () => {
      // An existing social account is transferable to sign-in. Keep the flows separate.
      if (signUp.isTransferable) {
        await signUp.reset();
        router.replace(getSignUpUrl(returnTo, true));
        return;
      }

      if (signUp.status === 'complete') {
        const { error } = await signUp.finalize({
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

      await signUp.reset();
      router.replace(getSignUpUrl(returnTo, false));
    })();
  }, [clerk.loaded, returnTo, router, signUp]);

  return (
    <main className='bg-background flex min-h-screen items-center justify-center' aria-busy='true'>
      <Spinner className='size-5' />
    </main>
  );
}
