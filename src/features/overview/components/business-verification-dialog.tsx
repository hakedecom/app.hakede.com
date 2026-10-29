'use client';

import { useId, useState, useTransition } from 'react';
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
import { Checkbox } from '@/components/ui/checkbox';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  VerificationWizardSidebar,
  type VerificationWizardStep
} from '@/features/verification/components/verification-wizard-sidebar';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const fileTypes = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
];
const reviewStatuses: VerificationCaseStatus[] = ['pending', 'approved', 'rejected'];
type Role = 'director' | 'ubo' | 'director_and_ubo';
type Director = { name: string; identityNumber: string; role: Role; document: File | null };

export function BusinessVerificationDialog({
  caseStatus,
  canStartSubmission = true,
  reviewNote,
  initialData,
  openOnMount = false,
  wizardMode = false,
  wizardStep = 'businessVerification',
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
  canStartSubmission?: boolean;
  reviewNote?: string | null;
  initialData?: {
    registeredName: string;
    registrationNumber: string;
    registryNumber: string;
    taxRegistrationNumber: string;
    directors: { name: string; identityNumber: string; role: Role }[];
  } | null;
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
  const [registeredName, setRegisteredName] = useState(initialData?.registeredName ?? '');
  const [registrationNumber, setRegistrationNumber] = useState(
    initialData?.registrationNumber ?? ''
  );
  const [registryNumber, setRegistryNumber] = useState(initialData?.registryNumber ?? '');
  const taxCountryCode = 'TR';
  const [taxRegistrationNumber, setTaxRegistrationNumber] = useState(
    initialData?.taxRegistrationNumber ?? ''
  );
  const [taxDocument, setTaxDocument] = useState<File | null>(null);
  const [directors, setDirectors] = useState<Director[]>(
    initialData?.directors.length
      ? initialData.directors.map((director) => ({ ...director, document: null }))
      : [{ name: '', identityNumber: '', role: 'director', document: null }]
  );
  const [declaration, setDeclaration] = useState(Boolean(initialData));
  const [errors, setErrors] = useState<string[]>([]);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [isSubmitting, startSubmitting] = useTransition();
  const isReviewMode = Boolean(caseStatus && reviewStatuses.includes(caseStatus));

  const selectFile = (file: File | null, setFile: (file: File | null) => void) => {
    if (!file) return;
    if (file.size > MAX_FILE_SIZE || !fileTypes.includes(file.type)) {
      setErrors([t('verification.businessForm.errors.invalidFile')]);
      return;
    }
    setErrors([]);
    setFile(file);
  };
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setHasSubmitted(true);
    const validRegistrationNumber = isValidMersisNumber(registrationNumber, taxRegistrationNumber);
    const validRegistryNumber = isValidRegistryNumber(registryNumber);
    const validTaxNumber = /^\d{10}$/.test(taxRegistrationNumber);
    const invalid =
      !registeredName.trim() ||
      !validRegistrationNumber ||
      !validRegistryNumber ||
      !validTaxNumber ||
      !taxDocument ||
      !declaration ||
      directors.some(
        (director) => !director.name.trim() || !director.identityNumber.trim() || !director.document
      );
    if (invalid) {
      setErrors([
        !validRegistrationNumber
          ? t('verification.businessForm.errors.mersis')
          : !validRegistryNumber
            ? t('verification.businessForm.errors.registryNumber')
            : !validTaxNumber
              ? t('verification.businessForm.errors.taxNumber')
              : t('verification.businessForm.errors.incomplete')
      ]);
      return;
    }
    startSubmitting(async () => {
      const data = new FormData();
      data.set('registeredName', registeredName);
      data.set('registrationNumber', registrationNumber);
      data.set('registryNumber', registryNumber);
      data.set('taxCountryCode', taxCountryCode);
      data.set('taxRegistrationNumber', taxRegistrationNumber);
      data.set('declaration', 'true');
      data.set(
        'directors',
        JSON.stringify(
          directors.map(({ name, identityNumber, role }) => ({ name, identityNumber, role }))
        )
      );
      data.set('taxDocument', taxDocument);
      directors.forEach((director, index) => {
        if (director.document) data.set(`directorDocument-${index}`, director.document);
      });
      const response = await fetch('/api/verification/business/draft', {
        method: 'POST',
        body: data
      });
      if (!response.ok) {
        setErrors([t('verification.businessForm.errors.failed')]);
        return;
      }
      setOpen(false);
      onSubmitted?.();
      toast.success(
        locale === 'tr'
          ? 'İşletme doğrulama taslağı kaydedildi.'
          : 'Business verification draft saved.'
      );
    });
  };
  const updateDirector = (index: number, value: Partial<Director>) =>
    setDirectors((current) =>
      current.map((director, itemIndex) =>
        itemIndex === index ? { ...director, ...value } : director
      )
    );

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
      {!wizardMode ? (
        <Button
          type='button'
          variant={isReviewMode ? 'outline' : 'default'}
          className='h-8 rounded-lg px-3.5 text-sm'
          disabled={!canStartSubmission || (!isReviewMode && !canSubmitVerification(caseStatus))}
          onClick={() => setOpen(true)}
        >
          {isReviewMode ? t('verification.actions.review') : t('verification.actions.submit')}
        </Button>
      ) : null}
      <DialogContent
        showCloseButton={false}
        className={`!inset-0 !grid h-dvh w-screen max-w-none translate-x-0 translate-y-0 grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden rounded-none border-0 p-0 sm:!max-w-none ${wizardMode ? 'lg:pl-80' : ''} ${wizardMode && !wizardClosing ? 'animate-verification-slide-up' : ''} ${wizardClosing ? 'animate-verification-slide-down' : ''}`}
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
            <span className='sr-only'>{t('verification.businessForm.actions.back')}</span>
          </DialogClose>
          <div>
            <DialogTitle className='text-base font-semibold'>
              {t('verification.businessForm.title')}
            </DialogTitle>
            <DialogDescription className='sr-only'>
              {t('verification.businessForm.description')}
            </DialogDescription>
          </div>
        </header>
        <form className='!grid min-h-0 grid-rows-[minmax(0,1fr)_auto]' onSubmit={submit} noValidate>
          <div className='min-h-0 overflow-y-auto px-5 py-5 sm:px-8 sm:py-6'>
            <div className='w-full space-y-4'>
              <p className='text-sm text-muted-foreground'>
                {t('verification.businessForm.description')}
              </p>
              <SubmissionStatusCard status={caseStatus} reviewNote={reviewNote} />
              <div className='flex items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'>
                <Icons.lock className='size-3.5' />
                {t('verification.businessForm.securityNotice')}
              </div>
              {errors.map((error) =>
                [
                  t('verification.businessForm.errors.mersis'),
                  t('verification.businessForm.errors.registryNumber'),
                  t('verification.businessForm.errors.taxNumber')
                ].includes(error) ? null : (
                  <p key={error} className='text-sm text-destructive'>
                    {error}
                  </p>
                )
              )}
              <fieldset
                disabled={isReviewMode}
                className='space-y-4 disabled:opacity-100 disabled:[&_button]:cursor-not-allowed disabled:[&_input]:cursor-not-allowed disabled:[&_label]:cursor-not-allowed disabled:[&_[role=button]]:cursor-not-allowed disabled:[&_[role=checkbox]]:cursor-not-allowed disabled:[&_[role=radio]]:cursor-not-allowed'
              >
                <Section title={t('verification.businessForm.sections.incorporation')}>
                  <div className='grid gap-5 md:grid-cols-2'>
                    <Field
                      label={t('verification.businessForm.fields.registeredName')}
                      hint={t('verification.businessForm.hints.registeredName')}
                    >
                      <Input
                        value={registeredName}
                        aria-invalid={hasSubmitted && !registeredName.trim()}
                        onChange={(event) => setRegisteredName(event.target.value)}
                      />
                    </Field>
                    <Field
                      label={t('verification.businessForm.fields.registrationNumber')}
                      hint={t('verification.businessForm.hints.registrationNumber')}
                    >
                      <Input
                        value={registrationNumber}
                        inputMode='numeric'
                        maxLength={16}
                        placeholder='0123456789000005'
                        aria-invalid={
                          hasSubmitted &&
                          !isValidMersisNumber(registrationNumber, taxRegistrationNumber)
                        }
                        onChange={(event) =>
                          setRegistrationNumber(event.target.value.replace(/\D/g, '').slice(0, 16))
                        }
                      />
                      {hasSubmitted &&
                      !isValidMersisNumber(registrationNumber, taxRegistrationNumber) ? (
                        <p className='text-xs leading-5 text-destructive'>
                          {t('verification.businessForm.errors.mersis')}
                        </p>
                      ) : null}
                    </Field>
                    <Field
                      label={t('verification.businessForm.fields.registryNumber')}
                      hint={t('verification.businessForm.hints.registryNumber')}
                    >
                      <Input
                        value={registryNumber}
                        inputMode='numeric'
                        maxLength={14}
                        placeholder='012345-6'
                        aria-invalid={hasSubmitted && !isValidRegistryNumber(registryNumber)}
                        onChange={(event) =>
                          setRegistryNumber(event.target.value.replace(/[^\d-]/g, '').slice(0, 14))
                        }
                      />
                      {hasSubmitted && !isValidRegistryNumber(registryNumber) ? (
                        <p className='text-xs leading-5 text-destructive'>
                          {t('verification.businessForm.errors.registryNumber')}
                        </p>
                      ) : null}
                    </Field>
                  </div>
                </Section>
                <Section title={t('verification.businessForm.sections.tax')}>
                  <div className='grid gap-5 md:grid-cols-2'>
                    <Field label={t('verification.businessForm.fields.taxCountry')}>
                      <div className='flex h-8 items-center gap-2 rounded-lg border border-input bg-muted/50 px-2.5 text-sm text-muted-foreground'>
                        <span>{flag('TR')}</span>
                        {t('verification.businessForm.countries.turkey')}
                      </div>
                    </Field>
                    <Field
                      label={t('verification.businessForm.fields.taxNumber')}
                      hint={t('verification.businessForm.hints.taxNumber')}
                    >
                      <Input
                        value={taxRegistrationNumber}
                        inputMode='numeric'
                        maxLength={10}
                        placeholder='1234567890'
                        aria-invalid={hasSubmitted && !/^\d{10}$/.test(taxRegistrationNumber)}
                        onChange={(event) =>
                          setTaxRegistrationNumber(
                            event.target.value.replace(/\D/g, '').slice(0, 10)
                          )
                        }
                      />
                      {hasSubmitted && !/^\d{10}$/.test(taxRegistrationNumber) ? (
                        <p className='text-xs leading-5 text-destructive'>
                          {t('verification.businessForm.errors.taxNumber')}
                        </p>
                      ) : null}
                    </Field>
                  </div>
                  <Upload
                    label={t('verification.businessForm.fields.taxDocument')}
                    hint={t('verification.businessForm.hints.taxDocument')}
                    file={taxDocument}
                    existingDocument={isReviewMode}
                    disabled={isReviewMode}
                    invalid={hasSubmitted && !taxDocument}
                    onChange={(file) => selectFile(file, setTaxDocument)}
                    onRemove={() => setTaxDocument(null)}
                  />
                </Section>
                <Section title={t('verification.businessForm.sections.directors')}>
                  <p className='text-sm text-muted-foreground'>
                    {t('verification.businessForm.directors.description')}
                  </p>
                  {directors.map((director, index) => (
                    <div key={index} className='mt-5 rounded-lg border p-4'>
                      <div className='grid gap-5 md:grid-cols-2'>
                        <Field label={t('verification.businessForm.fields.fullName')}>
                          <Input
                            value={director.name}
                            aria-invalid={hasSubmitted && !director.name.trim()}
                            onChange={(event) =>
                              updateDirector(index, { name: event.target.value })
                            }
                          />
                        </Field>
                        <Field
                          label={t('verification.businessForm.fields.identityNumber')}
                          hint={t('verification.businessForm.hints.identityNumber')}
                        >
                          <Input
                            value={director.identityNumber}
                            aria-invalid={hasSubmitted && !director.identityNumber.trim()}
                            onChange={(event) =>
                              updateDirector(index, { identityNumber: event.target.value })
                            }
                          />
                        </Field>
                      </div>
                      <div className='mt-5'>
                        <Upload
                          label={t('verification.businessForm.fields.identityDocument')}
                          hint={t('verification.businessForm.hints.identityDocument')}
                          file={director.document}
                          existingDocument={isReviewMode}
                          disabled={isReviewMode}
                          invalid={hasSubmitted && !director.document}
                          onChange={(file) =>
                            selectFile(file, (document) => updateDirector(index, { document }))
                          }
                          onRemove={() => updateDirector(index, { document: null })}
                          compact
                        />
                        <div className='mt-4 space-y-2'>
                          <p className='text-sm font-medium'>
                            {t('verification.businessForm.directors.rolePrompt')}
                          </p>
                          <div className='flex items-center justify-between gap-4'>
                            <RadioGroup
                              value={director.role}
                              onValueChange={(value) =>
                                updateDirector(index, { role: value as Role })
                              }
                              className='flex flex-wrap gap-5'
                            >
                              {(
                                [
                                  [
                                    'director',
                                    t('verification.businessForm.directors.roles.director')
                                  ],
                                  ['ubo', 'UBO'],
                                  [
                                    'director_and_ubo',
                                    t('verification.businessForm.directors.roles.directorAndUbo')
                                  ]
                                ] as const
                              ).map(([value, label]) => (
                                <label key={value} className='flex items-center gap-2 text-sm'>
                                  <RadioGroupItem value={value} disabled={isReviewMode} />
                                  {label}
                                </label>
                              ))}
                            </RadioGroup>
                            {index > 0 ? (
                              <Button
                                type='button'
                                variant='ghost'
                                size='sm'
                                className='shrink-0 text-destructive hover:text-destructive'
                                disabled={isReviewMode}
                                onClick={() =>
                                  setDirectors((current) =>
                                    current.filter((_, directorIndex) => directorIndex !== index)
                                  )
                                }
                              >
                                <Icons.trash className='mr-1 size-3.5' />
                                {t('verification.businessForm.actions.remove')}
                              </Button>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                  <Button
                    type='button'
                    variant='secondary'
                    className='mt-4'
                    disabled={isReviewMode || directors.length >= 10}
                    onClick={() =>
                      setDirectors((current) => [
                        ...current,
                        { name: '', identityNumber: '', role: 'director', document: null }
                      ])
                    }
                  >
                    <Icons.add className='mr-1 size-4' />
                    {t('verification.businessForm.actions.addDirector')}
                  </Button>
                </Section>
                <label
                  className={`flex items-start gap-3 rounded-lg border bg-muted/30 px-4 py-3 text-sm ${hasSubmitted && !declaration ? 'border-destructive bg-destructive/5' : ''}`}
                >
                  <Checkbox
                    checked={declaration}
                    onCheckedChange={(checked) => setDeclaration(Boolean(checked))}
                    disabled={isReviewMode}
                  />
                  <span>{t('verification.businessForm.declaration')}</span>
                </label>
              </fieldset>
            </div>
          </div>
          {!isReviewMode && (
            <footer className='flex shrink-0 items-center justify-end gap-3 border-t bg-background px-5 py-4 sm:px-8'>
              <DialogClose
                render={<Button type='button' variant='secondary' className='h-9 px-4' />}
              >
                {t('verification.businessForm.actions.cancel')}
              </DialogClose>
              <LoadingButton
                type='submit'
                variant='default'
                className='h-9 px-4'
                loading={isSubmitting}
                loadingLabel={t('verification.businessForm.actions.submitting')}
              >
                {t('verification.businessForm.actions.submitAndContinue')}
              </LoadingButton>
            </footer>
          )}
        </form>
      </DialogContent>
    </Dialog>
  );
}

function isValidMersisNumber(value: string, taxNumber: string) {
  if (!/^\d{16}$/.test(value)) return false;

  // Standard company MERSIS numbers start with 0 and contain the 10-digit VKN.
  // A non-zero 16-digit value is accepted for temporary MERSIS numbers.
  return value[0] !== '0' || !/^\d{10}$/.test(taxNumber) || value.slice(1, 11) === taxNumber;
}

function isValidRegistryNumber(value: string) {
  return /^\d{6,10}-\d{1,3}$/.test(value);
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <Collapsible open={open} onOpenChange={setOpen} className='rounded-xl border bg-card'>
      <CollapsibleTrigger className='flex w-full items-center justify-between px-4 py-4 text-left text-sm font-semibold'>
        {title}
        <Icons.chevronDown className='size-4 transition-transform data-[panel-open]:rotate-180' />
      </CollapsibleTrigger>
      <CollapsibleContent className='border-t px-4 py-5'>{children}</CollapsibleContent>
    </Collapsible>
  );
}
function Field({
  label,
  hint,
  children
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className='block space-y-1.5'>
      <span className='text-sm font-medium'>{label}</span>
      {children}
      {hint && <span className='block text-xs leading-5 text-muted-foreground'>{hint}</span>}
    </label>
  );
}
function Upload({
  label,
  hint,
  file,
  onChange,
  onRemove,
  compact = false,
  invalid = false,
  existingDocument = false,
  disabled = false
}: {
  label: string;
  hint: string;
  file: File | null;
  onChange: (file: File | null) => void;
  onRemove: () => void;
  compact?: boolean;
  invalid?: boolean;
  existingDocument?: boolean;
  disabled?: boolean;
}) {
  const { t } = useI18n();
  const inputId = useId();

  return (
    <div className={compact ? 'mt-5' : 'mt-5'}>
      <p className='text-sm font-medium'>{label}</p>
      {file || existingDocument ? (
        <div className='mt-1.5 flex flex-col gap-3 rounded-lg border border-dashed p-4 sm:flex-row sm:items-center'>
          <Icons.post className='size-7 shrink-0 text-muted-foreground' />
          <span className='min-w-0 flex-1'>
            <span className='block truncate text-sm font-medium'>
              {file?.name ?? t('verification.businessForm.upload.uploadedDocument')}
            </span>
            <span className='mt-1 block text-sm text-muted-foreground'>
              {t('verification.businessForm.upload.documentAttached')}
            </span>
          </span>
          {!disabled && (
            <Button type='button' variant='ghost' size='sm' onClick={onRemove}>
              {t('verification.businessForm.actions.remove')}
            </Button>
          )}
        </div>
      ) : (
        <label
          htmlFor={inputId}
          className={`relative mt-1.5 flex cursor-pointer items-center gap-3 rounded-lg border border-dashed p-4 transition-colors hover:bg-muted/40 has-[:focus-visible]:border-ring has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50 ${invalid ? 'border-destructive bg-destructive/5' : ''}`}
        >
          <Icons.post className='size-7 text-muted-foreground' />
          <span className='min-w-0 flex-1'>
            <span className='block text-sm font-medium'>
              {t('verification.businessForm.upload.chooseFile')}
            </span>
            <span className='mt-1 block text-sm text-muted-foreground'>
              {t('verification.businessForm.upload.fileHint')}
            </span>
          </span>
          <Input
            id={inputId}
            className='absolute inset-0 size-full cursor-pointer opacity-0'
            type='file'
            accept='.pdf,.jpg,.jpeg,.png,.doc,.docx'
            disabled={disabled}
            onChange={(event) => onChange(event.target.files?.[0] ?? null)}
          />
        </label>
      )}
      <p className='mt-1.5 text-xs leading-5 text-muted-foreground'>{hint}</p>
    </div>
  );
}
function flag(code: string) {
  return String.fromCodePoint(...[...code].map((character) => 127397 + character.charCodeAt(0)));
}
