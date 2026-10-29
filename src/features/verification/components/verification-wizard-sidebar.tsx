'use client';

import { cn } from '@/lib/utils';
import { Icons } from '@/components/icons';
import { useI18n } from '@/i18n/provider';
import {
  canStartIdentityVerification,
  isIdentityVerificationLocked,
  isVerificationStepReady,
  isVerificationStepLocked,
  type VerificationCaseStatus
} from '@/features/verification/case-status';

export type VerificationWizardStep =
  | 'productInformation'
  | 'identityVerification'
  | 'businessVerification'
  | 'bankVerification';

export function VerificationWizardSidebar({
  currentStep,
  steps,
  statuses,
  onStepChange
}: {
  currentStep: VerificationWizardStep;
  steps: VerificationWizardStep[];
  statuses: Partial<Record<VerificationWizardStep, string | null>>;
  onStepChange?: (step: VerificationWizardStep) => void;
}) {
  const { t, locale } = useI18n();
  const statusText = {
    inProgress: locale === 'tr' ? 'Devam ediyor' : 'In progress',
    ready: locale === 'tr' ? 'Hazır' : 'Ready',
    notStarted: locale === 'tr' ? 'Başlanmadı' : 'Not started',
    locked: locale === 'tr' ? 'Kilitli' : 'Locked'
  };

  return (
    <aside className='absolute inset-y-0 left-0 z-10 hidden w-80 shrink-0 border-r bg-background px-6 py-8 lg:block'>
      <div className='mb-6 space-y-1'>
        <div className='text-sm font-semibold'>{t('verification.steps.title')}</div>
        <div className='text-xs text-muted-foreground'>{t('verification.steps.description')}</div>
      </div>
      <nav className='relative space-y-1'>
        <div className='pointer-events-none absolute bottom-7 left-[19px] top-7 w-px bg-border' />
        {steps.map((step) => {
          const status = statuses[step];
          const isCurrent = step === currentStep;
          const isApproved = status === 'approved';
          const isReady = status === 'draft';
          const isUnstartedBusinessStep =
            step === 'businessVerification' && (!status || status === 'disabled');
          const isLocked =
            !isUnstartedBusinessStep &&
            ((step === 'identityVerification'
              ? isIdentityVerificationLocked(status as VerificationCaseStatus | null | undefined)
              : isVerificationStepLocked(status as VerificationCaseStatus | null | undefined)) ||
              !canEnterStep(step, statuses));
          const readyIdentityIsLocked = step === 'identityVerification' && isReady && isLocked;
          const Icon = readyIdentityIsLocked
            ? Icons.lock
            : isApproved || isReady
              ? Icons.check
              : isLocked
                ? Icons.lock
                : Icons.circle;

          return (
            <button
              key={step}
              type='button'
              className={cn(
                'flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition-colors',
                isCurrent ? 'bg-[#f5f5f5] dark:bg-muted' : 'hover:bg-muted/60',
                isLocked && 'cursor-not-allowed opacity-50'
              )}
              disabled={isLocked || !onStepChange}
              onClick={() => onStepChange?.(step)}
            >
              <span
                className={cn(
                  'relative z-10 mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border bg-background',
                  isCurrent && 'border-amber-400 text-amber-400',
                  isApproved && 'border-emerald-500 text-emerald-500',
                  isReady && 'border-blue-500 text-blue-500',
                  isLocked && 'border-muted-foreground/60 text-muted-foreground',
                  !isCurrent &&
                    !isApproved &&
                    !isReady &&
                    !isLocked &&
                    'border-muted-foreground/50 text-muted-foreground'
                )}
              >
                <Icon className='size-3' />
              </span>
              <span className='min-w-0'>
                <span
                  className={cn(
                    'block text-sm font-medium',
                    isCurrent && 'font-semibold text-foreground',
                    isLocked && 'text-muted-foreground'
                  )}
                >
                  {t(`verification.stepItems.${step}.title`)}
                </span>
                <span
                  className={cn(
                    'block text-xs text-muted-foreground',
                    isCurrent && 'text-amber-600 dark:text-amber-300',
                    isApproved && 'text-emerald-600 dark:text-emerald-300',
                    isReady && 'text-blue-600 dark:text-blue-300'
                  )}
                >
                  {isApproved
                    ? t('verification.caseStatuses.approved')
                    : status === 'pending'
                      ? t('verification.caseStatuses.pending')
                      : status === 'changes_requested'
                        ? t('verification.caseStatuses.changes_requested')
                        : status === 'rejected'
                          ? t('verification.caseStatuses.rejected')
                          : status === 'withdrawn'
                            ? t('verification.caseStatuses.withdrawn')
                            : status === 'superseded'
                              ? t('verification.caseStatuses.superseded')
                              : isReady
                                ? statusText.ready
                                : isLocked
                                  ? statusText.locked
                                  : isCurrent
                                    ? statusText.inProgress
                                    : statusText.notStarted}
                </span>
              </span>
            </button>
          );
        })}
      </nav>
      <div className='absolute bottom-8 left-6 right-6 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-700 dark:border-emerald-700/60 dark:bg-emerald-950/40 dark:text-emerald-300'>
        <div className='flex gap-2'>
          <Icons.lock className='mt-0.5 size-3.5 shrink-0' />
          <span>{t('verification.businessForm.securityNotice')}</span>
        </div>
      </div>
    </aside>
  );
}

function canEnterStep(
  step: VerificationWizardStep,
  statuses: Partial<Record<VerificationWizardStep, string | null>>
) {
  if (
    step === 'identityVerification'
      ? isIdentityVerificationLocked(statuses[step] as VerificationCaseStatus | null | undefined)
      : isVerificationStepLocked(statuses[step] as VerificationCaseStatus | null | undefined)
  ) {
    return false;
  }

  if (step === 'identityVerification') {
    return canStartIdentityVerification(
      statuses.productInformation as VerificationCaseStatus | null | undefined
    );
  }

  if (step === 'businessVerification') {
    return isVerificationStepReady(
      statuses.identityVerification as VerificationCaseStatus | null | undefined
    );
  }

  if (step === 'bankVerification') {
    return (
      isVerificationStepReady(
        statuses.identityVerification as VerificationCaseStatus | null | undefined
      ) &&
      isVerificationStepReady(
        statuses.businessVerification as VerificationCaseStatus | null | undefined
      )
    );
  }

  return true;
}
