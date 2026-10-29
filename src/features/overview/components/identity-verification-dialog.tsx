'use client';

import { useState, useTransition, type ReactNode } from 'react';
import Image from 'next/image';
import { toast } from 'sonner';
import {
  canSubmitVerification,
  type VerificationCaseStatus
} from '@/features/verification/case-status';
import { SubmissionStatusCard } from '@/features/verification/components/submission-status-card';
import { useI18n } from '@/i18n/provider';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  VerificationWizardSidebar,
  type VerificationWizardStep
} from '@/features/verification/components/verification-wizard-sidebar';

type FormValues = {
  firstName: string;
  lastName: string;
  nationalId: string;
  birthDate: string;
  residenceCode: string;
};

type FieldName = keyof FormValues;

const emptyValues: FormValues = {
  firstName: '',
  lastName: '',
  nationalId: '',
  birthDate: '',
  residenceCode: ''
};

const maskedIdentityValue = '********';

export function IdentityVerificationDialog({
  caseStatus,
  reviewNote,
  canStartSubmission = true,
  openOnMount = false,
  wizardMode = false,
  wizardStep = 'identityVerification',
  wizardStatuses = {},
  wizardSteps = [
    'productInformation',
    'identityVerification',
    'businessVerification',
    'bankVerification'
  ],
  onWizardStepChange,
  onWizardClose,
  wizardClosing = false,
  onSubmitted
}: {
  caseStatus?: VerificationCaseStatus | null;
  reviewNote?: string | null;
  canStartSubmission?: boolean;
  openOnMount?: boolean;
  wizardMode?: boolean;
  wizardStep?: VerificationWizardStep;
  wizardStatuses?: Partial<Record<VerificationWizardStep, string | null>>;
  wizardSteps?: VerificationWizardStep[];
  onWizardStepChange?: (step: VerificationWizardStep) => void;
  onWizardClose?: () => void;
  wizardClosing?: boolean;
  onSubmitted?: () => void;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [values, setValues] = useState<FormValues>(emptyValues);
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [isSubmitting, startSubmitting] = useTransition();
  const isReviewMode =
    caseStatus === 'pending' || caseStatus === 'approved' || caseStatus === 'rejected';

  const updateValue = (field: keyof FormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const required = t('verification.identityForm.validation.required');
    const nextErrors: Partial<Record<FieldName, string>> = {};

    if (!values.firstName.trim()) nextErrors.firstName = required;
    if (!values.lastName.trim()) nextErrors.lastName = required;
    if (!isValidTurkishNationalId(values.nationalId)) {
      nextErrors.nationalId = t('verification.identityForm.validation.nationalId');
    }
    if (!isAdultBirthDate(values.birthDate)) {
      nextErrors.birthDate = t('verification.identityForm.validation.birthDate');
    }
    if (!isValidResidenceCode(values.residenceCode)) {
      nextErrors.residenceCode = t('verification.identityForm.validation.residenceCode');
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    startSubmitting(async () => {
      const formData = new FormData();
      formData.set('firstName', values.firstName.trim());
      formData.set('lastName', values.lastName.trim());
      formData.set('nationalId', values.nationalId);
      formData.set('birthDate', values.birthDate);
      formData.set('residenceCode', values.residenceCode);

      try {
        const response = await fetch('/api/verification/identity/draft', {
          method: 'POST',
          body: formData
        });

        if (!response.ok) throw new Error('DRAFT_SAVE_FAILED');

        setOpen(false);
        onSubmitted?.();
        toast.success(t('verification.identityForm.toast.submitted'));
      } catch {
        toast.error(t('verification.identityForm.toast.failed'));
      }
    });
  };

  return (
    <Dialog
      open={wizardMode ? openOnMount : open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && wizardMode && onWizardClose) {
          onWizardClose();
          return;
        }
        setOpen(nextOpen);
      }}
    >
      {!wizardMode && !isReviewMode ? (
        <Button
          type='button'
          variant='default'
          className='h-8 rounded-lg px-3.5 text-sm'
          disabled={!canStartSubmission || !canSubmitVerification(caseStatus)}
          onClick={() => setOpen(true)}
        >
          {t('verification.actions.submit')}
        </Button>
      ) : null}
      <DialogContent
        showCloseButton={false}
        className={`!inset-0 flex h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-0 p-0 transition-[filter] duration-200 sm:!max-w-none ${wizardMode ? 'lg:pl-80' : ''} ${wizardMode && !wizardClosing ? 'animate-verification-slide-up' : ''} ${wizardClosing ? 'animate-verification-slide-down' : ''} ${isGuideOpen ? 'blur-[6px]' : ''}`}
      >
        {wizardMode ? (
          <VerificationWizardSidebar
            currentStep={wizardStep}
            steps={wizardSteps}
            statuses={wizardStatuses}
            onStepChange={onWizardStepChange}
          />
        ) : null}
        <header className='flex h-15 shrink-0 items-center gap-3 border-b px-5 sm:px-6'>
          <DialogClose
            render={<Button type='button' variant='secondary' size='icon' className='rounded-lg' />}
          >
            <Icons.chevronLeft />
            <span className='sr-only'>{t('verification.identityForm.actions.back')}</span>
          </DialogClose>
          <DialogTitle className='text-base font-semibold'>
            {t('verification.identityForm.title')}
          </DialogTitle>
        </header>

        <form className='flex min-h-0 flex-1 flex-col' onSubmit={handleSubmit} noValidate>
          <fieldset
            disabled={isReviewMode}
            className='min-h-0 flex-1 disabled:opacity-100 disabled:[&_button]:cursor-not-allowed disabled:[&_input]:cursor-not-allowed'
          >
            <div className='min-h-0 h-full overflow-y-auto px-5 py-5 sm:px-8 sm:py-6'>
              <div className='mx-auto max-w-3xl space-y-6'>
                <p className='text-sm text-muted-foreground'>
                  {t('verification.identityForm.description')}
                </p>
                <SubmissionStatusCard status={caseStatus} reviewNote={reviewNote} />
                <div className='rounded-xl border bg-card p-5 sm:p-6'>
                  <div className='grid gap-5 sm:grid-cols-2'>
                    <Field
                      label={t('verification.identityForm.fields.firstName')}
                      error={errors.firstName}
                    >
                      <Input
                        value={isReviewMode ? maskedIdentityValue : values.firstName}
                        autoComplete='given-name'
                        aria-invalid={Boolean(errors.firstName)}
                        onChange={(event) => updateValue('firstName', event.target.value)}
                      />
                    </Field>
                    <Field
                      label={t('verification.identityForm.fields.lastName')}
                      error={errors.lastName}
                    >
                      <Input
                        value={isReviewMode ? maskedIdentityValue : values.lastName}
                        autoComplete='family-name'
                        aria-invalid={Boolean(errors.lastName)}
                        onChange={(event) => updateValue('lastName', event.target.value)}
                      />
                    </Field>
                    <Field
                      label={t('verification.identityForm.fields.nationalId')}
                      error={errors.nationalId}
                    >
                      <Input
                        value={isReviewMode ? maskedIdentityValue : values.nationalId}
                        inputMode='numeric'
                        autoComplete='off'
                        maxLength={11}
                        aria-invalid={Boolean(errors.nationalId)}
                        onChange={(event) =>
                          updateValue('nationalId', event.target.value.replace(/\D/g, ''))
                        }
                      />
                    </Field>
                    <Field
                      label={t('verification.identityForm.fields.birthDate')}
                      error={errors.birthDate}
                    >
                      <Input
                        type={isReviewMode ? 'text' : 'date'}
                        value={isReviewMode ? maskedIdentityValue : values.birthDate}
                        aria-invalid={Boolean(errors.birthDate)}
                        onChange={(event) => updateValue('birthDate', event.target.value)}
                      />
                    </Field>
                  </div>

                  <div className='mt-7 border-t pt-6'>
                    <Field
                      label={
                        <span className='inline-flex items-center gap-1.5'>
                          {t('verification.identityForm.fields.residenceCode')}
                          <button
                            type='button'
                            className='inline-flex size-4 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                            aria-label={t('verification.identityForm.help.open')}
                            onClick={() => setIsGuideOpen(true)}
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
                        </span>
                      }
                      error={errors.residenceCode}
                    >
                      <Input
                        value={isReviewMode ? maskedIdentityValue : values.residenceCode}
                        autoComplete='off'
                        maxLength={19}
                        placeholder='XXXX-XXXX-XXXX-XXXX'
                        aria-invalid={Boolean(errors.residenceCode)}
                        onChange={(event) =>
                          updateValue('residenceCode', formatResidenceCode(event.target.value))
                        }
                      />
                    </Field>
                  </div>
                </div>
                <div className='flex items-start gap-3 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3.5 py-3 text-sm text-sky-800 dark:text-sky-200'>
                  <Icons.info className='mt-0.5 size-4 shrink-0' />
                  <div className='space-y-1'>
                    <p className='font-medium'>
                      {t('verification.identityForm.privacyNotice.title')}
                    </p>
                    <p className='text-xs leading-5 text-sky-700 dark:text-sky-300'>
                      {t('verification.identityForm.privacyNotice.description')}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </fieldset>
          {!isReviewMode ? (
            <footer className='flex shrink-0 items-center justify-end gap-3 border-t bg-background px-5 py-4 sm:px-8'>
              <LoadingButton
                type='submit'
                className='h-9 px-4'
                loading={isSubmitting}
                loadingLabel={t('verification.identityForm.actions.submitting')}
              >
                {t('verification.identityForm.actions.submitAndContinue')}
              </LoadingButton>
            </footer>
          ) : null}
        </form>
      </DialogContent>

      <Dialog modal={false} open={isGuideOpen} onOpenChange={setIsGuideOpen}>
        <DialogContent
          overlayClassName='bg-black/55'
          overlayStyle={{
            backgroundColor: 'rgba(0, 0, 0, 0.64)',
            backdropFilter: 'blur(18px)',
            WebkitBackdropFilter: 'blur(18px)'
          }}
          className='max-h-[calc(100dvh-1rem)] max-w-[calc(100vw-1rem)] overflow-y-auto p-3 sm:max-h-[min(92dvh,48rem)] sm:max-w-5xl sm:p-5'
        >
          <DialogTitle>{t('verification.identityForm.help.title')}</DialogTitle>
          <DialogDescription>{t('verification.identityForm.help.description')}</DialogDescription>
          <div className='grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(22rem,32rem)] lg:items-start'>
            <div className='flex h-full min-h-full flex-col'>
              <ol className='relative space-y-0 pl-1 text-sm leading-6 text-muted-foreground before:absolute before:top-7 before:bottom-7 before:left-[1.05rem] before:w-px before:bg-border'>
                <li className='relative flex gap-4 py-4'>
                  <span
                    aria-hidden='true'
                    className='z-10 flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-primary/35 bg-popover text-xs font-semibold text-primary'
                  >
                    1
                  </span>
                  <span className='pt-0.5'>
                    {renderGovernmentStep(t('verification.identityForm.help.step1'))}
                  </span>
                </li>
                <li className='relative flex gap-4 py-4'>
                  <span
                    aria-hidden='true'
                    className='z-10 flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-primary/35 bg-popover text-xs font-semibold text-primary'
                  >
                    2
                  </span>
                  <span className='pt-0.5'>
                    {renderResidenceServiceStep(t('verification.identityForm.help.step2'))}
                  </span>
                </li>
                <li className='relative flex gap-4 py-4'>
                  <span
                    aria-hidden='true'
                    className='z-10 flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-primary/35 bg-popover text-xs font-semibold text-primary'
                  >
                    3
                  </span>
                  <span className='pt-0.5'>{t('verification.identityForm.help.step3')}</span>
                </li>
                <li className='relative flex gap-4 py-4'>
                  <span
                    aria-hidden='true'
                    className='z-10 flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-primary/35 bg-popover text-xs font-semibold text-primary'
                  >
                    4
                  </span>
                  <span className='pt-0.5'>{t('verification.identityForm.help.step4')}</span>
                </li>
              </ol>
              <div className='mt-auto rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-sm leading-5 text-amber-700 dark:text-amber-300'>
                {t('verification.identityForm.help.note')}
              </div>
            </div>
            <figure className='overflow-hidden rounded-2xl border border-border/70 bg-white p-2 shadow-[0_14px_36px_rgba(0,0,0,0.22)]'>
              <Image
                src='/verification-residence-code-example.png'
                alt={t('verification.identityForm.help.imageAlt')}
                width={1000}
                height={680}
                loading='lazy'
                className='h-auto w-full rounded-xl object-contain'
              />
            </figure>
          </div>
          <div className='rounded-xl border border-sky-500/25 bg-sky-500/10 px-4 py-3 text-sm leading-6 text-muted-foreground'>
            <p>
              <span className='mb-1 block font-medium text-foreground'>
                {t('verification.identityForm.help.whyTitle')}
              </span>
              {t('verification.identityForm.help.whyDescription')}{' '}
              {t('verification.identityForm.help.whyRequirement')}
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </Dialog>
  );
}

function renderGovernmentStep(text: string): ReactNode {
  const [before, after] = text.split('turkiye.gov.tr');

  if (after === undefined) return text;

  return (
    <>
      {before}
      <a
        href='https://turkiye.gov.tr'
        target='_blank'
        rel='noopener noreferrer'
        className='font-medium text-primary underline underline-offset-4 hover:text-primary/80'
      >
        turkiye.gov.tr
      </a>
      {after}
    </>
  );
}

function renderResidenceServiceStep(text: string): ReactNode {
  const serviceName = 'Yerleşim Yeri (İkametgâh) ve Diğer Adres Belgesi Sorgulama';
  const [before, after] = text.split(serviceName);

  if (after === undefined) return text;

  return (
    <>
      {before}
      <a
        href='https://www.turkiye.gov.tr/nvi-yerlesim-yeri-ve-diger-adres-belgesi-sorgulama'
        target='_blank'
        rel='noopener noreferrer'
        className='font-medium text-primary underline underline-offset-4 hover:text-primary/80'
      >
        {serviceName}
      </a>
      {after}
    </>
  );
}

function Field({
  label,
  error,
  children
}: {
  label: ReactNode;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className='space-y-2'>
      <div className={error ? 'text-sm font-medium text-destructive' : 'text-sm font-medium'}>
        {label}
        <span className='ml-1 text-destructive'>*</span>
      </div>
      {children}
      {error ? <p className='text-sm text-destructive'>{error}</p> : null}
    </div>
  );
}

function formatResidenceCode(value: string) {
  const normalized = value
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 16);
  return normalized.match(/.{1,4}/g)?.join('-') ?? '';
}

function isValidResidenceCode(value: string) {
  return /^[A-Z0-9]{4}(?:-[A-Z0-9]{4}){3}$/.test(value);
}

function isValidTurkishNationalId(value: string) {
  if (!/^\d{11}$/.test(value) || value[0] === '0') return false;
  const digits = [...value].map(Number);
  const oddTotal = digits[0] + digits[2] + digits[4] + digits[6] + digits[8];
  const evenTotal = digits[1] + digits[3] + digits[5] + digits[7];
  return (
    (oddTotal * 7 - evenTotal) % 10 === digits[9] &&
    digits.slice(0, 10).reduce((total, digit) => total + digit, 0) % 10 === digits[10]
  );
}

function isAdultBirthDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const birthDate = new Date(`${value}T00:00:00`);
  if (Number.isNaN(birthDate.getTime())) return false;
  const today = new Date();
  const eighteenthBirthday = new Date(today.getFullYear() - 18, today.getMonth(), today.getDate());
  return birthDate <= eighteenthBirthday;
}
