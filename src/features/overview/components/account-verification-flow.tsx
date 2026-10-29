'use client';

import { useMemo, useState, useTransition } from 'react';
import { toast } from 'sonner';
import { updateBusinessType } from '@/features/auth/actions/update-business-type';
import { type BusinessType } from '@/features/auth/constants/onboarding-options';
import { VerificationWizardFlow } from '@/features/overview/components/verification-wizard-flow';
import {
  canStartBankVerification,
  canStartBusinessVerification,
  canStartIdentityVerification,
  isIdentityVerificationLocked,
  isVerificationStepReady,
  isVerificationStepLocked,
  type VerificationCaseStatus
} from '@/features/verification/case-status';
import type { ProductInformationDraft } from '@/features/verification/product-information/schema';
import type { BankVerificationDraft } from '@/features/verification/bank/schema';
import { useI18n } from '@/i18n/provider';
import { cn } from '@/lib/utils';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { ActionButton } from '@/components/ui/action-button';
import { Card, CardContent } from '@/components/ui/card';
import { VerificationRequirementsTooltip } from '@/components/ui/verification-requirements-tooltip';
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
    registryNumber: string;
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
  const [productDraft, setProductDraft] = useState(initialProductInformationDraft);
  const [productDraftSavedAt, setProductDraftSavedAt] = useState(
    initialProductInformationDraftSavedAt
  );
  const [productPolicyAccepted, setProductPolicyAccepted] = useState(
    initialProductInformationPolicyAccepted
  );
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [isWizardClosing, setIsWizardClosing] = useState(false);

  const closeWizard = (
    savedStatuses?: Record<VerificationStepKey, VerificationCaseStatus | null>
  ) => {
    if (isWizardClosing) return;
    if (savedStatuses) setVerificationStatuses(savedStatuses);
    setIsWizardClosing(true);
    window.setTimeout(() => {
      setIsWizardOpen(false);
      setIsWizardClosing(false);
    }, 240);
  };

  const verificationSteps = useMemo<VerificationStepKey[]>(() => {
    const requiredSteps: VerificationStepKey[] =
      savedBusinessType === 'registered-business'
        ? ['productInformation', 'identityVerification', 'businessVerification', 'bankVerification']
        : ['productInformation', 'identityVerification', 'bankVerification'];

    return requiredSteps;
  }, [savedBusinessType]);

  const isApplicationUnderReview =
    verificationSteps.some((stepKey) => verificationStatuses[stepKey] === 'pending') &&
    verificationSteps.every(
      (stepKey) =>
        verificationStatuses[stepKey] === 'pending' || verificationStatuses[stepKey] === 'approved'
    );
  const firstIncompleteStep = verificationSteps.findIndex(
    (stepKey) => !isStepReady(verificationStatuses[stepKey])
  );
  const completedSteps = isApplicationUnderReview
    ? verificationSteps.length
    : firstIncompleteStep === -1
      ? verificationSteps.length
      : firstIncompleteStep;
  const isVerificationComplete = verificationSteps.every(
    (stepKey) => verificationStatuses[stepKey] === 'approved'
  );
  const progress = (completedSteps / verificationSteps.length) * 100;
  const hasStartedVerification = Boolean(
    productDraft || Object.values(verificationStatuses).some(Boolean)
  );
  const hasLockedBusinessTypeStep = verificationSteps.some(
    (stepKey) =>
      Boolean(verificationStatuses[stepKey]) &&
      verificationStatuses[stepKey] !== 'draft' &&
      verificationStatuses[stepKey] !== 'disabled'
  );
  const hasActionableStep = verificationSteps.some((stepKey) =>
    canOpenVerificationStep(stepKey, verificationStatuses, savedBusinessType)
  );
  const hasUnstartedStep = verificationSteps.some(
    (stepKey) =>
      verificationStatuses[stepKey] === null || verificationStatuses[stepKey] === 'disabled'
  );
  const hasPendingSubmission = verificationSteps.some(
    (stepKey) => verificationStatuses[stepKey] === 'pending'
  );
  const blockingStatus =
    verificationSteps
      .map((stepKey) => verificationStatuses[stepKey])
      .find((status) => isVerificationStepLocked(status)) ?? null;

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
      toast.success(t('verification.toast.businessTypeUpdated'));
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
              {hasLockedBusinessTypeStep
                ? t('verification.businessTypeLocked', { businessType: statusLabel })
                : statusLabel}
            </span>
          </div>
          {hasLockedBusinessTypeStep ? (
            <Button
              variant='outline'
              className='h-8 rounded-lg px-3.5 text-sm'
              nativeButton={false}
              render={
                <a href='mailto:support@website.com' aria-label={t('common.contactSupport')} />
              }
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
              <CardContent className='flex min-h-[90px] flex-col gap-4 px-6 py-5 sm:flex-row sm:items-center sm:justify-between'>
                <div className='flex min-w-0 items-center gap-4'>
                  <div
                    className='flex size-10 shrink-0 items-center justify-center rounded-full p-[6px]'
                    style={{
                      background: `conic-gradient(${isApplicationUnderReview ? '#d97706' : '#16a34a'} ${progress}%, var(--border) ${progress}% 100%)`
                    }}
                  >
                    <div className='flex size-full items-center justify-center rounded-full bg-card text-xs font-semibold'>
                      {completedSteps}/{verificationSteps.length}
                    </div>
                  </div>
                  <div className='space-y-1'>
                    <div className='text-sm font-semibold'>
                      {t(
                        isApplicationUnderReview
                          ? 'verification.steps.reviewTitle'
                          : 'verification.steps.title'
                      )}
                    </div>
                    <p className='text-[13px] text-muted-foreground'>
                      {t(
                        isApplicationUnderReview
                          ? 'verification.steps.reviewDescription'
                          : 'verification.steps.description'
                      )}
                    </p>
                  </div>
                </div>
                {hasUnstartedStep ? (
                  <ActionButton
                    size='lg'
                    tone='white'
                    className='px-4'
                    onClick={() => setIsWizardOpen(true)}
                  >
                    {t('verification.actions.continue')}
                  </ActionButton>
                ) : isApplicationUnderReview || (!hasActionableStep && hasPendingSubmission) ? (
                  <VerificationStatusBadge status='pending' reviewNote={null} />
                ) : !hasActionableStep ? (
                  <VerificationStatusBadge status={blockingStatus} reviewNote={null} />
                ) : (
                  <ActionButton
                    size='lg'
                    tone='white'
                    className='px-4'
                    onClick={() => setIsWizardOpen(true)}
                  >
                    {hasStartedVerification
                      ? t('verification.actions.continue')
                      : t('verification.actions.start')}
                  </ActionButton>
                )}
              </CardContent>
            </Card>
          )}

          <div className='rounded-xl border border-border px-5'>
            {verificationSteps.map((stepKey) => {
              const iconKey = verificationStepIcons[stepKey];
              const status = verificationStatuses[stepKey];
              const meetsPrerequisite =
                stepKey === 'identityVerification'
                  ? canStartIdentityVerification(verificationStatuses.productInformation)
                  : stepKey === 'businessVerification'
                    ? canStartBusinessVerification(verificationStatuses.identityVerification)
                    : stepKey === 'bankVerification'
                      ? savedBusinessType === 'registered-business'
                        ? canStartBankVerification(verificationStatuses.identityVerification) &&
                          isVerificationStepReady(verificationStatuses.businessVerification)
                        : canStartBankVerification(verificationStatuses.identityVerification)
                      : true;
              const isStepVisuallyLocked = !isApplicationUnderReview && !meetsPrerequisite;
              const StepIcon = Icons[iconKey];

              return (
                <div
                  key={stepKey}
                  className={cn(
                    'flex min-h-24 flex-col gap-3 border-b py-5 last:border-b-0 sm:flex-row sm:items-center sm:justify-between',
                    isStepVisuallyLocked && 'opacity-40'
                  )}
                >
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
                      </div>
                      <p className='max-w-5xl text-[13px] leading-5 text-muted-foreground'>
                        {t(`verification.stepItems.${stepKey}.description`)}
                      </p>
                    </div>
                  </div>

                  {!isApplicationUnderReview ? (
                    <VerificationStatusBadge
                      status={status}
                      locked={isStepVisuallyLocked}
                      reviewNote={initialReviewNotes[stepKey]}
                    />
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {isWizardOpen && savedBusinessType ? (
        <div
          className={cn(
            'fixed inset-0 z-50 overflow-hidden bg-background',
            isWizardClosing && 'animate-verification-slide-down'
          )}
        >
          <VerificationWizardFlow
            initialBusinessType={savedBusinessType}
            initialProductInformationDraft={productDraft}
            initialProductInformationDraftSavedAt={productDraftSavedAt}
            initialProductInformationPolicyAccepted={productPolicyAccepted}
            initialBankVerificationDraft={initialBankVerificationDraft}
            initialBusinessVerification={initialBusinessVerification}
            initialReviewNotes={initialReviewNotes}
            initialVerificationStatuses={verificationStatuses}
            onClose={closeWizard}
            onProductDraftStateChange={(draft, savedAt, policyAccepted) => {
              setProductDraft(draft);
              setProductDraftSavedAt(savedAt);
              setProductPolicyAccepted(policyAccepted);
              setVerificationStatuses((current) => ({
                ...current,
                productInformation: draft ? 'draft' : null
              }));
            }}
            onApplicationSubmitted={() => {
              setVerificationStatuses((current) => ({
                ...current,
                productInformation:
                  current.productInformation === 'approved' ? 'approved' : 'pending',
                identityVerification:
                  current.identityVerification === 'approved' ? 'approved' : 'pending',
                businessVerification:
                  savedBusinessType === 'registered-business'
                    ? current.businessVerification === 'approved'
                      ? 'approved'
                      : 'pending'
                    : current.businessVerification,
                bankVerification: 'pending'
              }));
            }}
            isClosing={isWizardClosing}
          />
        </div>
      ) : null}
    </div>
  );
}

function isStepReady(status: VerificationCaseStatus | null) {
  return isVerificationStepReady(status);
}

function canOpenVerificationStep(
  step: VerificationStepKey,
  statuses: Record<VerificationStepKey, VerificationCaseStatus | null>,
  businessType: BusinessType | null
) {
  if (isVerificationStepLocked(statuses[step])) return false;
  if (step === 'identityVerification' && isIdentityVerificationLocked(statuses[step])) {
    return false;
  }

  switch (step) {
    case 'productInformation':
      return true;
    case 'identityVerification':
      return canStartIdentityVerification(statuses.productInformation);
    case 'businessVerification':
      return canStartBusinessVerification(statuses.identityVerification);
    case 'bankVerification':
      return businessType === 'registered-business'
        ? canStartBankVerification(statuses.identityVerification) &&
            isVerificationStepReady(statuses.businessVerification)
        : canStartBankVerification(statuses.identityVerification);
  }
}

function VerificationStatusBadge({
  status,
  locked,
  reviewNote
}: {
  status: VerificationCaseStatus | null;
  locked?: boolean;
  reviewNote: string | null;
}) {
  const { t, locale } = useI18n();
  const fallbackLabel = !status
    ? locale === 'tr'
      ? 'Başlamadı'
      : 'Not started'
    : status === 'draft'
      ? locale === 'tr'
        ? 'Hazır'
        : 'Ready'
      : status === 'disabled' || locked
        ? locale === 'tr'
          ? 'Kilitli'
          : 'Locked'
        : null;
  if (fallbackLabel) {
    const fallbackStyles =
      status === 'draft'
        ? 'border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-100'
        : status === 'disabled' || locked
          ? 'border-border bg-muted text-muted-foreground'
          : 'border-border bg-muted/50 text-muted-foreground';
    return (
      <span
        className={cn(
          'inline-flex items-center rounded-md border px-1.5 py-0.5 text-[11px] font-medium',
          fallbackStyles
        )}
      >
        {fallbackLabel}
      </span>
    );
  }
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
  return <VerificationRequirementsTooltip stepKey={stepKey} />;
}
