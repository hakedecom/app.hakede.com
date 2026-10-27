'use client';

import { useEffect, useState, useTransition } from 'react';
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

const MAX_RESIDENCE_DOCUMENT_BYTES = 10 * 1024 * 1024;

type FormValues = {
  firstName: string;
  lastName: string;
  nationalId: string;
  birthDate: string;
};

type FieldName = keyof FormValues | 'residenceDocument';

const emptyValues: FormValues = {
  firstName: '',
  lastName: '',
  nationalId: '',
  birthDate: ''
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
  const { t, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<FormValues>(emptyValues);
  const [document, setDocument] = useState<File | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [isSubmitting, startSubmitting] = useTransition();
  const isReviewMode =
    caseStatus === 'pending' || caseStatus === 'approved' || caseStatus === 'rejected';

  useEffect(() => {
    if (!document) {
      setPreviewUrl(null);
      return;
    }

    const objectUrl = URL.createObjectURL(document);
    setPreviewUrl(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [document]);

  const updateValue = (field: keyof FormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleDocumentChange = async (file: File | null) => {
    setDocument(null);
    setErrors((current) => ({ ...current, residenceDocument: undefined }));

    if (!file) return;

    if (file.type !== 'application/pdf' || !file.name.toLowerCase().endsWith('.pdf')) {
      setErrors((current) => ({
        ...current,
        residenceDocument: t('verification.identityForm.validation.pdfOnly')
      }));
      return;
    }

    if (file.size > MAX_RESIDENCE_DOCUMENT_BYTES) {
      setErrors((current) => ({
        ...current,
        residenceDocument: t('verification.identityForm.validation.fileTooLarge')
      }));
      return;
    }

    const header = new Uint8Array(await file.slice(0, 5).arrayBuffer());
    const isPdf =
      header[0] === 0x25 &&
      header[1] === 0x50 &&
      header[2] === 0x44 &&
      header[3] === 0x46 &&
      header[4] === 0x2d;

    if (!isPdf) {
      setErrors((current) => ({
        ...current,
        residenceDocument: t('verification.identityForm.validation.pdfOnly')
      }));
      return;
    }

    setDocument(file);
  };

  const handlePreviewDocument = () => {
    if (document) setIsPreviewOpen(true);
  };

  const handleRemoveDocument = () => {
    setDocument(null);
    setIsPreviewOpen(false);
    setErrors((current) => ({ ...current, residenceDocument: undefined }));
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const required = t('verification.identityForm.validation.required');
    const nextErrors: Partial<Record<FieldName, string>> = {};

    if (!values.firstName.trim()) nextErrors.firstName = required;
    if (!values.lastName.trim()) nextErrors.lastName = required;
    if (!isValidTurkishNationalId(values.nationalId))
      nextErrors.nationalId = t('verification.identityForm.validation.nationalId');
    if (!isAdultBirthDate(values.birthDate))
      nextErrors.birthDate = t('verification.identityForm.validation.birthDate');
    if (!document) nextErrors.residenceDocument = required;

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    startSubmitting(async () => {
      const formData = new FormData();
      formData.set('firstName', values.firstName.trim());
      formData.set('lastName', values.lastName.trim());
      formData.set('nationalId', values.nationalId);
      formData.set('birthDate', values.birthDate);
      formData.set('document', document!);

      try {
        const response = await fetch('/api/verification/identity/draft', {
          method: 'POST',
          body: formData
        });

        if (!response.ok) throw new Error('SUBMISSION_FAILED');

        setOpen(false);
        setDocument(null);
        setIsPreviewOpen(false);
        onSubmitted?.();
        toast.success(
          locale === 'tr'
            ? 'Kimlik doğrulama taslağı kaydedildi.'
            : 'Identity verification draft saved.'
        );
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
      {!wizardMode && !isReviewMode && (
        <Button
          type='button'
          variant='default'
          className='h-8 rounded-lg px-3.5 text-sm'
          disabled={!canStartSubmission || !canSubmitVerification(caseStatus)}
          onClick={() => setOpen(true)}
        >
          {t('verification.actions.submit')}
        </Button>
      )}
      <DialogContent
        showCloseButton={false}
        className={`!inset-0 flex h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-0 p-0 sm:!max-w-none ${wizardMode ? 'lg:pl-80' : ''} ${wizardMode && !wizardClosing ? 'animate-verification-slide-up' : ''} ${wizardClosing ? 'animate-verification-slide-down' : ''}`}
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
          <div>
            <DialogTitle className='text-base font-semibold'>
              {t('verification.identityForm.title')}
            </DialogTitle>
            <DialogDescription className='sr-only'>
              {t('verification.identityForm.description')}
            </DialogDescription>
          </div>
        </header>

        <form className='flex min-h-0 flex-1 flex-col' onSubmit={handleSubmit} noValidate>
          <fieldset
            disabled={isReviewMode}
            className='min-h-0 flex-1 disabled:opacity-100 disabled:[&_button]:cursor-not-allowed disabled:[&_input]:cursor-not-allowed disabled:[&_label]:cursor-not-allowed disabled:[&_[role=button]]:cursor-not-allowed disabled:[&_[role=checkbox]]:cursor-not-allowed disabled:[&_[role=radio]]:cursor-not-allowed'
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
                      label={t('verification.identityForm.fields.residenceDocument')}
                      error={errors.residenceDocument}
                    >
                      {document ? (
                        <div className='flex flex-col gap-3 rounded-lg border border-dashed p-4 sm:flex-row sm:items-center'>
                          <Icons.fileTypePdf className='size-7 shrink-0 text-muted-foreground' />
                          <span className='min-w-0 flex-1'>
                            <span className='block truncate text-sm font-medium'>
                              {document.name}
                            </span>
                            <span className='mt-1 block text-sm text-muted-foreground'>
                              {t('verification.identityForm.upload.hint')}
                            </span>
                          </span>
                          <div className='flex shrink-0 gap-2'>
                            <Button
                              type='button'
                              variant='outline'
                              size='sm'
                              onClick={handlePreviewDocument}
                            >
                              {t('verification.identityForm.actions.preview')}
                            </Button>
                            <Button
                              type='button'
                              variant='ghost'
                              size='sm'
                              onClick={handleRemoveDocument}
                            >
                              {t('verification.identityForm.actions.remove')}
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <label
                          htmlFor='identity-residence-document'
                          className='flex cursor-pointer items-center gap-3 rounded-lg border border-dashed p-4 transition-colors hover:bg-muted/40 has-[:focus-visible]:border-ring has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50'
                        >
                          <Icons.fileTypePdf className='size-7 text-muted-foreground' />
                          <span className='min-w-0 flex-1'>
                            <span className='block text-sm font-medium'>
                              {t('verification.identityForm.upload.chooseFile')}
                            </span>
                            <span className='mt-1 block text-sm text-muted-foreground'>
                              {t('verification.identityForm.upload.hint')}
                            </span>
                          </span>
                          <Input
                            id='identity-residence-document'
                            className='sr-only'
                            type='file'
                            accept='application/pdf,.pdf'
                            onChange={(event) =>
                              void handleDocumentChange(event.target.files?.[0] ?? null)
                            }
                          />
                        </label>
                      )}
                      <div className='mt-3 flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-xs text-amber-700 dark:text-amber-300'>
                        <Icons.warning className='mt-0.5 size-4 shrink-0' />
                        <span>
                          {locale === 'tr'
                            ? 'Belgenin, başvuru tarihinden en fazla 3 gün önce e-Devlet üzerinden alınmış olmasına dikkat edin.'
                            : 'Make sure the document was issued through e-Devlet no more than 3 days before the application date.'}
                        </span>
                      </div>
                    </Field>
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
      <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
        <DialogContent
          className='w-[min(96vw,76rem)] gap-0 overflow-hidden p-0 sm:max-w-none'
          showCloseButton
        >
          <div className='border-b px-5 py-4 pr-12'>
            <DialogTitle>{t('verification.identityForm.preview.title')}</DialogTitle>
            <DialogDescription className='mt-1'>{document?.name}</DialogDescription>
          </div>
          {previewUrl ? (
            <div className='bg-muted/40 p-4 sm:p-6'>
              <iframe
                title={t('verification.identityForm.preview.title')}
                src={previewUrl}
                referrerPolicy='no-referrer'
                className='h-[min(70vh,56rem)] w-full rounded-lg border bg-background shadow-sm'
              />
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </Dialog>
  );
}

function Field({
  label,
  error,
  children
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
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

function isValidTurkishNationalId(value: string) {
  if (!isValidTurkishNationalIdFormat(value)) return false;

  const digits = [...value].map(Number);
  const oddTotal = digits[0] + digits[2] + digits[4] + digits[6] + digits[8];
  const evenTotal = digits[1] + digits[3] + digits[5] + digits[7];
  const tenthDigit = (oddTotal * 7 - evenTotal) % 10;
  const eleventhDigit = digits.slice(0, 10).reduce((total, digit) => total + digit, 0) % 10;

  return tenthDigit === digits[9] && eleventhDigit === digits[10];
}

function isValidTurkishNationalIdFormat(value: string) {
  return /^\d{11}$/.test(value) && value[0] !== '0';
}

function isAdultBirthDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const birthDate = new Date(`${value}T00:00:00`);
  if (Number.isNaN(birthDate.getTime()) || birthDate > new Date()) return false;

  const today = new Date();
  const age =
    today.getFullYear() -
    birthDate.getFullYear() -
    Number(
      today.getMonth() < birthDate.getMonth() ||
        (today.getMonth() === birthDate.getMonth() && today.getDate() < birthDate.getDate())
    );

  return age >= 18;
}
