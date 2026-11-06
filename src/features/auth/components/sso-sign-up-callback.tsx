'use client';

import { useEffect, useRef } from 'react';
import { useClerk, useSignUp } from '@clerk/nextjs';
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

export function SsoSignUpCallback({ returnTo: rawReturnTo }: { returnTo?: string }) {
  const clerk = useClerk();
  const { signUp } = useSignUp();
  const handledRef = useRef(false);
  const returnTo = sanitizeDashboardReturnTo(rawReturnTo);

  useEffect(() => {
    const fallbackTimer = window.setTimeout(
      () => window.location.replace(getSignUpUrl(returnTo, false)),
      15_000
    );
    return () => window.clearTimeout(fallbackTimer);
  }, [returnTo]);

  useEffect(() => {
    if (!clerk.loaded || !signUp || handledRef.current) {
      return;
    }

    const fallbackUrl = getSignUpUrl(returnTo, false);
    const accountExistsUrl = getSignUpUrl(returnTo, true);

    void (async () => {
      try {
        // An existing social account is transferable to sign-in. Keep the flows separate.
        if (signUp.isTransferable) {
          handledRef.current = true;
          await signUp.reset();
          window.location.replace(accountExistsUrl);
          return;
        }

        if (signUp.status === 'complete') {
          handledRef.current = true;
          const { error } = await signUp.finalize({
            navigate: ({ decorateUrl }) => {
              const destination = decorateUrl(returnTo);
              window.location.replace(destination);
            }
          });

          if (!error) {
            return;
          }

          await signUp.reset();
          window.location.replace(fallbackUrl);
        }
      } catch {
        handledRef.current = true;
        window.location.replace(fallbackUrl);
      }
    })();
  }, [clerk.loaded, returnTo, signUp]);

  return (
    <main className='bg-background flex min-h-screen items-center justify-center' aria-busy='true'>
      <Spinner className='size-5' />
    </main>
  );
}
