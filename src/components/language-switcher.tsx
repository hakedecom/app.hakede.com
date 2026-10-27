'use client';

import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { getFlagUrl, getLocaleOption, type Locale } from '@/i18n/config';
import { useI18n } from '@/i18n/provider';
import { cn } from '@/lib/utils';
import { LoadingBrandMark } from '@/components/ui/loading-brand-mark';
import { createPortal } from 'react-dom';
import { useEffect, useState } from 'react';
import Image from 'next/image';

type LanguageOverlayState = 'hidden' | 'entering' | 'visible' | 'leaving';

const switchingMessages: Record<Locale, (name: string) => string> = {
  en: (name) => `Switching the selected language to ${name}...`,
  tr: (name) => `Seçili dil ${name} olarak değiştiriliyor...`
};

function waitForTransition(duration: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, duration));
}

function waitForNextPaint(): Promise<void> {
  return new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
  );
}

interface LanguageSwitcherProps {
  className?: string;
  align?: 'start' | 'center' | 'end';
  side?: 'top' | 'right' | 'bottom' | 'left';
}

export function LanguageSwitcher({
  className,
  align = 'end',
  side = 'bottom'
}: LanguageSwitcherProps) {
  const { locale, locales, setLocale, isPending, t } = useI18n();
  const activeLocale = getLocaleOption(locale);
  const [overlayState, setOverlayState] = useState<LanguageOverlayState>('hidden');
  const [targetLocale, setTargetLocale] = useState<Locale | null>(null);
  const [switchingMessage, setSwitchingMessage] = useState('');
  const [hasSeenPending, setHasSeenPending] = useState(false);

  useEffect(() => {
    if (overlayState === 'visible' && isPending) setHasSeenPending(true);
  }, [isPending, overlayState]);

  useEffect(() => {
    if (overlayState === 'visible' && hasSeenPending && !isPending && targetLocale === locale) {
      setOverlayState('leaving');
    }
  }, [hasSeenPending, isPending, locale, overlayState, targetLocale]);

  useEffect(() => {
    if (overlayState !== 'leaving') return;
    const timeout = window.setTimeout(() => {
      setOverlayState('hidden');
      setTargetLocale(null);
      setSwitchingMessage('');
      setHasSeenPending(false);
    }, 500);
    return () => window.clearTimeout(timeout);
  }, [overlayState]);

  async function changeLocale(nextLocale: Locale) {
    if (nextLocale === locale || overlayState !== 'hidden') return;
    const option = getLocaleOption(nextLocale);
    setTargetLocale(nextLocale);
    setSwitchingMessage(switchingMessages[nextLocale](option.nativeLabel));
    setHasSeenPending(false);
    setOverlayState('entering');
    await waitForNextPaint();
    setOverlayState('visible');
    await waitForTransition(350);
    setLocale(nextLocale);
  }

  return (
    <>
      {overlayState !== 'hidden' &&
        createPortal(
          <div
            className={`bg-background text-foreground fixed inset-0 z-[2147483647] flex items-center justify-center transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              overlayState === 'entering'
                ? 'translate-y-full'
                : overlayState === 'leaving'
                  ? '-translate-y-full'
                  : 'translate-y-0'
            }`}
            role='status'
            aria-live='polite'
            aria-label={switchingMessage}
          >
            <LoadingBrandMark mode='fullscreen' />
            <div className='flex flex-col items-center gap-4 text-center'>
              <div className='border-border flex size-12 items-center justify-center rounded-full border'>
                <Icons.spinner className='text-muted-foreground size-5 animate-spin' />
              </div>
              <p className='flex items-center gap-2 text-base font-semibold'>
                {targetLocale ? (
                  <Image
                    src={getFlagUrl(getLocaleOption(targetLocale).flagCode)}
                    alt=''
                    width={22}
                    height={16}
                    loading='lazy'
                    unoptimized
                    draggable='false'
                    className='rounded-[2px]'
                  />
                ) : null}
                <span>{switchingMessage}</span>
              </p>
            </div>
          </div>,
          document.body
        )}
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type='button'
              variant='outline'
              className={cn(
                'h-9 justify-between gap-2 rounded-md border px-3 text-sm shadow-none',
                className
              )}
              disabled={isPending}
            />
          }
        >
          <span className='flex min-w-0 items-center gap-2'>
            <Image
              src={getFlagUrl(activeLocale.flagCode)}
              alt=''
              width={18}
              height={14}
              loading='lazy'
              unoptimized
              draggable='false'
              className='rounded-[2px]'
            />
            <span className='truncate'>{activeLocale.nativeLabel}</span>
          </span>
          <Icons.chevronDown className='text-muted-foreground h-3.5 w-3.5 shrink-0' />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align={align}
          side={side}
          sideOffset={8}
          className='min-w-[220px] rounded-xl p-1.5 shadow-none'
        >
          <DropdownMenuRadioGroup
            value={locale}
            onValueChange={(value) => {
              void changeLocale(value as Locale);
            }}
          >
            {locales.map((option) => (
              <DropdownMenuRadioItem
                key={option.code}
                value={option.code}
                className='gap-2 rounded-lg px-2.5 py-2 text-sm'
              >
                <Image
                  src={getFlagUrl(option.flagCode)}
                  alt=''
                  width={18}
                  height={14}
                  loading='lazy'
                  unoptimized
                  draggable='false'
                  className='rounded-[2px]'
                />
                <span className='flex-1'>{option.nativeLabel}</span>
                <span className='sr-only'>
                  {t('languageSwitcher.currentLocale')} {option.label}
                </span>
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
