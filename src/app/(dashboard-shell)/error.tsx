'use client';

import { InternalApiOffline } from '@/components/internal-api-offline';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n/provider';
import { INTERNAL_API_UNAVAILABLE } from '@/lib/internal-api-error';
import * as Sentry from '@sentry/nextjs';
import { useEffect, useTransition } from 'react';
import { useRouter } from 'next/navigation';

export default function DashboardShellError({ error, reset }: { error: Error; reset: () => void }) {
  const { t } = useI18n();
  const router = useRouter();
  const [isRetrying, startTransition] = useTransition();

  useEffect(() => {
    if (error.message !== INTERNAL_API_UNAVAILABLE) {
      Sentry.captureException(error, { tags: { boundary: 'dashboard-shell' } });
    }
  }, [error]);

  function retry() {
    startTransition(() => {
      router.refresh();
      reset();
    });
  }

  if (error.message === INTERNAL_API_UNAVAILABLE) return <InternalApiOffline />;

  return (
    <main className='bg-background text-foreground fixed inset-0 grid place-items-center px-6'>
      <section className='w-full max-w-md text-center' role='alert'>
        <Icons.alertCircle className='text-destructive mx-auto size-8' aria-hidden />
        <h1 className='mt-4 text-lg font-semibold'>{t('errors.dashboard.title')}</h1>
        <p className='text-muted-foreground mt-2 text-sm'>{t('errors.dashboard.description')}</p>
        <Button className='mt-6' onClick={retry} disabled={isRetrying}>
          {isRetrying ? <Icons.spinner className='mr-2 size-4 animate-spin' aria-hidden /> : null}
          {isRetrying ? t('localizedMisc.retrying') : t('errors.dashboard.retry')}
        </Button>
      </section>
    </main>
  );
}
