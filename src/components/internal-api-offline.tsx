'use client';

import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n/provider';
import Image from 'next/image';
import { useState } from 'react';

export function InternalApiOffline() {
  const { t } = useI18n();
  const [retrying, setRetrying] = useState(false);

  function retry() {
    setRetrying(true);
    window.location.reload();
  }

  return (
    <main className='bg-background text-foreground fixed inset-0 z-[2147483647] grid place-items-center px-6'>
      <Image
        src='/brand/favicon-mark-navy.svg'
        alt=''
        width={512}
        height={512}
        aria-hidden='true'
        className='pointer-events-none fixed right-5 bottom-5 size-12 opacity-50 dark:brightness-0 dark:invert'
      />
      <section className='w-full max-w-md text-center' role='alert'>
        <div className='border-border bg-card mx-auto flex size-12 items-center justify-center rounded-full border'>
          <Icons.alertCircle className='text-muted-foreground size-5' aria-hidden />
        </div>
        <h1 className='mt-5 text-xl font-semibold'>{t('errors.offline.title')}</h1>
        <p className='text-muted-foreground mt-2 text-sm'>{t('errors.offline.description')}</p>
        <Button className='mt-6' onClick={retry} disabled={retrying}>
          {retrying ? <Icons.spinner className='mr-2 size-4 animate-spin' aria-hidden /> : null}
          {retrying ? t('localizedMisc.retrying') : t('errors.offline.retry')}
        </Button>
      </section>
    </main>
  );
}
