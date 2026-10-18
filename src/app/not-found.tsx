'use client';

import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n/provider';

export default function NotFound() {
  const router = useRouter();
  const { t } = useI18n();

  return (
    <div className='absolute top-1/2 left-1/2 mb-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center text-center'>
      <span className='from-foreground bg-linear-to-b to-transparent bg-clip-text text-[10rem] leading-none font-extrabold text-transparent'>
        404
      </span>
      <h2 className='font-heading my-2 text-2xl font-bold'>{t('localizedMisc.notFoundTitle')}</h2>
      <p>{t('localizedMisc.notFoundDescription')}</p>
      <div className='mt-8 flex justify-center gap-2'>
        <Button onClick={() => router.back()} variant='default' size='lg'>
          {t('common.back')}
        </Button>
        <Button onClick={() => router.push('/dashboard')} variant='ghost' size='lg'>
          {t('localizedMisc.backToHome')}
        </Button>
      </div>
    </div>
  );
}
