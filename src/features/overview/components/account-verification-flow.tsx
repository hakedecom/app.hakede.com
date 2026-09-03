'use client';

import { useMemo, useState, useTransition } from 'react';
import { toast } from 'sonner';
import { updateBusinessType } from '@/features/auth/actions/update-business-type';
import { type BusinessType } from '@/features/auth/constants/onboarding-options';
import { ProductInformationDialog } from '@/features/overview/components/product-information-dialog';
import { IdentityVerificationDialog } from '@/features/overview/components/identity-verification-dialog';
import { BankVerificationDialog } from '@/features/overview/components/bank-verification-dialog';
import { BusinessVerificationDialog } from '@/features/overview/components/business-verification-dialog';
import {
  canStartBankVerification,
  canStartBusinessVerification,
  canStartIdentityVerification,
  canSubmitVerification,
  type VerificationCaseStatus
} from '@/features/verification/case-status';
import type { ProductInformationDraft } from '@/features/verification/product-information/schema';
import type { BankVerificationDraft } from '@/features/verification/bank/schema';
import { useI18n } from '@/i18n/provider';
import { cn } from '@/lib/utils';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

interface AccountVerificationFlowProps {
  initialBusinessType: BusinessType | null;
  initialProductInformationDraft: ProductInformationDraft | null;
  initialProductInformationDraftSavedAt: string | null;
  initialProductInformationPolicyAccepted: boolean;
  initialBankVerificationDraft: BankVerificationDraft | null;
  initialBusinessVerification: {
    registeredName: string;
    registrationNumber: string;
    taxRegistrationNumber: string;
    directors: {
      name: string;
      identityNumber: string;
      role: 'director' | 'ubo' | 'director_and_ubo';
    }[];
  } | null;
  initialReviewNotes: Record<VerificationStepKey, string | null>;
  initialVerificationStatuses: Record<VerificationStepKey, VerificationCaseStatus | null>;
}

type VerificationStepKey =
  | 'productInformation'
  | 'identityVerification'
  | 'businessVerification'
  | 'bankVerification';

const verificationStepIcons: Record<VerificationStepKey, keyof typeof Icons> = {
  productInformation: 'product',
  identityVerification: 'account',
  businessVerification: 'workspace',
  bankVerification: 'billing'
};

const verificationRequirementCounts: Record<VerificationStepKey, number> = {
  productInformation: 5,
  identityVerification: 3,
  businessVerification: 4,
  bankVerification: 5
};

export function AccountVerificationFlow({
  initialBusinessType,
  initialProductInformationDraft,
  initialProductInformationDraftSavedAt,
  initialProductInformationPolicyAccepted,
  initialBankVerificationDraft,
  initialBusinessVerification,
  initialReviewNotes,
  initialVerificationStatuses
}: AccountVerificationFlowProps) {
  const { t } = useI18n();
  const [savedBusinessType, setSavedBusinessType] = useState<BusinessType | null>(
    initialBusinessType
  );
  const [draftBusinessType, setDraftBusinessType] = useState<BusinessType | null>(
    initialBusinessType
  );
  const [isEditingType, setIsEditingType] = useState(initialBusinessType === null);
  const [errorMessage, setErrorMessage] = useState('');
  const [isPending, startTransition] = useTransition();
  const [verificationStatuses, setVerificationStatuses] = useState(initialVerificationStatuses);

  const verificationSteps = useMemo<VerificationStepKey[]>(() => {
    const requiredSteps: VerificationStepKey[] =
      savedBusinessType === 'registered-business'
        ? ['productInformation', 'identityVerification', 'businessVerification', 'bankVerification']
        : ['productInformation', 'identityVerification', 'bankVerification'];

    return requiredSteps.filter((stepKey) => verificationStatuses[stepKey] !== 'disabled');
  }, [savedBusinessType, verificationStatuses]);

  const completedSteps = verificationSteps.filter(
    (stepKey) => verificationStatuses[stepKey] === 'approved'
  ).length;
  const isVerificationComplete = completedSteps === verificationSteps.length;
  const hasLockedBusinessTypeStep = verificationSteps.some(
    (stepKey) =>
      verificationStatuses[stepKey] === 'pending' || verificationStatuses[stepKey] === 'approved'
  );

  const handleContinue = () => {
    if (!draftBusinessType) {
      setErrorMessage(t('verification.validation.businessTypeRequired'));
      return;
    }

    setErrorMessage('');
    startTransition(async () => {
      const result = await updateBusinessType({ businessType: draftBusinessType });

      if (result.error || !result.businessType) {
        setErrorMessage(t('verification.validation.saveFailed'));
        return;
      }

      setSavedBusinessType(result.businessType);
      setDraftBusinessType(result.businessType);
      setIsEditingType(false);
      toast.success(t('verification.toast.businessTypeUpdated'), {
        position: 'bottom-right'
      });
    });
  };

  const handleEdit = () => {
    setDraftBusinessType(savedBusinessType);
    setErrorMessage('');
    setIsEditingType(true);
  };

  const statusLabel = savedBusinessType
    ? t(`verification.businessTypes.${savedBusinessType}.selected`)
    : t('verification.status.unverified');

  return (
    <div className='space-y-7'>
      {isEditingType ? (
        <div className='rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-sm text-emerald-800'>
          <div className='flex items-start gap-3'>
            <div className='mt-0.5 flex size-5 items-center justify-center rounded-full border border-emerald-400/70 text-emerald-700'>
              <Icons.check className='h-3 w-3' />
            </div>
            <p>{t('verification.banner')}</p>
          </div>
        </div>
      ) : null}

      {savedBusinessType && !isEditingType ? (
        <div className='flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3'>
          <div className='flex items-center gap-3 text-sm text-muted-foreground'>
            <Icons.info className='h-4 w-4' />
            <span>
              {hasLockedBusinessTypeStep ? t('verification.businessTypeLocked') : statusLabel}
            </span>
          </div>
          {hasLockedBusinessTypeStep ? (
            <Button
              variant='outline'
              className='h-8 rounded-lg px-3.5 text-sm'
              nativeButton={false}
              render={<a href='mailto:support@website.com' />}
            >
              {t('common.contactSupport')}
            </Button>
          ) : (
            <Button
              type='button'
              variant='link'
              className='h-auto p-0 text-foreground'
              onClick={handleEdit}
            >
              <Icons.edit className='mr-1 h-3.5 w-3.5' />
              {t('verification.actions.edit')}
            </Button>
          )}
        </div>
      ) : null}

      {isEditingType ? (
        <section className='space-y-5'>
          <div className='space-y-1.5'>
            <h2 className='text-xl font-semibold tracking-tight'>
              {t('verification.selector.title')}
            </h2>
            <p className='max-w-4xl text-sm leading-6 text-muted-foreground'>
              {t('verification.selector.description')}
            </p>
          </div>

          <Card className='rounded-xl border-border shadow-none'>
            <CardContent className='space-y-5 p-5'>
              <div className='text-sm font-medium'>{t('verification.selector.question')}</div>

              <RadioGroup
                value={draftBusinessType ?? ''}
                onValueChange={(value) => {
                  setDraftBusinessType(value as BusinessType);
                  setErrorMessage('');
                }}
                className='grid gap-4 xl:grid-cols-2'
              >
                {(['individual', 'registered-business'] as const).map((value) => {
                  const isSelected = draftBusinessType === value;

                  return (
                    <label
                      key={value}
                      htmlFor={`business-type-${value}`}
                      className={cn(
                        'flex min-h-28 cursor-pointer gap-3 rounded-xl border px-4 py-3.5 transition-colors',
                        isSelected
                          ? 'border-primary bg-primary/4'
                          : 'border-border bg-background hover:border-foreground/20'
                      )}
                    >
                      <RadioGroupItem
                        id={`business-type-${value}`}
                        value={value}
                        aria-label={t(`verification.businessTypes.${value}.title`)}
                        className='mt-1'
                      />
                      <div className='space-y-2'>
                        <div className='text-sm font-semibold'>
                          {t(`verification.businessTypes.${value}.title`)}
                        </div>
                        <ul className='space-y-1.5 text-sm leading-6 text-muted-foreground'>
                          {[1, 2, 3].map((index) => (
                            <li key={index}>
                              • {t(`verification.businessTypes.${value}.points.${index}`)}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </label>
                  );
                })}
              </RadioGroup>

              {errorMessage ? <p className='text-sm text-destructive'>{errorMessage}</p> : null}
            </CardContent>
          </Card>

          <div className='flex justify-end'>
            <Button
              type='button'
              onClick={handleContinue}
              disabled={isPending}
              className='h-9 min-w-24 rounded-xl px-4'
            >
              {isPending ? t('verification.actions.saving') : t('verification.actions.continue')}
            </Button>
          </div>
        </section>
      ) : null}

      {!isEditingType && savedBusinessType ? (
        <div className='space-y-4'>
          {isVerificationComplete ? (
            <div className='flex items-center gap-4 rounded-xl border border-emerald-300 bg-emerald-50/70 px-6 py-6 text-emerald-950 dark:border-emerald-700 dark:bg-[linear-gradient(90deg,oklch(0.24_0.07_160),oklch(0.12_0.01_160)_44%,oklch(0.1_0_0))] dark:text-emerald-50'>
              <div className='flex size-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white dark:bg-emerald-400 dark:text-emerald-950'>
                <Icons.check className='size-4' />
              </div>
              <div className='space-y-1'>
                <div className='text-sm font-semibold'>
                  {t('verification.steps.completedTitle')}
                </div>
                <p className='text-sm text-emerald-900/75 dark:text-emerald-200/75'>
                  {t('verification.steps.completedDescription')}
                </p>
              </div>
            </div>
          ) : (
            <Card className='rounded-xl border-border shadow-none'>
              <CardContent className='flex items-center gap-4 p-5'>
                <div className='flex size-12 items-center justify-center rounded-full border border-border text-sm font-semibold'>
                  {completedSteps}/{verificationSteps.length}
                </div>
                <div className='space-y-1'>
                  <div className='text-lg font-semibold'>{t('verification.steps.title')}</div>
                  <p className='text-sm text-muted-foreground'>
                    {t('verification.steps.description')}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          <div className='space-y-4'>
            {verificationSteps.map((stepKey) => {
              const iconKey = verificationStepIcons[stepKey];
              const status = verificationStatuses[stepKey];
              const isSubmittable = canSubmitVerification(status);
              const meetsPrerequisite =
                stepKey === 'identityVerification'
                  ? canStartIdentityVerification(verificationStatuses.productInformation)
                  : stepKey === 'businessVerification'
                    ? canStartBusinessVerification(verificationStatuses.identityVerification)
                    : stepKey === 'bankVerification'
                      ? canStartBankVerification(
                          savedBusinessType === 'registered-business'
                            ? verificationStatuses.businessVerification
                            : verificationStatuses.identityVerification
                        )
                      : true;
              const StepIcon = Icons[iconKey];

              return (
                <Card
                  key={stepKey}
                  className={cn(
                    'rounded-xl border-border shadow-none',
                    !meetsPrerequisite && 'border-muted bg-muted/40 text-muted-foreground'
                  )}
                >
                  <CardContent className='flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between'>
                    <div className='flex items-start gap-3'>
                      <div className='relative flex size-9 items-center justify-center rounded-full border border-border bg-muted text-muted-foreground'>
                        <StepIcon className='h-4 w-4' />
                      </div>
                      <div className='space-y-1'>
                        <div className='flex items-center gap-2'>
                          <h3 className='text-sm font-semibold'>
                            {t(`verification.stepItems.${stepKey}.title`)}
                          </h3>
                          <RequirementInfo stepKey={stepKey} />
                          <VerificationStatusBadge
                            status={status}
                            reviewNote={initialReviewNotes[stepKey]}
                          />
                        </div>
                        <p className='max-w-5xl text-[13px] leading-5 text-muted-foreground'>
                          {t(`verification.stepItems.${stepKey}.description`)}
                        </p>
                      </div>
                    </div>

                    {isVerificationComplete ? (
                      <Button
                        type='button'
                        variant='outline'
                        className='h-8 rounded-lg px-3.5 text-sm'
                        disabled
                      >
                        {t('verification.actions.review')}
                      </Button>
                    ) : stepKey === 'productInformation' ? (
                      <ProductInformationDialog
                        initialDraft={initialProductInformationDraft}
                        initialDraftSavedAt={initialProductInformationDraftSavedAt}
                        initialPolicyAccepted={initialProductInformationPolicyAccepted}
                        caseStatus={status}
                        reviewNote={initialReviewNotes.productInformation}
                        onSubmitted={() => {
                          setVerificationStatuses((current) => ({
                            ...current,
                            productInformation: 'pending'
                          }));
                        }}
                      />
                    ) : stepKey === 'identityVerification' ? (
                      <IdentityVerificationDialog
                        caseStatus={status}
                        reviewNote={initialReviewNotes.identityVerification}
                        canStartSubmission={meetsPrerequisite}
                        onSubmitted={() => {
                          setVerificationStatuses((current) => ({
                            ...current,
                            identityVerification: 'pending'
                          }));
                        }}
                      />
                    ) : stepKey === 'businessVerification' &&
                      savedBusinessType === 'registered-business' ? (
                      <BusinessVerificationDialog
                        caseStatus={status}
                        reviewNote={initialReviewNotes.businessVerification}
                        initialData={initialBusinessVerification}
                        canStartSubmission={meetsPrerequisite}
                        onSubmitted={() => {
                          setVerificationStatuses((current) => ({
                            ...current,
                            businessVerification: 'pending'
                          }));
                        }}
                      />
                    ) : stepKey === 'bankVerification' ? (
                      <BankVerificationDialog
                        caseStatus={status}
                        reviewNote={initialReviewNotes.bankVerification}
                        canStartSubmission={meetsPrerequisite}
                        initialDraft={initialBankVerificationDraft}
                        onSubmitted={() => {
                          setVerificationStatuses((current) => ({
                            ...current,
                            bankVerification: 'pending'
                          }));
                        }}
                      />
                    ) : (
                      <Button
                        type='button'
                        className='h-8 rounded-lg px-3.5 text-sm'
                        disabled={!isSubmittable || !meetsPrerequisite}
                        onClick={() => undefined}
                      >
                        {t('verification.actions.submit')}
                      </Button>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function VerificationStatusBadge({
  status,
  reviewNote
}: {
  status: VerificationCaseStatus | null;
  reviewNote: string | null;
}) {
  const { t } = useI18n();
  if (!status || status === 'draft') return null;
  const styles =
    status === 'pending'
      ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100'
      : status === 'changes_requested'
        ? 'border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-100'
        : status === 'approved'
          ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-100'
          : 'border-red-200 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-100';
  const Icon =
    status === 'pending'
      ? Icons.clock
      : status === 'changes_requested'
        ? Icons.edit
        : status === 'approved'
          ? Icons.check
          : Icons.close;
  const label =
    status === 'changes_requested'
      ? t('verification.caseStatuses.changes_requested')
      : status === 'rejected'
        ? t('verification.caseStatuses.rejected')
        : status === 'approved'
          ? t('verification.caseStatuses.approved')
          : t('verification.caseStatuses.pending');

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium',
        styles
      )}
    >
      <Icon className='size-3' />
      {label}
      {reviewNote && (status === 'changes_requested' || status === 'rejected') ? (
        <span className='font-normal'>
          {t('verification.caseStatuses.reason')}: {reviewNote}
        </span>
      ) : null}
    </span>
  );
}

function RequirementInfo({ stepKey }: { stepKey: VerificationStepKey }) {
  const { t } = useI18n();

  return (
    <HoverCard delay={0} closeDelay={0}>
      <HoverCardTrigger
        render={
          <button
            type='button'
            className='inline-flex h-4 w-4 cursor-pointer items-center justify-center text-muted-foreground transition-colors hover:text-foreground'
            aria-label={t('verification.requirements.ariaLabel')}
          />
        }
      >
        <Icons.info className='h-3.5 w-3.5' />
      </HoverCardTrigger>
      <HoverCardContent align='start' side='bottom' sideOffset={8} className='w-[340px] p-0'>
        <div className='space-y-4'>
          <div className='space-y-1 border-b px-4 pt-4 pb-3'>
            <div className='text-sm font-semibold'>{t('verification.requirements.title')}</div>
            <p className='text-sm text-muted-foreground'>
              {t('verification.requirements.subtitle')}
            </p>
          </div>
          <ul className='space-y-3 px-4 pb-4 text-sm leading-6 text-muted-foreground'>
            {Array.from({ length: verificationRequirementCounts[stepKey] }).map((_, index) => (
              <li key={index} className='flex items-start gap-2'>
                <span className='mt-2 h-1.5 w-1.5 rounded-full bg-muted-foreground/70' />
                <span>{t(`verification.requirements.items.${stepKey}.${index + 1}`)}</span>
              </li>
            ))}
          </ul>
        </div>
      </HoverCardContent>
    </HoverCard>
  );
}
