'use client';

import { useI18n } from '@/i18n/provider';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

export function HelpTooltip({
  titleKey,
  descriptionKey
}: {
  titleKey: string;
  descriptionKey: string;
}) {
  const { t } = useI18n();

  return (
    <TooltipProvider delay={150}>
      <Tooltip>
        <TooltipTrigger
          render={
            <button
              type='button'
              className='text-muted-foreground -ml-1 inline-flex size-5 cursor-pointer items-center justify-center rounded-md p-0 align-[-4px] focus-visible:ring-2 focus-visible:ring-blue-500'
              aria-label={t(titleKey)}
            >
              <svg
                xmlns='http://www.w3.org/2000/svg'
                width='1em'
                height='1em'
                fill='currentColor'
                viewBox='0 0 256 256'
                className='size-4'
                aria-hidden='true'
              >
                <path d='M140,180a12,12,0,1,1-12-12A12,12,0,0,1,140,180ZM128,72c-22.06,0-40,16.15-40,36v4a8,8,0,0,0,16,0v-4c0-11,10.77-20,24-20s24,9,24,20-10.77,20-24,20a8,8,0,0,0-8,8v8a8,8,0,0,0,16,0v-.72c18.24-3.35,32-17.9,32-35.28C168,88.15,150.06,72,128,72Zm104,56A104,104,0,1,1,128,24,104.11,104.11,0,0,1,232,128Zm-16,0a88,88,0,1,0-88,88A88.1,88.1,0,0,0,216,128Z' />
              </svg>
            </button>
          }
        />
        <TooltipContent
          side='top'
          align='start'
          className='max-w-[290px] flex-col items-start gap-1 border border-blue-500 bg-card p-3 text-card-foreground shadow-lg shadow-blue-500/15'
        >
          <strong className='text-xs'>{t(titleKey)}</strong>
          <span className='text-muted-foreground text-xs leading-5'>{t(descriptionKey)}</span>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
