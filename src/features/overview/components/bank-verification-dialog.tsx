'use client';

import { useMemo, useState, useTransition } from 'react';
import {
  AsYouType,
  getCountries,
  getCountryCallingCode,
  type CountryCode
} from 'libphonenumber-js/max';
import { toast } from 'sonner';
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
  onSubmitted
}: {
  caseStatus?: VerificationCaseStatus | null;
  canStartSubmission?: boolean;
  initialDraft?: BankVerificationDraft | null;
  reviewNote?: string | null;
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
        toast.error(
          result.error === 'prerequisite'
            ? t('verification.bankForm.toast.prerequisite')
            : t('verification.bankForm.toast.failed'),
          { position: 'bottom-right' }
        );
        return;
      }
      setOpen(false);
      onSubmitted?.();
      toast.success(t('verification.bankForm.toast.submitted'), { position: 'bottom-right' });
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button
        type='button'
        variant={isReviewMode ? 'outline' : 'default'}
        className='h-8 rounded-lg px-3.5 text-sm'
        disabled={!canStartSubmission || (!isReviewMode && !canSubmitVerification(caseStatus))}
        onClick={openDialog}
      >
        {isReviewMode ? t('verification.actions.review') : t('verification.actions.submit')}
      </Button>
      <DialogContent
        showCloseButton={false}
        className='!inset-0 flex h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-0 p-0 sm:!max-w-none'
      >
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
              <div className='flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800'>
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
                        <Flag code='TR' />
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
              <Button type='submit' disabled={isSubmitting} className='h-9 px-4'>
                {isSubmitting
                  ? t('verification.bankForm.actions.submitting')
                  : t('verification.bankForm.actions.submitAndContinue')}
              </Button>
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
        <Flag code={selected.code} />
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
                  <Flag code={country.code} />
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
        <Flag code='TR' />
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
        <SelectContent>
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
function Flag({ code }: { code: string }) {
  if (code.toUpperCase() === 'US') {
    return (
      <svg
        aria-hidden
        viewBox='0 0 30 20'
        className='h-3.5 w-5 shrink-0 overflow-hidden rounded-[2px] shadow-[0_0_0_1px_rgb(0_0_0_/_12%)]'
      >
        <rect width='30' height='20' fill='#fff' />
        {[0, 3, 6, 9, 12, 15, 18].map((y) => (
          <rect key={y} y={y} width='30' height='1.5' fill='#b22234' />
        ))}
        <rect width='12.5' height='10.5' fill='#3c3b6e' />
        {[1.4, 3.9, 6.4, 8.9].flatMap((y, row) =>
          [1.5, 3.5, 5.5, 7.5, 9.5, 11].map((x) => (
            <circle key={`${row}-${x}`} cx={x} cy={y} r='0.45' fill='#fff' />
          ))
        )}
      </svg>
    );
  }

  return (
    <span aria-hidden className='shrink-0'>
      {String.fromCodePoint(...[...code.toUpperCase()].map((char) => 127397 + char.charCodeAt(0)))}
    </span>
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
      <Flag code={metadata.flag} />
      {metadata.label}
    </span>
  );
}
