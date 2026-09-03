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

  return (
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
          <img
            src={getFlagUrl(activeLocale.flagCode)}
            alt=''
            loading='lazy'
            draggable='false'
            className='rounded-[2px]'
            style={{ width: '1.15em', height: 'auto' }}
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
            setLocale(value as Locale);
          }}
        >
          {locales.map((option) => (
            <DropdownMenuRadioItem
              key={option.code}
              value={option.code}
              className='gap-2 rounded-lg px-2.5 py-2 text-sm'
            >
              <img
                src={getFlagUrl(option.flagCode)}
                alt=''
                loading='lazy'
                draggable='false'
                className='rounded-[2px]'
                style={{ width: '1.15em', height: 'auto' }}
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
  );
}
