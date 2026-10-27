'use client';

import { useMemo, useState, useTransition } from 'react';
import {
  AsYouType,
  getCountries,
  getCountryCallingCode,
  type CountryCode
} from 'libphonenumber-js/max';
import { toast } from 'sonner';
import { CountryFlag } from '@/components/country-flag';
import { submitBankVerification } from '@/features/verification/bank/actions';
import {
  turkeyProvinces,
  type BankVerificationDraft,
  isValidIban,
  isValidInternationalPhone
} from '@/features/verification/bank/schema';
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
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList
} from '@/components/ui/command';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  VerificationWizardSidebar,
  type VerificationWizardStep
} from '@/features/verification/components/verification-wizard-sidebar';

type FormValues = BankVerificationDraft;
type FieldName = keyof FormValues;

const initialValues: FormValues = {
  phoneCountryCode: 'TR',
  phoneE164: '+90',
  registeredAddressCountry: 'TR',
  registeredAddressLine1: '',
  registeredAddressCity: '',
  registeredAddressState: '',
  registeredAddressPostalCode: '',
  bankAccountCountry: 'TR',
  payoutCurrency: 'try',
  transferMethod: 'local',
  accountHolderName: '',
  iban: '',
  swiftBic: '',
  bankAddressCountry: 'TR',
  bankAddressLine1: '',
  bankCity: '',
  bankState: '',
  bankPostalCode: ''
};

const reviewStatuses: VerificationCaseStatus[] = ['pending', 'approved', 'rejected'];

export function BankVerificationDialog({
  caseStatus,
  canStartSubmission = true,
  initialDraft,
  reviewNote,
  openOnMount = false,
  wizardMode = false,
  wizardStep = 'bankVerification',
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
  canSubmitForReview = true,
  onSubmitted
}: {
  caseStatus?: VerificationCaseStatus | null;
  canStartSubmission?: boolean;
  initialDraft?: BankVerificationDraft | null;
  reviewNote?: string | null;
  openOnMount?: boolean;
  wizardMode?: boolean;
  wizardStep?: VerificationWizardStep;
  wizardStatuses?: Partial<Record<VerificationWizardStep, string | null>>;
  wizardSteps?: VerificationWizardStep[];
  onWizardStepChange?: (step: VerificationWizardStep) => void;
  onWizardClose?: () => void;
  wizardClosing?: boolean;
  canSubmitForReview?: boolean;
  onSubmitted?: () => void;
}) {
  const { t, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<FormValues>(initialDraft ?? initialValues);
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [isSubmitting, startSubmitting] = useTransition();
  const isReviewMode = Boolean(caseStatus && reviewStatuses.includes(caseStatus));

  const countryNames = useMemo(
    () => new Intl.DisplayNames([locale === 'tr' ? 'tr' : 'en'], { type: 'region' }),
    [locale]
  );
  const countries = useMemo(
    () =>
      getCountries().map((code) => ({
        code,
        name: countryNames.of(code) ?? code,
        callingCode: getCountryCallingCode(code)
      })),
    [countryNames]
  );
  const selectedPhoneCountry =
    countries.find((country) => country.code === values.phoneCountryCode) ??
    countries.find((country) => country.code === 'TR')!;
  const localPhoneNumber = formatLocalPhoneNumber(
    values.phoneE164,
    selectedPhoneCountry.code,
    selectedPhoneCountry.callingCode
  );

  const setField = (field: FieldName, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const openDialog = () => {
    setValues(initialDraft ?? initialValues);
    setErrors({});
    setOpen(true);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const required = t('verification.bankForm.validation.required');
    const nextErrors: Partial<Record<FieldName, string>> = {};
    const requiredFields: FieldName[] = [
      'phoneE164',
      'registeredAddressLine1',
      'registeredAddressCity',
      'registeredAddressState',
      'registeredAddressPostalCode',
      'payoutCurrency',
      'accountHolderName',
      'iban',
      'bankAddressLine1',
      'bankCity',
      'bankState',
      'bankPostalCode'
    ];
    for (const field of requiredFields) if (!values[field]?.trim()) nextErrors[field] = required;
    if (!isValidInternationalPhone(values.phoneE164, values.phoneCountryCode))
      nextErrors.phoneE164 = t('verification.bankForm.validation.phone');
    if (values.iban && !isValidIban(values.iban))
      nextErrors.iban = t('verification.bankForm.validation.iban');
    if (
      values.swiftBic &&
      !/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(values.swiftBic.replace(/\s/g, '').toUpperCase())
    )
      nextErrors.swiftBic = t('verification.bankForm.validation.swiftBic');
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    startSubmitting(async () => {
      const result = await submitBankVerification(values);
      if (!result.success) {
        const fieldLabels: Partial<Record<FieldName, string>> = {
          phoneCountryCode: t('verification.bankForm.validation.fieldLabels.phoneCountryCode'),
          phoneE164: t('verification.bankForm.validation.fieldLabels.phoneE164'),
          registeredAddressCountry: t(
            'verification.bankForm.validation.fieldLabels.registeredAddressCountry'
          ),
          registeredAddressLine1: t(
            'verification.bankForm.validation.fieldLabels.registeredAddressLine1'
          ),
          registeredAddressCity: t(
            'verification.bankForm.validation.fieldLabels.registeredAddressCity'
          ),
          registeredAddressState: t(
            'verification.bankForm.validation.fieldLabels.registeredAddressState'
          ),
          registeredAddressPostalCode: t(
            'verification.bankForm.validation.fieldLabels.registeredAddressPostalCode'
          ),
          bankAccountCountry: t('verification.bankForm.validation.fieldLabels.bankAccountCountry'),
          payoutCurrency: t('verification.bankForm.validation.fieldLabels.payoutCurrency'),
          transferMethod: t('verification.bankForm.validation.fieldLabels.transferMethod'),
          accountHolderName: t('verification.bankForm.validation.fieldLabels.accountHolderName'),
          iban: t('verification.bankForm.validation.fieldLabels.iban'),
          swiftBic: t('verification.bankForm.validation.fieldLabels.swiftBic'),
          bankAddressCountry: t('verification.bankForm.validation.fieldLabels.bankAddressCountry'),
          bankAddressLine1: t('verification.bankForm.validation.fieldLabels.bankAddressLine1'),
          bankCity: t('verification.bankForm.validation.fieldLabels.bankCity'),
          bankState: t('verification.bankForm.validation.fieldLabels.bankState'),
          bankPostalCode: t('verification.bankForm.validation.fieldLabels.bankPostalCode')
        };
        const invalidFieldLabels =
          result.error === 'invalid'
            ? (result.fields ?? [])
                .map((field) => fieldLabels[field as FieldName])
                .filter((label): label is string => Boolean(label))
            : [];
        const validationDetails = invalidFieldLabels.length
          ? ` ${t('verification.bankForm.validation.fieldsToCheck')}: ${invalidFieldLabels.join(', ')}.`
          : '';
        toast.error(
          result.error === 'prerequisite'
            ? t('verification.bankForm.toast.prerequisite')
            : result.error === 'invalid'
              ? `${t('verification.bankForm.toast.validation')}${validationDetails}`
              : t('verification.bankForm.toast.failed')
        );
        return;
      }
      setOpen(false);
      onSubmitted?.();
      toast.success(t('verification.bankForm.toast.submitted'));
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
          onClick={openDialog}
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
            <span className='sr-only'>{t('verification.bankForm.actions.back')}</span>
          </DialogClose>
          <div>
            <DialogTitle className='text-base font-semibold'>
              {t('verification.bankForm.title')}
            </DialogTitle>
            <DialogDescription className='sr-only'>
              {t('verification.bankForm.description')}
            </DialogDescription>
          </div>
        </header>
        <form className='flex min-h-0 flex-1 flex-col' onSubmit={handleSubmit} noValidate>
          <div className='min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-8 sm:py-6'>
            <div className='mx-auto max-w-4xl space-y-6'>
              <p className='text-sm text-muted-foreground'>
                {t('verification.bankForm.description')}
              </p>
              <SubmissionStatusCard status={caseStatus} reviewNote={reviewNote} />
              <div className='flex items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'>
                <Icons.lock className='size-3.5' />
                {t('verification.bankForm.securityNotice')}
              </div>
              <fieldset
                disabled={isReviewMode}
                className='space-y-6 disabled:opacity-100 disabled:[&_button]:cursor-not-allowed disabled:[&_input]:cursor-not-allowed disabled:[&_label]:cursor-not-allowed disabled:[&_[role=button]]:cursor-not-allowed disabled:[&_[role=checkbox]]:cursor-not-allowed disabled:[&_[role=radio]]:cursor-not-allowed'
              >
                <FormCard title={t('verification.bankForm.sections.requiredInformation')}>
                  <Field
                    label={t('verification.bankForm.fields.phone')}
                    description={t('verification.bankForm.help.phone')}
                    error={errors.phoneE164}
                  >
                    <div className='flex'>
                      <CountryDialCodePicker
                        value={values.phoneCountryCode}
                        countries={countries}
                        onChange={(code, dialCode) => {
                          setField('phoneCountryCode', code);
                          setField('phoneE164', `+${dialCode}`);
                        }}
                      />
                      <Input
                        value={localPhoneNumber}
                        inputMode='tel'
                        autoComplete='tel-national'
                        className='rounded-l-none focus-visible:ring-0 focus-visible:outline focus-visible:outline-1 focus-visible:outline-foreground focus-visible:outline-offset-[-1px]'
                        aria-invalid={Boolean(errors.phoneE164)}
                        onChange={(event) => {
                          const nationalNumber = event.target.value.replace(/\D/g, '');
                          const formatter = new AsYouType(selectedPhoneCountry.code);
                          formatter.input(nationalNumber);
                          setField(
                            'phoneE164',
                            formatter.getNumberValue() ??
                              `+${selectedPhoneCountry.callingCode}${nationalNumber}`
                          );
                        }}
                      />
                    </div>
                  </Field>
                  <Field
                    className='mt-6'
                    label={t('verification.bankForm.fields.registeredAddress')}
                    description={t('verification.bankForm.help.address')}
                    error={
                      errors.registeredAddressLine1 ||
                      errors.registeredAddressCity ||
                      errors.registeredAddressPostalCode ||
                      errors.registeredAddressState
                    }
                  >
                    <AddressBlock
                      scope='registered'
                      line1={values.registeredAddressLine1}
                      city={values.registeredAddressCity}
                      postalCode={values.registeredAddressPostalCode}
                      state={values.registeredAddressState}
                      statePlaceholder={t('verification.bankForm.placeholders.state')}
                      onChange={(field, value) => setField(field, value)}
                    />
                  </Field>
                  <div className='mt-6 grid gap-6 sm:grid-cols-2'>
                    <Field
                      label={t('verification.bankForm.fields.bankAccountCountry')}
                      description={t('verification.bankForm.help.bankAccountCountry')}
                    >
                      <div className='flex h-8 items-center gap-2 rounded-lg border border-input bg-muted/50 px-2.5 text-sm text-muted-foreground'>
                        <CountryFlag code='TR' />
                        {t('verification.bankForm.countries.turkey')}
                      </div>
                    </Field>
                    <Field
                      label={t('verification.bankForm.fields.currency')}
                      error={errors.payoutCurrency}
                      reserveDescription
                    >
                      <Select
                        value={values.payoutCurrency}
                        onValueChange={(value) => {
                          if (value) setField('payoutCurrency', value);
                        }}
                      >
                        <SelectTrigger
                          className='w-full'
                          aria-invalid={Boolean(errors.payoutCurrency)}
                        >
                          <SelectValue>
                            {(value) =>
                              value ? (
                                <CurrencyLabel currency={value} />
                              ) : (
                                t('verification.bankForm.placeholders.currency')
                              )
                            }
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value='try'>
                            <CurrencyLabel currency='try' />
                          </SelectItem>
                          <SelectItem value='eur'>
                            <CurrencyLabel currency='eur' />
                          </SelectItem>
                          <SelectItem value='usd'>
                            <CurrencyLabel currency='usd' />
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </Field>
                  </div>
                  <Field
                    label={t('verification.bankForm.fields.transferMethod')}
                    description={t('verification.bankForm.help.transferMethod')}
                  >
                    <Select value='local' onValueChange={() => undefined}>
                      <SelectTrigger className='w-full'>
                        <SelectValue>
                          <span>{t('verification.bankForm.transferMethods.local')}</span>
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value='local'>
                          <div>
                            <div>{t('verification.bankForm.transferMethods.local')}</div>
                            <p className='mt-0.5 text-xs text-muted-foreground'>
                              {t('verification.bankForm.transferMethods.localDescription')}
                            </p>
                          </div>
                        </SelectItem>
                        <SelectItem value='swift' disabled>
                          <div>
                            <div>{t('verification.bankForm.transferMethods.swift')}</div>
                            <p className='mt-0.5 text-xs text-muted-foreground'>
                              {t('verification.bankForm.transferMethods.swiftDescription')}
                            </p>
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                </FormCard>
                <FormCard title={t('verification.bankForm.sections.accountDetails')}>
                  <div className='grid gap-5 sm:grid-cols-2'>
                    <Field
                      label={t('verification.bankForm.fields.iban')}
                      description={t('verification.bankForm.help.iban')}
                      error={errors.iban}
                    >
                      <Input
                        value={values.iban}
                        autoComplete='off'
                        spellCheck={false}
                        className='focus-visible:ring-0 focus-visible:outline focus-visible:outline-1 focus-visible:outline-foreground focus-visible:outline-offset-[-1px]'
                        aria-invalid={Boolean(errors.iban)}
                        onChange={(event) => setField('iban', event.target.value.toUpperCase())}
                      />
                    </Field>
                    <Field
                      label={t('verification.bankForm.fields.accountHolderName')}
                      description={t('verification.bankForm.help.accountHolderName')}
                      error={errors.accountHolderName}
                    >
                      <Input
                        value={values.accountHolderName}
                        autoComplete='name'
                        className='focus-visible:ring-0 focus-visible:outline focus-visible:outline-1 focus-visible:outline-foreground focus-visible:outline-offset-[-1px]'
                        aria-invalid={Boolean(errors.accountHolderName)}
                        onChange={(event) => setField('accountHolderName', event.target.value)}
                      />
                    </Field>
                  </div>
                  <div className='mt-5'>
                    <Field
                      label={t('verification.bankForm.fields.bankRegisteredAddress')}
                      description={t('verification.bankForm.help.bankRegisteredAddress')}
                      error={
                        errors.bankAddressLine1 ||
                        errors.bankCity ||
                        errors.bankPostalCode ||
                        errors.bankState
                      }
                    >
                      <AddressBlock
                        scope='bank'
                        line1={values.bankAddressLine1}
                        city={values.bankCity}
                        postalCode={values.bankPostalCode}
                        state={values.bankState}
                        statePlaceholder={t('verification.bankForm.placeholders.state')}
                        onChange={(field, value) => setField(field, value)}
                      />
                    </Field>
                  </div>
                </FormCard>
              </fieldset>
            </div>
          </div>
          {!isReviewMode ? (
            <footer className='flex shrink-0 items-center justify-end gap-3 border-t bg-background px-5 py-4 sm:px-8'>
              {!canSubmitForReview ? (
                <span className='mr-auto text-xs text-muted-foreground'>
                  {locale === 'tr'
                    ? 'Göndermeden önce önceki doğrulama adımlarını tamamlayın.'
                    : 'Complete the previous verification steps before submitting.'}
                </span>
              ) : null}
              <LoadingButton
                type='submit'
                className='h-9 px-4'
                loading={isSubmitting}
                disabled={!canSubmitForReview}
                loadingLabel={t('verification.bankForm.actions.submitting')}
              >
                {locale === 'tr' ? 'İncelemeye gönder' : 'Submit for review'}
              </LoadingButton>
            </footer>
          ) : null}
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CountryDialCodePicker({
  value,
  countries,
  onChange
}: {
  value: string;
  countries: { code: CountryCode; name: string; callingCode: string }[];
  onChange: (code: string, callingCode: string) => void;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const selected =
    countries.find((country) => country.code === value) ??
    countries.find((country) => country.code === 'TR')!;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type='button'
            variant='outline'
            className='h-8 rounded-r-none border-r-0 px-2.5 font-normal'
          />
        }
      >
        <CountryFlag code={selected.code} />
        <span className='sr-only'>{selected.name}</span>
        <span>+{selected.callingCode}</span>
        <Icons.chevronDown className='ml-0.5 size-3.5 text-muted-foreground' />
      </PopoverTrigger>
      <PopoverContent align='start' className='w-80 p-0'>
        <Command>
          <CommandInput placeholder={t('verification.bankForm.countryPicker.search')} />
          <CommandList>
            <CommandEmpty>{t('verification.bankForm.countryPicker.empty')}</CommandEmpty>
            <CommandGroup>
              {countries.map((country) => (
                <CommandItem
                  key={country.code}
                  value={`${country.name} ${country.code} +${country.callingCode}`}
                  onSelect={() => {
                    onChange(country.code, country.callingCode);
                    setOpen(false);
                  }}
                >
                  <CountryFlag code={country.code} />
                  <span className='min-w-0 flex-1 truncate'>{country.name}</span>
                  <span className='text-muted-foreground'>+{country.callingCode}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function formatLocalPhoneNumber(value: string, country: CountryCode, callingCode: string) {
  const internationalPrefix = `+${callingCode}`;
  const nationalNumber = value.startsWith(internationalPrefix)
    ? value.slice(internationalPrefix.length)
    : '';

  return new AsYouType(country).input(nationalNumber.replace(/\D/g, ''));
}

function FormCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className='rounded-xl border bg-card p-5 sm:p-6'>
      <h3 className='text-sm font-semibold'>{title}</h3>
      <div className='mt-5'>{children}</div>
    </section>
  );
}
function AddressBlock({
  scope,
  line1,
  city,
  postalCode,
  state,
  statePlaceholder,
  onChange
}: {
  scope: 'registered' | 'bank';
  line1: string;
  city: string;
  postalCode: string;
  state: string;
  statePlaceholder: string;
  onChange: (field: FieldName, value: string) => void;
}) {
  const { t } = useI18n();
  const fields =
    scope === 'registered'
      ? {
          line1: 'registeredAddressLine1' as const,
          city: 'registeredAddressCity' as const,
          postalCode: 'registeredAddressPostalCode' as const,
          state: 'registeredAddressState' as const
        }
      : {
          line1: 'bankAddressLine1' as const,
          city: 'bankCity' as const,
          postalCode: 'bankPostalCode' as const,
          state: 'bankState' as const
        };

  return (
    <div className='overflow-hidden rounded-lg border border-input'>
      <div className='flex h-8 items-center gap-2 border-b bg-muted/50 px-2.5 text-sm text-muted-foreground'>
        <CountryFlag code='TR' />
        {t('verification.bankForm.countries.turkey')}
      </div>
      <Input
        className='rounded-none border-0 border-b shadow-none focus-visible:ring-0 focus-visible:outline focus-visible:outline-1 focus-visible:outline-foreground focus-visible:outline-offset-[-2px]'
        value={line1}
        placeholder={t('verification.bankForm.placeholders.addressLine')}
        autoComplete='address-line1'
        onChange={(event) => onChange(fields.line1, event.target.value)}
      />
      <div className='relative z-10 grid grid-cols-2 border-b'>
        <Input
          className='rounded-none border-0 shadow-none focus-visible:bg-muted/35 focus-visible:ring-0 focus-visible:outline focus-visible:outline-1 focus-visible:outline-foreground focus-visible:outline-offset-[-2px]'
          value={city}
          placeholder={t('verification.bankForm.placeholders.city')}
          autoComplete='address-level2'
          onChange={(event) => onChange(fields.city, event.target.value)}
        />
        <div className='border-l border-border'>
          <Input
            className='rounded-none border-0 shadow-none focus-visible:bg-muted/35 focus-visible:ring-0 focus-visible:outline focus-visible:outline-1 focus-visible:outline-foreground focus-visible:outline-offset-[-2px]'
            value={postalCode}
            placeholder={t('verification.bankForm.placeholders.postalCode')}
            autoComplete='postal-code'
            inputMode='numeric'
            onChange={(event) => onChange(fields.postalCode, event.target.value)}
          />
        </div>
      </div>
      <Select
        value={state || null}
        onValueChange={(value) => {
          if (value) onChange(fields.state, value);
        }}
      >
        <SelectTrigger className='w-full rounded-none border-0 shadow-none focus-visible:ring-0 focus-visible:outline focus-visible:outline-1 focus-visible:outline-foreground focus-visible:outline-offset-[-2px]'>
          <SelectValue placeholder={statePlaceholder} />
        </SelectTrigger>
        <SelectContent
          side={scope === 'bank' ? 'top' : 'bottom'}
          align='start'
          sideOffset={0}
          alignItemWithTrigger={scope !== 'bank'}
        >
          {turkeyProvinces.map((province) => (
            <SelectItem key={province} value={province}>
              {province}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function Field({
  label,
  description,
  error,
  optional,
  reserveDescription,
  className,
  children
}: {
  label: string;
  description?: string;
  error?: string;
  optional?: boolean;
  reserveDescription?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`space-y-2 ${className ?? ''}`}>
      <div>
        <div className={error ? 'text-sm font-medium text-destructive' : 'text-sm font-medium'}>
          {label}
          {optional ? null : <span className='ml-1 text-destructive'>*</span>}
        </div>
        {description ? <p className='mt-0.5 text-xs text-muted-foreground'>{description}</p> : null}
        {reserveDescription ? (
          <p aria-hidden className='mt-0.5 invisible text-xs'>
            &nbsp;
          </p>
        ) : null}
      </div>
      {children}
      {error ? <p className='text-sm text-destructive'>{error}</p> : null}
    </div>
  );
}
function CurrencyLabel({ currency }: { currency: string }) {
  const metadata =
    currency === 'try'
      ? { flag: 'TR', label: 'TRY' }
      : currency === 'eur'
        ? { flag: 'EU', label: 'EUR' }
        : { flag: 'US', label: 'USD' };
  return (
    <span className='flex items-center gap-2'>
      <CountryFlag code={metadata.flag} />
      {metadata.label}
    </span>
  );
}
