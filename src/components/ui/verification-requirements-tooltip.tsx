'use client';

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useI18n } from '@/i18n/provider';

type VerificationStep =
  | 'productInformation'
  | 'identityVerification'
  | 'businessVerification'
  | 'bankVerification';

const requirementCounts: Record<VerificationStep, number> = {
  productInformation: 5,
  identityVerification: 3,
  businessVerification: 4,
  bankVerification: 5
};

export function VerificationRequirementsTooltip({ stepKey }: { stepKey: VerificationStep }) {
  const { t } = useI18n();

  return (
    <TooltipProvider delay={150}>
      <Tooltip>
        <TooltipTrigger
          render={
            <button
              type='button'
              className='-ml-1 inline-flex size-5 cursor-pointer items-center justify-center rounded-md p-0 text-muted-foreground align-[-4px] hover:text-foreground focus-visible:ring-2 focus-visible:ring-blue-500'
              aria-label={t('verification.requirements.ariaLabel')}
            />
          }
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
        </TooltipTrigger>
        <TooltipContent
          side='bottom'
          align='start'
          sideOffset={8}
          className='w-[320px] flex-col items-stretch gap-0 border-border bg-background p-0 text-foreground shadow-xl'
        >
          <div className='space-y-1 border-b px-3.5 py-3'>
            <strong className='block text-sm'>{t('verification.requirements.title')}</strong>
            <span className='block text-xs leading-5 text-muted-foreground'>
              {t('verification.requirements.subtitle')}
            </span>
          </div>
          <ul className='space-y-2.5 px-3.5 py-3 text-sm leading-5 text-muted-foreground'>
            {Array.from({ length: requirementCounts[stepKey] }, (_, index) => (
              <li key={index} className='flex items-start gap-2'>
                <span className='mt-2 size-1 shrink-0 rounded-full bg-muted-foreground/80' />
                <span>{t(`verification.requirements.items.${stepKey}.${index + 1}`)}</span>
              </li>
            ))}
          </ul>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
