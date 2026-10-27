'use client';

import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import {
  clearProductInformationDraft,
  saveProductInformationDraft
} from '@/features/verification/product-information/actions';
import {
  acquisitionValues,
  deliveryModelValues,
  fulfilmentValues,
  integrationValues,
  productCategoryValues,
  productStageValues,
  riskFlagValues
} from '@/features/verification/product-information/constants';
import {
  productInformationSubmissionSchema,
  type ProductInformationDraft
} from '@/features/verification/product-information/schema';
import { SubmissionStatusCard } from '@/features/verification/components/submission-status-card';
import {
  canSubmitVerification,
  type VerificationCaseStatus
} from '@/features/verification/case-status';
import { useI18n } from '@/i18n/provider';
import { Icons } from '@/components/icons';
import { ActionButton } from '@/components/ui/action-button';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  VerificationWizardSidebar,
  type VerificationWizardStep
} from '@/features/verification/components/verification-wizard-sidebar';

const emptyDraft: ProductInformationDraft = {
  websiteUrls: [''],
  socialUrls: [''],
  productDescription: '',
  productCategory: '',
  fulfilmentMethods: [],
  fulfilmentDetails: '',
  deliveryModel: '',
  riskFlags: [],
  integrationMethods: [],
  acquisitionChannels: [],
  acquisitionDetails: '',
  productStage: '',
  currentPaymentProvider: ''
};

type OptionGroup = 'fulfilmentMethods' | 'riskFlags' | 'integrationMethods' | 'acquisitionChannels';
type FormErrorKey =
  | 'websiteUrls'
  | 'productDescription'
  | 'productCategory'
  | 'fulfilmentMethods'
  | 'fulfilmentDetails'
  | 'deliveryModel'
  | 'riskFlags'
  | 'integrationMethods'
  | 'acquisitionChannels'
  | 'acquisitionDetails'
  | 'socialUrls'
  | 'productStage'
  | 'currentPaymentProvider'
  | 'policy';

export function ProductInformationDialog({
  initialDraft,
  initialDraftSavedAt,
  initialPolicyAccepted = false,
  caseStatus,
  reviewNote,
  openOnMount = false,
  wizardMode = false,
  wizardStep = 'productInformation',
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
  onDraftStateChange,
  onSubmitted
}: {
  initialDraft?: ProductInformationDraft | null;
  initialDraftSavedAt?: string | null;
  initialPolicyAccepted?: boolean;
  caseStatus?: VerificationCaseStatus | null;
  reviewNote?: string | null;
  openOnMount?: boolean;
  wizardMode?: boolean;
  wizardStep?: VerificationWizardStep;
  wizardStatuses?: Partial<Record<VerificationWizardStep, string | null>>;
  wizardSteps?: VerificationWizardStep[];
  onWizardStepChange?: (step: VerificationWizardStep) => void;
  onWizardClose?: () => void;
  wizardClosing?: boolean;
  onDraftStateChange?: (
    draft: ProductInformationDraft | null,
    savedAt: string | null,
    policyAccepted: boolean
  ) => void;
  onSubmitted?: (draft: ProductInformationDraft) => void;
}) {
  const { locale, t } = useI18n();
  const isReviewMode =
    caseStatus === 'pending' || caseStatus === 'approved' || caseStatus === 'rejected';
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<ProductInformationDraft>(() =>
    normalizeDraft(initialDraft ?? emptyDraft)
  );
  const [policyAccepted, setPolicyAccepted] = useState(initialPolicyAccepted);
  const [errors, setErrors] = useState<Partial<Record<FormErrorKey, string>>>({});
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(initialDraftSavedAt ?? null);
  const [isSaving, startSaving] = useTransition();
  const [isClearing, startClearing] = useTransition();
  const [isSubmitting, startSubmitting] = useTransition();

  const setField = <K extends keyof ProductInformationDraft>(
    field: K,
    value: ProductInformationDraft[K]
  ) => {
    setDraft((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const setChoice = (
    field: 'productCategory' | 'deliveryModel' | 'productStage',
    value: string
  ) => {
    setDraft((current) => ({ ...current, [field]: value }) as ProductInformationDraft);
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const toggleOption = (group: OptionGroup, value: string) => {
    setDraft((current) => {
      const selected = current[group] as string[];
      if (group === 'riskFlags' && value === 'none')
        return { ...current, riskFlags: selected.includes('none') ? [] : ['none'] };
      const cleaned =
        group === 'riskFlags' ? selected.filter((option) => option !== 'none') : selected;
      const next = cleaned.includes(value)
        ? cleaned.filter((option) => option !== value)
        : [...cleaned, value];
      return { ...current, [group]: next } as ProductInformationDraft;
    });
    setErrors((current) => ({ ...current, [group]: undefined }));
  };

  const updateUrl = (field: 'websiteUrls' | 'socialUrls', index: number, value: string) => {
    setDraft((current) => ({
      ...current,
      [field]: current[field].map((url, currentIndex) => (currentIndex === index ? value : url))
    }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const addUrl = (field: 'websiteUrls' | 'socialUrls') => {
    setDraft((current) => {
      const urls = current[field];
      return urls.at(-1)?.trim() && urls.length < 10
        ? { ...current, [field]: [...urls, ''] }
        : current;
    });
  };

  const handleSaveDraft = () => {
    if (isReviewMode) return;

    startSaving(async () => {
      const result = await saveProductInformationDraft(draft, policyAccepted);
      if (!result.success) {
        toast.error(t(`verification.productForm.toast.${result.error}`));
        return;
      }
      setDraft(normalizeDraft(result.draft));
      setDraftSavedAt(result.savedAt);
      onDraftStateChange?.(normalizeDraft(result.draft), result.savedAt, policyAccepted);
      toast.success(t('verification.productForm.toast.draftSaved'));
    });
  };

  const handleClearDraft = () => {
    if (isReviewMode) return;

    startClearing(async () => {
      const result = await clearProductInformationDraft();

      if (!result.success) {
        toast.error(t(`verification.productForm.toast.${result.error}`));
        return;
      }

      setDraft(emptyDraft);
      setDraftSavedAt(null);
      setPolicyAccepted(false);
      setErrors({});
      onDraftStateChange?.(null, null, false);
      toast.success(t('verification.productForm.toast.draftCleared'));
    });
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isReviewMode) return;
    const validation = productInformationSubmissionSchema.safeParse({
      ...draft,
      policyAccepted
    });
    if (!validation.success) {
      const nextErrors: Partial<Record<FormErrorKey, string>> = {};
      for (const issue of validation.error.issues) {
        const key = issue.path[0] as FormErrorKey | undefined;
        if (issue.path[0] === 'policyAccepted') {
          nextErrors.policy = t('verification.productForm.validation.policyRequired');
        } else if (key && key !== 'policy' && !nextErrors[key]) {
          nextErrors[key] = t('verification.productForm.validation.required');
        }
      }
      if (!policyAccepted)
        nextErrors.policy = t('verification.productForm.validation.policyRequired');
      setErrors(nextErrors);
      const firstError = document.querySelector('[aria-invalid="true"]');
      firstError?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (!Object.keys(nextErrors).length) {
        toast.error(t('verification.productForm.validation.required'));
      }
      return;
    }
    startSubmitting(async () => {
      const result = await saveProductInformationDraft(draft, policyAccepted);

      if (!result.success) {
        toast.error(t(`verification.productForm.toast.${result.error}`));
        return;
      }

      setOpen(false);
      setDraft(normalizeDraft(result.draft));
      setDraftSavedAt(result.savedAt);
      onDraftStateChange?.(normalizeDraft(result.draft), result.savedAt, policyAccepted);
      onSubmitted?.(normalizeDraft(result.draft));
      toast.success(t('verification.productForm.toast.draftSaved'));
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
      {!wizardMode ? (
        <Button
          type='button'
          variant={isReviewMode ? 'outline' : 'default'}
          className='h-8 rounded-lg px-3.5 text-sm'
          disabled={!isReviewMode && !canSubmitVerification(caseStatus)}
          onClick={() => setOpen(true)}
        >
          {isReviewMode ? t('verification.actions.review') : t('verification.actions.submit')}
        </Button>
      ) : null}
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
            <span className='sr-only'>{t('verification.productForm.actions.back')}</span>
          </DialogClose>
          <div>
            <DialogTitle className='text-base font-semibold'>
              {t('verification.productForm.title')}
            </DialogTitle>
            <DialogDescription className='sr-only'>
              {t('verification.productForm.description')}
            </DialogDescription>
          </div>
        </header>
        <form className='flex min-h-0 flex-1 flex-col' onSubmit={handleSubmit} noValidate>
          <fieldset
            disabled={isReviewMode}
            className='flex min-h-0 flex-1 flex-col border-0 p-0 disabled:[&_button]:cursor-not-allowed disabled:[&_input]:cursor-not-allowed disabled:[&_label]:cursor-not-allowed disabled:[&_[role=button]]:cursor-not-allowed disabled:[&_[role=checkbox]]:cursor-not-allowed disabled:[&_[role=radio]]:cursor-not-allowed'
          >
            <div className='min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-8 sm:py-6'>
              <p className='mb-6 text-sm text-muted-foreground'>
                {t('verification.productForm.description')}
              </p>
              <div className='mb-4'>
                <SubmissionStatusCard status={caseStatus} reviewNote={reviewNote} />
              </div>
              {draftSavedAt && (!caseStatus || caseStatus === 'draft') ? (
                <div className='mb-4 flex items-center justify-between rounded-lg border bg-muted/50 px-3 py-2 text-sm text-muted-foreground'>
                  <span className='flex items-center gap-2'>
                    <Icons.clock className='size-4' />
                    {t('verification.productForm.draft.restored')} ·{' '}
                    {formatRelativeTime(draftSavedAt, locale)}
                  </span>
                  <ActionButton
                    size='md'
                    tone='white'
                    disabled={isClearing}
                    onClick={handleClearDraft}
                    className='h-7 px-2.5 text-xs'
                  >
                    {isClearing
                      ? t('verification.productForm.draft.clearing')
                      : t('verification.productForm.draft.clear')}
                  </ActionButton>
                </div>
              ) : null}
              <div className='rounded-xl border bg-card p-5 sm:p-6'>
                <div className='mx-auto max-w-5xl space-y-8'>
                  <FormField
                    label={t('verification.productForm.fields.websiteUrls')}
                    required
                    error={errors.websiteUrls}
                  >
                    <UrlInputs
                      urls={draft.websiteUrls}
                      onChange={(index, value) => updateUrl('websiteUrls', index, value)}
                      onAdd={() => addUrl('websiteUrls')}
                      addLabel={t('verification.productForm.actions.addWebsite')}
                      invalid={Boolean(errors.websiteUrls)}
                    />
                  </FormField>
                  <FormField
                    label={t('verification.productForm.fields.productDescription')}
                    required
                    error={errors.productDescription}
                  >
                    <Textarea
                      aria-invalid={Boolean(errors.productDescription)}
                      className='min-h-28 resize-y'
                      value={draft.productDescription}
                      onChange={(event) => setField('productDescription', event.target.value)}
                      placeholder={t('verification.productForm.placeholders.productDescription')}
                    />
                  </FormField>
                  <SelectField
                    value={draft.productCategory}
                    onValueChange={(value) => setChoice('productCategory', value)}
                    label={t('verification.productForm.fields.productCategory')}
                    placeholder={t('verification.productForm.placeholders.selectCategory')}
                    options={productCategoryValues}
                    t={t}
                    translationGroup='categories'
                    error={errors.productCategory}
                  />
                  <CheckGroup
                    label={t('verification.productForm.fields.fulfilment')}
                    required
                    options={fulfilmentValues}
                    selected={draft.fulfilmentMethods}
                    onToggle={(value) => toggleOption('fulfilmentMethods', value)}
                    t={t}
                    translationGroup='fulfilment'
                    error={errors.fulfilmentMethods}
                    disabled={isReviewMode}
                  />
                  <FormField
                    label={t('verification.productForm.fields.fulfilmentDetails')}
                    required
                    error={errors.fulfilmentDetails}
                  >
                    <Textarea
                      aria-invalid={Boolean(errors.fulfilmentDetails)}
                      className='min-h-20 resize-y'
                      value={draft.fulfilmentDetails}
                      onChange={(event) => setField('fulfilmentDetails', event.target.value)}
                      placeholder={t('verification.productForm.placeholders.fulfilmentDetails')}
                    />
                  </FormField>
                  <SelectField
                    value={draft.deliveryModel}
                    onValueChange={(value) => setChoice('deliveryModel', value)}
                    label={t('verification.productForm.fields.deliveryModel')}
                    placeholder={t('verification.productForm.placeholders.selectDeliveryModel')}
                    options={deliveryModelValues}
                    t={t}
                    translationGroup='deliveryModels'
                    error={errors.deliveryModel}
                  />
                  <CheckGroup
                    label={t('verification.productForm.fields.riskFlags')}
                    required
                    options={riskFlagValues}
                    selected={draft.riskFlags}
                    onToggle={(value) => toggleOption('riskFlags', value)}
                    t={t}
                    translationGroup='riskFlags'
                    error={errors.riskFlags}
                    disabled={isReviewMode}
                  />
                  <CheckGroup
                    label={t('verification.productForm.fields.integrations')}
                    required
                    options={integrationValues}
                    selected={draft.integrationMethods}
                    onToggle={(value) => toggleOption('integrationMethods', value)}
                    t={t}
                    translationGroup='integrations'
                    error={errors.integrationMethods}
                    disabled={isReviewMode}
                  />
                  <CheckGroup
                    label={t('verification.productForm.fields.acquisition')}
                    required
                    options={acquisitionValues}
                    selected={draft.acquisitionChannels}
                    onToggle={(value) => toggleOption('acquisitionChannels', value)}
                    t={t}
                    translationGroup='acquisition'
                    error={errors.acquisitionChannels}
                    disabled={isReviewMode}
                  />
                  {draft.acquisitionChannels.includes('other') ? (
                    <FormField
                      label={t('verification.productForm.fields.acquisitionDetails')}
                      required
                      error={errors.acquisitionDetails}
                    >
                      <Input
                        aria-invalid={Boolean(errors.acquisitionDetails)}
                        value={draft.acquisitionDetails}
                        onChange={(event) => setField('acquisitionDetails', event.target.value)}
                        placeholder={t('verification.productForm.placeholders.acquisitionOther')}
                      />
                    </FormField>
                  ) : null}
                  <FormField
                    label={t('verification.productForm.fields.socialUrls')}
                    required
                    error={errors.socialUrls}
                  >
                    <UrlInputs
                      urls={draft.socialUrls}
                      onChange={(index, value) => updateUrl('socialUrls', index, value)}
                      onAdd={() => addUrl('socialUrls')}
                      addLabel={t('verification.productForm.actions.addSocial')}
                      invalid={Boolean(errors.socialUrls)}
                    />
                  </FormField>
                  <SelectField
                    value={draft.productStage}
                    onValueChange={(value) => setChoice('productStage', value)}
                    label={t('verification.productForm.fields.productStage')}
                    placeholder={t('verification.productForm.placeholders.selectProductStage')}
                    options={productStageValues}
                    t={t}
                    translationGroup='productStages'
                    error={errors.productStage}
                  />
                  <FormField
                    label={t('verification.productForm.fields.paymentProvider')}
                    required
                    error={errors.currentPaymentProvider}
                  >
                    <Input
                      aria-invalid={Boolean(errors.currentPaymentProvider)}
                      value={draft.currentPaymentProvider}
                      onChange={(event) => setField('currentPaymentProvider', event.target.value)}
                      placeholder={t('verification.productForm.placeholders.paymentProvider')}
                    />
                  </FormField>
                </div>
              </div>
              <div
                className='mx-auto mt-5 max-w-5xl rounded-xl border bg-muted/50 p-4 data-[invalid=true]:border-destructive data-[invalid=true]:bg-destructive/5'
                data-invalid={Boolean(errors.policy)}
              >
                <div className='flex items-start gap-3'>
                  <Checkbox
                    id='product-information-policy'
                    checked={policyAccepted}
                    onCheckedChange={(value) => {
                      setPolicyAccepted(value);
                      setErrors((current) => ({ ...current, policy: undefined }));
                    }}
                    disabled={isReviewMode}
                    className='mt-0.5'
                    aria-invalid={Boolean(errors.policy)}
                  />
                  <label
                    htmlFor='product-information-policy'
                    className='cursor-pointer text-sm leading-6 text-muted-foreground'
                  >
                    {t('verification.productForm.policy.prefix')}{' '}
                    <a
                      href='https://docs.dodopayments.com/miscellaneous/merchant-acceptance'
                      target='_blank'
                      rel='noreferrer'
                      className='underline underline-offset-4 hover:text-foreground'
                    >
                      {t('verification.productForm.policy.link')}
                    </a>{' '}
                    {t('verification.productForm.policy.suffix')}
                  </label>
                </div>
                {errors.policy ? (
                  <p className='mt-2 text-sm text-destructive'>{errors.policy}</p>
                ) : null}
              </div>
            </div>
          </fieldset>
          {!isReviewMode ? (
            <footer className='flex shrink-0 items-center justify-end gap-3 border-t bg-background px-5 py-4 sm:px-8'>
              <LoadingButton
                type='button'
                variant='secondary'
                className='h-9 px-4'
                loading={isSaving || isClearing}
                loadingLabel={t('verification.actions.saving')}
                disabled={isSubmitting}
                onClick={handleSaveDraft}
              >
                {t('verification.productForm.actions.saveDraft')}
              </LoadingButton>
              <LoadingButton
                type='submit'
                className='h-9 px-4'
                loading={isSubmitting}
                loadingLabel={t('verification.actions.saving')}
                disabled={isSaving || isClearing}
              >
                {t('verification.productForm.actions.submitAndContinue')}
              </LoadingButton>
            </footer>
          ) : null}
        </form>
      </DialogContent>
    </Dialog>
  );
}

function normalizeDraft(draft: ProductInformationDraft): ProductInformationDraft {
  return {
    ...emptyDraft,
    ...draft,
    websiteUrls: draft.websiteUrls.length ? draft.websiteUrls : [''],
    socialUrls: draft.socialUrls.length ? draft.socialUrls : ['']
  };
}

function formatRelativeTime(value: string, locale: string) {
  const seconds = Math.round((new Date(value).getTime() - Date.now()) / 1000);
  const formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });

  if (Math.abs(seconds) < 60) return formatter.format(seconds, 'second');
  if (Math.abs(seconds) < 3600) return formatter.format(Math.round(seconds / 60), 'minute');
  if (Math.abs(seconds) < 86400) return formatter.format(Math.round(seconds / 3600), 'hour');
  return formatter.format(Math.round(seconds / 86400), 'day');
}

function hasValidUrls(urls: string[]) {
  const values = urls.filter((url) => url.trim());
  if (!values.length) return false;

  return values.every((value) => {
    try {
      const url = new URL(value.includes('://') ? value : `https://${value}`);
      return url.protocol === 'https:' && Boolean(url.hostname) && !url.username && !url.password;
    } catch {
      return false;
    }
  });
}

function FormField({
  label,
  required = false,
  error,
  children
}: {
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className='space-y-2'>
      <div className={error ? 'text-sm font-medium text-destructive' : 'text-sm font-medium'}>
        {label}
        {required ? <span className='ml-1 text-destructive'>*</span> : null}
      </div>
      {children}
      {error ? <p className='text-sm text-destructive'>{error}</p> : null}
    </div>
  );
}

function SelectField({
  value,
  onValueChange,
  label,
  placeholder,
  options,
  t,
  translationGroup,
  error,
  disabled = false
}: {
  value: string;
  onValueChange: (value: string) => void;
  label: string;
  placeholder: string;
  options: readonly string[];
  t: (key: string) => string;
  translationGroup: string;
  error?: string;
  disabled?: boolean;
}) {
  return (
    <FormField label={label} required error={error}>
      <Select
        value={value}
        onValueChange={(nextValue) => onValueChange(nextValue ?? '')}
        disabled={disabled}
      >
        <SelectTrigger className='h-10 w-full' aria-invalid={Boolean(error)}>
          <SelectValue placeholder={placeholder}>
            {(selectedValue) =>
              selectedValue
                ? t(`verification.productForm.${translationGroup}.${selectedValue}`)
                : placeholder
            }
          </SelectValue>
        </SelectTrigger>
        <SelectContent align='start' className='max-h-72'>
          <SelectGroup>
            {options.map((option) => (
              <SelectItem key={option} value={option}>
                {t(`verification.productForm.${translationGroup}.${option}`)}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </FormField>
  );
}

function UrlInputs({
  urls,
  onChange,
  onAdd,
  addLabel,
  invalid = false
}: {
  urls: string[];
  onChange: (index: number, value: string) => void;
  onAdd: () => void;
  addLabel: string;
  invalid?: boolean;
}) {
  const canAdd = Boolean(urls.at(-1)?.trim()) && urls.length < 10;
  return (
    <div className='space-y-2'>
      {urls.map((url, index) => (
        <div key={index} className='flex'>
          <span
            className={
              invalid
                ? 'inline-flex h-10 items-center rounded-l-lg border border-r-0 border-destructive bg-destructive/5 px-3 text-sm text-muted-foreground'
                : 'inline-flex h-10 items-center rounded-l-lg border border-r-0 border-input bg-muted px-3 text-sm text-muted-foreground'
            }
          >
            https://
          </span>
          <Input
            aria-invalid={invalid}
            value={url}
            onChange={(event) => onChange(index, event.target.value)}
            placeholder='www.example.com'
            className='h-10 rounded-l-none'
          />
        </div>
      ))}
      <Button type='button' variant='outline' size='sm' onClick={onAdd} disabled={!canAdd}>
        <Icons.add />
        {addLabel}
      </Button>
    </div>
  );
}

function CheckGroup({
  label,
  required = false,
  options,
  selected,
  onToggle,
  t,
  translationGroup,
  error,
  disabled = false
}: {
  label: string;
  required?: boolean;
  options: readonly string[];
  selected: string[];
  onToggle: (value: string) => void;
  t: (key: string) => string;
  translationGroup: string;
  error?: string;
  disabled?: boolean;
}) {
  return (
    <div
      className={
        error
          ? 'space-y-3 rounded-lg border border-destructive/60 bg-destructive/5 p-3'
          : 'space-y-3'
      }
    >
      <div className={error ? 'text-sm font-medium text-destructive' : 'text-sm font-medium'}>
        {label}
        {required ? <span className='ml-1 text-destructive'>*</span> : null}
      </div>
      <div className='space-y-3'>
        {options.map((option) => {
          const id = `${translationGroup}-${option}`;
          return (
            <label
              key={option}
              htmlFor={id}
              className='flex cursor-pointer items-center gap-3 text-sm text-muted-foreground'
            >
              <Checkbox
                id={id}
                checked={selected.includes(option)}
                onCheckedChange={() => onToggle(option)}
                disabled={disabled}
                aria-invalid={Boolean(error)}
              />
              {t(`verification.productForm.${translationGroup}.${option}`)}
            </label>
          );
        })}
      </div>
      {error ? <p className='text-sm text-destructive'>{error}</p> : null}
    </div>
  );
}
