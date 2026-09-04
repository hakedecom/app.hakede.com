'use client';

import { useEffect, useRef } from 'react';
import { useClerk } from '@clerk/nextjs';
import { Spinner } from '@/components/ui/spinner';

/** Clears any stale Clerk client state before rendering the sign-in flow again. */
export function SessionRevokedPage() {
  const clerk = useClerk();
  const hasStartedRef = useRef(false);

  useEffect(() => {
    if (hasStartedRef.current) {
      return;
    }

    hasStartedRef.current = true;
    void clerk
      .signOut({ redirectUrl: '/auth/sign-in' })
      .catch(() => window.location.replace('/auth/sign-in'));
  }, [clerk]);

  return (
    <main className='bg-background flex min-h-screen items-center justify-center' aria-busy='true'>
      <Spinner className='size-5' />
    </main>
  );
}
