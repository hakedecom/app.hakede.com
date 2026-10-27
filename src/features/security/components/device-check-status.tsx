'use client';

import { Button } from '@/components/ui/button';
import { LoadingBrandMark } from '@/components/ui/loading-brand-mark';
import { Spinner } from '@/components/ui/spinner';
import { useI18n } from '@/i18n/provider';

interface DeviceCheckStatusProps {
  failed?: boolean;
  onRetry?: () => void;
}

export function DeviceCheckStatus({ failed = false, onRetry }: DeviceCheckStatusProps) {
  const { t } = useI18n();

  return (
    <main className='bg-background flex min-h-screen items-center justify-center px-4 py-10'>
      {!failed && <LoadingBrandMark mode='fullscreen' />}
      <section
        className='flex w-full max-w-md flex-col items-center gap-7 text-center'
        aria-busy={!failed}
      >
        {failed ? (
          <>
            <div className='space-y-3'>
              <h1 className='text-2xl font-semibold tracking-tight'>
                {t('auth.deviceCheck.failedTitle')}
              </h1>
              <p className='text-muted-foreground text-sm leading-6'>
                {t('auth.deviceCheck.failedDescription')}
              </p>
            </div>
            <Button variant='outline' onClick={onRetry}>
              {t('auth.deviceCheck.retry')}
            </Button>
          </>
        ) : (
          <Spinner className='text-muted-foreground size-6' aria-label={t('common.loading')} />
        )}
      </section>
    </main>
  );
}
