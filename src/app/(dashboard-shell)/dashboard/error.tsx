'use client';

import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n/provider';
import * as Sentry from '@sentry/nextjs';
import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { InternalApiOffline } from '@/components/internal-api-offline';
import { INTERNAL_API_UNAVAILABLE } from '@/lib/internal-api-error';

export default function DashboardError({ error, reset }: { error: Error; reset: () => void }) {
  const { t } = useI18n();
  const router = useRouter();
  const [eventId, setEventId] = useState<string | undefined>();
  const [isRetrying, startTransition] = useTransition();

  useEffect(() => {
    setEventId(Sentry.captureException(error, { tags: { boundary: 'dashboard' } }));
  }, [error]);

  const retry = () => {
    startTransition(() => {
      router.refresh();
      reset();
    });
  };

  if (error.message === INTERNAL_API_UNAVAILABLE) return <InternalApiOffline />;

  return (
    <main className='flex min-h-[60vh] flex-1 items-center justify-center px-6'>
      <section className='w-full max-w-md rounded-xl border bg-card p-6 text-center shadow-sm'>
        <Icons.alertCircle className='text-destructive mx-auto size-8' aria-hidden='true' />
        <h1 className='mt-4 text-lg font-semibold'>{t('errors.dashboard.title')}</h1>
        <p className='text-muted-foreground mt-2 text-sm'>{t('errors.dashboard.description')}</p>
        {eventId ? (
          <p className='text-muted-foreground mt-3 break-all font-mono text-xs'>
            {t('errors.dashboard.reference')}: {eventId}
          </p>
        ) : null}
        <Button className='mt-6' onClick={retry} disabled={isRetrying}>
          {isRetrying ? <Icons.spinner className='mr-2 size-4 animate-spin' /> : null}
          {t('errors.dashboard.retry')}
        </Button>
      </section>
    </main>
  );
}
