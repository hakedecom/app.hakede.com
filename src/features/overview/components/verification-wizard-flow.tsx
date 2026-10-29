'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import { toast } from 'sonner';
import { updateBusinessType } from '@/features/auth/actions/update-business-type';
import { type BusinessType } from '@/features/auth/constants/onboarding-options';
import { ProductInformationDialog } from '@/features/overview/components/product-information-dialog';
import { IdentityVerificationDialog } from '@/features/overview/components/identity-verification-dialog';
import { BankVerificationDialog } from '@/features/overview/components/bank-verification-dialog';
import { BusinessVerificationDialog } from '@/features/overview/components/business-verification-dialog';
import {
  canStartIdentityVerification,
  isIdentityVerificationLocked,
  isVerificationStepLocked,
  isVerificationStepReady,
  type VerificationCaseStatus
} from '@/features/verification/case-status';
import type { ProductInformationDraft } from '@/features/verification/product-information/schema';
import type { BankVerificationDraft } from '@/features/verification/bank/schema';
import type { VerificationWizardStep } from '@/features/verification/components/verification-wizard-sidebar';
import { VerificationUnsavedChangesDialog } from '@/features/verification/components/verification-unsaved-changes-dialog';
import { useI18n } from '@/i18n/provider';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

type Props = {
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
  initialReviewNotes: Record<VerificationWizardStep, string | null>;
  initialVerificationStatuses: Record<VerificationWizardStep, VerificationCaseStatus | null>;
  onClose?: (statuses: Record<VerificationWizardStep, VerificationCaseStatus | null>) => void;
  onApplicationSubmitted?: () => void;
  onProductDraftStateChange?: (
    draft: ProductInformationDraft | null,
    savedAt: string | null,
    policyAccepted: boolean
  ) => void;
  isClosing?: boolean;
};

const allSteps: VerificationWizardStep[] = [
  'productInformation',
  'identityVerification',
  'businessVerification',
  'bankVerification'
];

export function VerificationWizardFlow({
  initialBusinessType,
  initialProductInformationDraft,
  initialProductInformationDraftSavedAt,
  initialProductInformationPolicyAccepted,
  initialBankVerificationDraft,
  initialBusinessVerification,
  initialReviewNotes,
  initialVerificationStatuses,
  onClose,
  onApplicationSubmitted,
  onProductDraftStateChange,
  isClosing = false
}: Props) {
  const { t } = useI18n();
  const [businessType, setBusinessType] = useState<BusinessType | null>(initialBusinessType);
  const [selectedType, setSelectedType] = useState<BusinessType | null>(initialBusinessType);
  const [typePending, startTypeTransition] = useTransition();
  const [statuses, setStatuses] = useState(() => ({
    ...initialVerificationStatuses,
    productInformation: hasProductDraftContent(initialProductInformationDraft)
      ? initialVerificationStatuses.productInformation
      : null
  }));
  const [productDraft, setProductDraft] = useState<ProductInformationDraft | null>(
    initialProductInformationDraft
  );
  const steps = useMemo(
    () =>
      businessType === 'registered-business'
        ? allSteps
        : allSteps.filter((step) => step !== 'businessVerification'),
    [businessType]
  );
  const [activeStep, setActiveStep] = useState<VerificationWizardStep>(
    () =>
      [...steps]
        .reverse()
        .find((step) => !isStepReady(statuses[step]) && canEnterStep(step, statuses)) ??
      [...steps].reverse().find((step) => canEnterStep(step, statuses)) ??
      steps[steps.length - 1]
  );
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [discardAction, setDiscardAction] = useState<(() => void) | null>(null);

  useEffect(() => {
    const activeIndex = steps.indexOf(activeStep);
    if (activeIndex <= 0) return;

    if (!canEnterStep(activeStep, statuses)) {
      const fallbackStep =
        steps.find((step) => !isStepReady(statuses[step]) && canEnterStep(step, statuses)) ??
        steps.find((step) => canEnterStep(step, statuses)) ??
        steps[0];
      if (fallbackStep !== activeStep) setActiveStep(fallbackStep);
      return;
    }
  }, [activeStep, statuses, steps]);

  useEffect(() => {
    const markDirty = () => setHasUnsavedChanges(true);
    document.addEventListener('input', markDirty, true);
    document.addEventListener('change', markDirty, true);
    return () => {
      document.removeEventListener('input', markDirty, true);
      document.removeEventListener('change', markDirty, true);
    };
  }, []);

  if (!businessType) {
    return (
      <Card className='mx-auto max-w-3xl rounded-xl border-border shadow-none'>
        <CardContent className='space-y-5 p-6'>
          <div className='space-y-1'>
            <h2 className='text-lg font-semibold'>{t('verification.selector.title')}</h2>
            <p className='text-sm text-muted-foreground'>
              {t('verification.selector.description')}
            </p>
          </div>
          <RadioGroup
            value={selectedType ?? ''}
            onValueChange={(value) => setSelectedType(value as BusinessType)}
            className='grid gap-3 sm:grid-cols-2'
          >
            {(['individual', 'registered-business'] as const).map((value) => (
              <label
                key={value}
                htmlFor={`wizard-business-${value}`}
                className={cn(
                  'cursor-pointer rounded-lg border p-4',
                  selectedType === value && 'border-primary bg-primary/5'
                )}
              >
                <RadioGroupItem id={`wizard-business-${value}`} value={value} className='sr-only' />
                <div className='text-sm font-semibold'>
                  {t(`verification.businessTypes.${value}.title`)}
                </div>
                <div className='mt-1 text-xs text-muted-foreground'>
                  {t(`verification.businessTypes.${value}.points.1`)}
                </div>
              </label>
            ))}
          </RadioGroup>
          <div className='flex justify-end'>
            <Button
              disabled={!selectedType || typePending}
              onClick={() =>
                startTypeTransition(async () => {
                  if (!selectedType) return;
                  const result = await updateBusinessType({ businessType: selectedType });
                  if (!result.businessType) return;
                  setBusinessType(result.businessType);
                  toast.success(t('verification.toast.businessTypeUpdated'));
                })
              }
            >
              {typePending ? t('verification.actions.saving') : t('verification.actions.continue')}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const activeIndex = steps.indexOf(activeStep);
  const goNext = (savedDraft?: ProductInformationDraft) => {
    if (savedDraft) setProductDraft(savedDraft);
    setHasUnsavedChanges(false);
    const hasPendingLaterStep = steps
      .slice(activeIndex + 1)
      .some((step) => statuses[step] === 'pending');
    const nextStatuses = {
      ...statuses,
      [activeStep]: activeStep === 'bankVerification' || hasPendingLaterStep ? 'pending' : 'draft'
    } as typeof statuses;
    setStatuses(nextStatuses);

    const next = steps.slice(activeIndex + 1).find((step) => canEnterStep(step, nextStatuses));
    if (next) {
      setActiveStep(next);
    } else {
      onClose?.(nextStatuses);
    }
  };

  const handleIdentitySubmitted = () => {
    const hasPendingLaterStep = steps
      .slice(activeIndex + 1)
      .some((step) => statuses[step] === 'pending');
    const nextStatuses = {
      ...statuses,
      identityVerification: hasPendingLaterStep ? 'pending' : 'draft'
    } as typeof statuses;
    setHasUnsavedChanges(false);
    setStatuses(nextStatuses);

    const next = steps.slice(activeIndex + 1).find((step) => canEnterStep(step, nextStatuses));
    if (next) {
      setActiveStep(next);
    } else {
      onClose?.(nextStatuses);
    }
  };

  const requestNavigation = (action: () => void) => {
    if (!hasUnsavedChanges) {
      action();
      return;
    }
    setDiscardAction(() => action);
  };

  const handleDiscard = () => {
    const action = discardAction;
    setDiscardAction(null);
    setHasUnsavedChanges(false);
    action?.();
  };

  const handleKeepEditing = () => setDiscardAction(null);

  const canSubmitForReview = steps
    .filter((step) => step !== 'bankVerification')
    .every((step) => statuses[step] === 'draft' || statuses[step] === 'approved');
  const handleWizardStepChange = (step: VerificationWizardStep) =>
    requestNavigation(() => {
      if (
        step === 'identityVerification' &&
        !canStartIdentityVerification(statuses.productInformation)
      )
        return;
      if (!canEnterStep(step, statuses)) return;
      setActiveStep(step);
    });
  const handleWizardClose = () => requestNavigation(() => onClose?.(statuses));

  return (
    <>
      <ProductInformationDialog
        openOnMount={activeStep === 'productInformation'}
        wizardMode
        wizardStep={activeStep}
        wizardSteps={steps}
        wizardStatuses={statuses}
        onWizardStepChange={handleWizardStepChange}
        onWizardClose={handleWizardClose}
        wizardClosing={isClosing}
        initialDraft={productDraft}
        initialDraftSavedAt={initialProductInformationDraftSavedAt}
        initialPolicyAccepted={initialProductInformationPolicyAccepted}
        caseStatus={statuses.productInformation}
        reviewNote={initialReviewNotes.productInformation}
        onDraftStateChange={(draft, savedAt, policyAccepted) => {
          setProductDraft(draft);
          setStatuses((current) => ({
            ...current,
            productInformation: draft ? 'draft' : null
          }));
          onProductDraftStateChange?.(draft, savedAt, policyAccepted);
        }}
        onSubmitted={goNext}
      />
      <IdentityVerificationDialog
        openOnMount={activeStep === 'identityVerification'}
        wizardMode
        wizardStep={activeStep}
        wizardSteps={steps}
        wizardStatuses={statuses}
        onWizardStepChange={handleWizardStepChange}
        onWizardClose={handleWizardClose}
        wizardClosing={isClosing}
        caseStatus={statuses.identityVerification}
        reviewNote={initialReviewNotes.identityVerification}
        onSubmitted={handleIdentitySubmitted}
      />
      {businessType === 'registered-business' ? (
        <BusinessVerificationDialog
          openOnMount={activeStep === 'businessVerification'}
          wizardMode
          wizardStep={activeStep}
          wizardSteps={steps}
          wizardStatuses={statuses}
          onWizardStepChange={handleWizardStepChange}
          onWizardClose={handleWizardClose}
          wizardClosing={isClosing}
          caseStatus={statuses.businessVerification}
          reviewNote={initialReviewNotes.businessVerification}
          initialData={initialBusinessVerification}
          onSubmitted={goNext}
        />
      ) : null}
      <BankVerificationDialog
        openOnMount={activeStep === 'bankVerification'}
        wizardMode
        wizardStep={activeStep}
        wizardSteps={steps}
        wizardStatuses={statuses}
        onWizardStepChange={handleWizardStepChange}
        onWizardClose={handleWizardClose}
        wizardClosing={isClosing}
        caseStatus={statuses.bankVerification}
        reviewNote={initialReviewNotes.bankVerification}
        initialDraft={initialBankVerificationDraft}
        canSubmitForReview={canSubmitForReview}
        onSubmitted={() => {
          const nextStatuses = { ...statuses } as typeof statuses;
          for (const step of steps) {
            if (nextStatuses[step] === 'draft') {
              nextStatuses[step] = 'pending';
            }
          }
          nextStatuses.bankVerification = 'pending';
          setHasUnsavedChanges(false);
          setStatuses(nextStatuses);
          onApplicationSubmitted?.();
          onClose?.(nextStatuses);
        }}
      />
      <VerificationUnsavedChangesDialog
        open={Boolean(discardAction)}
        onKeepEditing={handleKeepEditing}
        onDiscard={handleDiscard}
      />
    </>
  );
}

function hasProductDraftContent(draft: ProductInformationDraft | null) {
  if (!draft) return false;
  return Boolean(
    draft.websiteUrls.some((value) => value.trim()) ||
    draft.socialUrls.some((value) => value.trim()) ||
    draft.productDescription.trim() ||
    draft.productCategory ||
    draft.fulfilmentMethods.length ||
    draft.fulfilmentDetails.trim() ||
    draft.deliveryModel ||
    draft.riskFlags.length ||
    draft.integrationMethods.length ||
    draft.acquisitionChannels.length ||
    draft.productStage ||
    draft.currentPaymentProvider.trim()
  );
}

function isStepReady(status: VerificationCaseStatus | null) {
  return isVerificationStepReady(status);
}

function canEnterStep(
  step: VerificationWizardStep,
  statuses: Partial<Record<VerificationWizardStep, VerificationCaseStatus | null>>
) {
  const status = statuses[step];
  if (step === 'businessVerification' && (!status || status === 'disabled')) {
    return true;
  }

  if (
    step === 'identityVerification' &&
    isIdentityVerificationLocked(statuses.identityVerification)
  ) {
    return false;
  }
  if (isVerificationStepLocked(statuses[step])) return false;

  switch (step) {
    case 'productInformation':
      return true;
    case 'identityVerification':
      return canStartIdentityVerification(statuses.productInformation);
    case 'businessVerification':
      return isVerificationStepReady(statuses.identityVerification);
    case 'bankVerification':
      return (
        isVerificationStepReady(statuses.identityVerification) &&
        isVerificationStepReady(statuses.businessVerification)
      );
  }
}
