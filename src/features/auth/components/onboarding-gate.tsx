'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { useClerk, useOrganizationList } from '@clerk/nextjs';
import { CountryFlag } from '@/components/country-flag';
import { LanguageSwitcher } from '@/components/language-switcher';
import { completeOnboarding } from '@/features/auth/actions/complete-onboarding';
import {
  onboardingCountryOptions,
  onboardingProductCategoryValues,
  onboardingReferralSourceValues
} from '@/features/auth/constants/onboarding-options';
import {
  createOnboardingSchema,
  type OnboardingFormValues,
  type OnboardingSchemaValues
} from '@/features/auth/schemas/onboarding';
import { useI18n } from '@/i18n/provider';
import { cn } from '@/lib/utils';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText
} from '@/components/ui/input-group';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger
} from '@/components/ui/select';

type OnboardingFieldErrors = Partial<Record<keyof OnboardingSchemaValues, string>>;
type OnboardingStep = 'details' | 'legal';

const productCategoryKeys = onboardingProductCategoryValues.map((value) => ({
  value,
  labelKey: `onboarding.productCategories.${value}`
}));

const referralSourceKeys = onboardingReferralSourceValues.map((value) => ({
  value,
  labelKey: `onboarding.referralSources.${value}`
}));

const countryDisplayNames = new Map<string, Intl.DisplayNames>();

function getCountryDisplayName(locale: string, countryCode: string): string {
  const normalizedLocale = locale === 'tr' ? 'tr-TR' : 'en-US';

  if (!countryDisplayNames.has(normalizedLocale)) {
    countryDisplayNames.set(
      normalizedLocale,
      new Intl.DisplayNames([normalizedLocale], { type: 'region' })
    );
  }

  return countryDisplayNames.get(normalizedLocale)?.of(countryCode) ?? countryCode;
}

function createInitialValues(locale: string): OnboardingFormValues {
  return {
    firstName: '',
    lastName: '',
    businessName: '',
    websiteUrl: '',
    productCategory: '',
    countryCode: locale === 'tr' ? 'TR' : '',
    referralSource: '',
    acceptedLegal: false
  };
}

function getWebsiteInputValue(value: string): string {
  return value.replace(/^https?:\/\//i, '');
}

function toWebsiteUrl(value: string): string {
  const normalized = getWebsiteInputValue(value).trim();
  return normalized ? `https://${normalized}` : '';
}

function RequiredLabel({ children }: { children: string }) {
  return (
    <span className='inline-flex items-center gap-1'>
      <span>{children}</span>
      <span className='text-destructive'>*</span>
    </span>
  );
}

export function OnboardingGate({
  forceOpen = false,
  completionRedirectUrl
}: {
  forceOpen?: boolean;
  completionRedirectUrl?: string;
}) {
  if (forceOpen) {
    return <ForcedOnboardingGateContent completionRedirectUrl={completionRedirectUrl} />;
  }

  return <AutoOnboardingGateContent completionRedirectUrl={completionRedirectUrl} />;
}

export function OnboardingGateContent({
  forceOpen,
  completionRedirectUrl
}: {
  forceOpen?: boolean;
  completionRedirectUrl?: string;
}) {
  if (forceOpen) {
    return <ForcedOnboardingGateContent completionRedirectUrl={completionRedirectUrl} />;
  }

  return <AutoOnboardingGateContent completionRedirectUrl={completionRedirectUrl} />;
}

function AutoOnboardingGateContent({ completionRedirectUrl }: { completionRedirectUrl?: string }) {
  const organizationList = useOrganizationList({
    userMemberships: {
      infinite: true,
      keepPreviousData: false
    }
  });

  const hasOrganization = (organizationList.userMemberships.data?.length ?? 0) > 0;
  const isOpen = organizationList.isLoaded && !hasOrganization;

  return (
    <BaseOnboardingGateContent isOpen={isOpen} completionRedirectUrl={completionRedirectUrl} />
  );
}

function ForcedOnboardingGateContent({
  completionRedirectUrl
}: {
  completionRedirectUrl?: string;
}) {
  return <BaseOnboardingGateContent isOpen completionRedirectUrl={completionRedirectUrl} />;
}

function BaseOnboardingGateContent({
  isOpen,
  completionRedirectUrl
}: {
  isOpen: boolean;
  completionRedirectUrl?: string;
}) {
  const clerk = useClerk();
  const { locale, t } = useI18n();
  const submissionRef = useRef(false);
  const createdOrganizationIdRef = useRef<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [step, setStep] = useState<OnboardingStep>('details');
  const [formValues, setFormValues] = useState<OnboardingFormValues>(() =>
    createInitialValues('en')
  );
  const [fieldErrors, setFieldErrors] = useState<OnboardingFieldErrors>({});
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    setFormValues((current) => {
      if (current.countryCode) {
        return current;
      }

      if (locale === 'tr') {
        return {
          ...current,
          countryCode: 'TR'
        };
      }

      return current;
    });
  }, [locale]);

  const validationSchema = useMemo(() => createOnboardingSchema(t), [t]);

  const countryOptions = useMemo(
    () =>
      onboardingCountryOptions.map((option) => ({
        value: option.code,
        label: getCountryDisplayName(locale, option.code)
      })),
    [locale]
  );

  const productCategoryOptions = useMemo(
    () =>
      productCategoryKeys.map((option) => ({
        value: option.value,
        label: t(option.labelKey)
      })),
    [t]
  );

  const referralSourceOptions = useMemo(
    () =>
      referralSourceKeys.map((option) => ({
        value: option.value,
        label: t(option.labelKey)
      })),
    [t]
  );

  useEffect(() => {
    if (!isOpen) {
      setStep('details');
      createdOrganizationIdRef.current = null;
      setServerError('');
      setFieldErrors({});
    }
  }, [isOpen]);

  const updateField = <T extends keyof OnboardingFormValues>(
    key: T,
    value: OnboardingFormValues[T]
  ) => {
    setFormValues((current) => ({
      ...current,
      [key]: value
    }));

    setFieldErrors((current) => ({
      ...current,
      [key]: undefined
    }));
  };

  const validateDetailsStep = () => {
    const result = validationSchema.safeParse({
      ...formValues,
      acceptedLegal: true
    });

    if (result.success) {
      setFieldErrors({});
      return true;
    }

    const flattened = result.error.flatten().fieldErrors;
    setFieldErrors({
      firstName: flattened.firstName?.[0],
      lastName: flattened.lastName?.[0],
      businessName: flattened.businessName?.[0],
      websiteUrl: flattened.websiteUrl?.[0],
      productCategory: flattened.productCategory?.[0],
      countryCode: flattened.countryCode?.[0],
      referralSource: flattened.referralSource?.[0]
    });

    return false;
  };

  const handleContinue = () => {
    setServerError('');

    if (!validateDetailsStep()) {
      return;
    }

    setStep('legal');
  };

  const handleSubmit = async () => {
    if (submissionRef.current) {
      return;
    }

    setServerError('');
    const result = validationSchema.safeParse(formValues);

    if (!result.success) {
      const flattened = result.error.flatten().fieldErrors;
      setFieldErrors({
        firstName: flattened.firstName?.[0],
        lastName: flattened.lastName?.[0],
        businessName: flattened.businessName?.[0],
        websiteUrl: flattened.websiteUrl?.[0],
        productCategory: flattened.productCategory?.[0],
        countryCode: flattened.countryCode?.[0],
        referralSource: flattened.referralSource?.[0],
        acceptedLegal: flattened.acceptedLegal?.[0]
      });

      if (flattened.acceptedLegal?.[0]) {
        setStep('legal');
      }

      return;
    }

    submissionRef.current = true;
    setIsSubmitting(true);
    let isNavigating = false;

    try {
      let organizationId = createdOrganizationIdRef.current;
      if (!organizationId) {
        const response = await completeOnboarding(result.data);

        if (response.error) {
          setServerError(t('onboarding.validation.submitFailed'));
          setFieldErrors(response.fieldErrors ?? {});
          return;
        }

        if (!response.organizationId) {
          setServerError(t('onboarding.validation.submitFailed'));
          return;
        }

        organizationId = response.organizationId;
        createdOrganizationIdRef.current = organizationId;
      }

      try {
        await clerk.setActive({ organization: organizationId });
      } catch {
        setServerError(t('onboarding.validation.submitFailed'));
        return;
      }

      isNavigating = true;
      window.location.replace(completionRedirectUrl ?? '/dashboard/verification');
    } catch {
      setServerError(t('onboarding.validation.submitFailed'));
    } finally {
      if (!isNavigating) {
        submissionRef.current = false;
        setIsSubmitting(false);
      }
    }
  };

  if (!isOpen) {
    return null;
  }

  return (
    <Dialog open={isOpen}>
      <DialogContent
        showCloseButton={false}
        className='max-h-[min(92vh,860px)] gap-0 overflow-hidden rounded-2xl border border-border bg-background p-0 shadow-2xl sm:max-w-4xl lg:max-w-5xl'
      >
        <div className='border-b border-border'>
          <div className='mx-auto flex w-full max-w-4xl items-center justify-between px-6 py-5 sm:px-10 lg:px-0'>
            <Image
              src='/brand/hakede-lockup-navy.svg'
              alt={t('meta.appName')}
              width={151}
              height={30}
              className='h-7 w-auto'
              priority
            />
            <div className='flex items-center gap-4'>
              <LanguageSwitcher className='h-8 min-w-[116px] bg-muted/40 text-xs shadow-none' />
              <div className='bg-muted h-1.5 w-24 overflow-hidden rounded-full'>
                <div
                  className={cn('bg-primary h-full rounded-full transition-all duration-200', {
                    'w-1/2': step === 'details',
                    'w-full': step === 'legal'
                  })}
                />
              </div>
            </div>
          </div>
        </div>

        <div className='max-h-[calc(92vh-148px)] overflow-y-auto px-6 py-7 sm:px-10 sm:py-8 lg:px-14'>
          {step === 'details' ? (
            <div className='mx-auto flex w-full max-w-4xl flex-col gap-6'>
              <DialogHeader className='gap-2'>
                <div className='bg-primary/10 text-primary flex size-12 items-center justify-center rounded-2xl'>
                  <Icons.user className='size-5' />
                </div>
                <DialogTitle className='text-2xl font-semibold'>
                  {t('onboarding.details.title')}
                </DialogTitle>
                <DialogDescription className='max-w-2xl text-sm leading-6'>
                  {t('onboarding.details.description')}
                </DialogDescription>
              </DialogHeader>

              <div className='grid gap-6 lg:grid-cols-2'>
                <Field data-invalid={Boolean(fieldErrors.firstName)}>
                  <FieldLabel htmlFor='onboarding-first-name'>
                    <RequiredLabel>{t('onboarding.fields.firstName')}</RequiredLabel>
                  </FieldLabel>
                  <Input
                    id='onboarding-first-name'
                    value={formValues.firstName}
                    onChange={(event) => updateField('firstName', event.target.value)}
                    placeholder={t('onboarding.placeholders.firstName')}
                    aria-invalid={Boolean(fieldErrors.firstName)}
                  />
                  <FieldError>{fieldErrors.firstName}</FieldError>
                </Field>

                <Field data-invalid={Boolean(fieldErrors.lastName)}>
                  <FieldLabel htmlFor='onboarding-last-name'>
                    <RequiredLabel>{t('onboarding.fields.lastName')}</RequiredLabel>
                  </FieldLabel>
                  <Input
                    id='onboarding-last-name'
                    value={formValues.lastName}
                    onChange={(event) => updateField('lastName', event.target.value)}
                    placeholder={t('onboarding.placeholders.lastName')}
                    aria-invalid={Boolean(fieldErrors.lastName)}
                  />
                  <FieldError>{fieldErrors.lastName}</FieldError>
                </Field>

                <Field className='lg:col-span-2' data-invalid={Boolean(fieldErrors.businessName)}>
                  <FieldLabel htmlFor='onboarding-business-name'>
                    <RequiredLabel>{t('onboarding.fields.businessName')}</RequiredLabel>
                  </FieldLabel>
                  <Input
                    id='onboarding-business-name'
                    value={formValues.businessName}
                    onChange={(event) => updateField('businessName', event.target.value)}
                    placeholder={t('onboarding.placeholders.businessName')}
                    aria-invalid={Boolean(fieldErrors.businessName)}
                  />
                  <FieldError>{fieldErrors.businessName}</FieldError>
                </Field>

                <Field className='lg:col-span-2' data-invalid={Boolean(fieldErrors.websiteUrl)}>
                  <FieldLabel htmlFor='onboarding-website-url'>
                    <RequiredLabel>{t('onboarding.fields.websiteUrl')}</RequiredLabel>
                  </FieldLabel>
                  <InputGroup className='h-10'>
                    <InputGroupAddon className='h-full border-r border-input pr-3'>
                      <InputGroupText>https://</InputGroupText>
                    </InputGroupAddon>
                    <InputGroupInput
                      id='onboarding-website-url'
                      type='text'
                      inputMode='url'
                      autoComplete='url'
                      value={getWebsiteInputValue(formValues.websiteUrl)}
                      onChange={(event) =>
                        updateField('websiteUrl', toWebsiteUrl(event.target.value))
                      }
                      placeholder={t('onboarding.placeholders.websiteUrl')}
                      aria-invalid={Boolean(fieldErrors.websiteUrl)}
                    />
                  </InputGroup>
                  <FieldError>{fieldErrors.websiteUrl}</FieldError>
                </Field>

                <Field
                  className='lg:col-span-2'
                  data-invalid={Boolean(fieldErrors.productCategory)}
                >
                  <FieldLabel htmlFor='onboarding-product-category'>
                    <RequiredLabel>{t('onboarding.fields.productCategory')}</RequiredLabel>
                  </FieldLabel>
                  <Select
                    name='productCategory'
                    value={formValues.productCategory}
                    onValueChange={(value) => updateField('productCategory', value ?? '')}
                  >
                    <SelectTrigger
                      id='onboarding-product-category'
                      className='w-full data-[size=default]:h-10'
                      aria-invalid={Boolean(fieldErrors.productCategory)}
                    >
                      <span
                        className={cn(
                          'flex-1 truncate text-left',
                          !formValues.productCategory && 'text-muted-foreground'
                        )}
                      >
                        {productCategoryOptions.find(
                          (option) => option.value === formValues.productCategory
                        )?.label ?? t('onboarding.placeholders.productCategory')}
                      </span>
                    </SelectTrigger>
                    <SelectContent align='start'>
                      <SelectGroup>
                        {productCategoryOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  <FieldError>{fieldErrors.productCategory}</FieldError>
                </Field>

                <Field data-invalid={Boolean(fieldErrors.countryCode)}>
                  <FieldLabel htmlFor='onboarding-country-code'>
                    <RequiredLabel>{t('onboarding.fields.country')}</RequiredLabel>
                  </FieldLabel>
                  <OnboardingCountryPicker
                    id='onboarding-country-code'
                    value={formValues.countryCode}
                    countries={countryOptions}
                    placeholder={t('onboarding.placeholders.country')}
                    searchPlaceholder={t('verification.bankForm.countryPicker.search')}
                    emptyLabel={t('verification.bankForm.countryPicker.empty')}
                    invalid={Boolean(fieldErrors.countryCode)}
                    onChange={(value) => updateField('countryCode', value)}
                  />
                  <FieldError>{fieldErrors.countryCode}</FieldError>
                </Field>

                <Field data-invalid={Boolean(fieldErrors.referralSource)}>
                  <FieldLabel htmlFor='onboarding-referral-source'>
                    <RequiredLabel>{t('onboarding.fields.referralSource')}</RequiredLabel>
                  </FieldLabel>
                  <Select
                    name='referralSource'
                    value={formValues.referralSource}
                    onValueChange={(value) => updateField('referralSource', value ?? '')}
                  >
                    <SelectTrigger
                      id='onboarding-referral-source'
                      className='w-full data-[size=default]:h-10'
                      aria-invalid={Boolean(fieldErrors.referralSource)}
                    >
                      <span
                        className={cn(
                          'flex-1 truncate text-left',
                          !formValues.referralSource && 'text-muted-foreground'
                        )}
                      >
                        {referralSourceOptions.find(
                          (option) => option.value === formValues.referralSource
                        )?.label ?? t('onboarding.placeholders.referralSource')}
                      </span>
                    </SelectTrigger>
                    <SelectContent align='start'>
                      <SelectGroup>
                        {referralSourceOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  <FieldError>{fieldErrors.referralSource}</FieldError>
                </Field>
              </div>

              {serverError ? <FieldError>{serverError}</FieldError> : null}
            </div>
          ) : (
            <div className='mx-auto flex w-full max-w-4xl flex-col gap-6'>
              <DialogHeader className='gap-3'>
                <div className='bg-amber-500/10 text-amber-600 flex size-12 items-center justify-center rounded-2xl'>
                  <Icons.info className='size-5' />
                </div>
                <DialogTitle className='text-2xl font-semibold'>
                  {t('onboarding.legal.title')}
                </DialogTitle>
              </DialogHeader>

              <div className='space-y-4'>
                <div className='rounded-2xl border border-border bg-muted/30 p-4'>
                  <div className='mb-1 text-sm font-semibold'>
                    {t('onboarding.legal.supportedTitle')}
                  </div>
                  <p className='text-sm leading-6 text-muted-foreground'>
                    {t('onboarding.legal.supportedDescription')}
                  </p>
                </div>
                <div className='rounded-2xl border border-border bg-muted/30 p-4'>
                  <div className='mb-1 text-sm font-semibold'>
                    {t('onboarding.legal.restrictedTitle')}
                  </div>
                  <p className='text-sm leading-6 text-muted-foreground'>
                    {t('onboarding.legal.restrictedDescription')}
                  </p>
                </div>
                <div className='rounded-2xl border border-border bg-muted/30 p-4'>
                  <div className='mb-1 text-sm font-semibold'>
                    {t('onboarding.legal.regionsTitle')}
                  </div>
                  <p className='text-sm leading-6 text-muted-foreground'>
                    {t('onboarding.legal.regionsDescription')}
                  </p>
                </div>
              </div>

              <Field data-invalid={Boolean(fieldErrors.acceptedLegal)}>
                <label className='flex items-start gap-3 rounded-2xl border border-border p-4'>
                  <Checkbox
                    checked={formValues.acceptedLegal}
                    onCheckedChange={(value) => updateField('acceptedLegal', Boolean(value))}
                    aria-invalid={Boolean(fieldErrors.acceptedLegal)}
                  />
                  <span className='text-sm leading-6 text-muted-foreground'>
                    {t('onboarding.legal.acceptance')}
                  </span>
                </label>
                <FieldError>{fieldErrors.acceptedLegal}</FieldError>
              </Field>

              {serverError ? <FieldError>{serverError}</FieldError> : null}
            </div>
          )}
        </div>

        <DialogFooter className='!mx-0 !mb-0 border-t border-border bg-muted/20 !p-0'>
          <div className='mx-auto flex min-h-20 w-full max-w-4xl flex-col-reverse gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-10 lg:px-0'>
            {step === 'legal' ? (
              <Button
                type='button'
                variant='ghost'
                onClick={() => setStep('details')}
                disabled={isSubmitting}
              >
                {t('onboarding.actions.back')}
              </Button>
            ) : (
              <div />
            )}

            <Button
              type='button'
              onClick={step === 'details' ? handleContinue : handleSubmit}
              disabled={isSubmitting || (step === 'legal' && !formValues.acceptedLegal)}
              className='h-10 min-w-40 rounded-lg px-6 shadow-sm'
            >
              {isSubmitting
                ? t('onboarding.actions.creating')
                : step === 'details'
                  ? t('onboarding.actions.continue')
                  : t('onboarding.actions.createAccount')}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function OnboardingCountryPicker({
  id,
  value,
  countries,
  placeholder,
  searchPlaceholder,
  emptyLabel,
  invalid,
  onChange
}: {
  id: string;
  value: string;
  countries: { value: string; label: string }[];
  placeholder: string;
  searchPlaceholder: string;
  emptyLabel: string;
  invalid: boolean;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = countries.find((country) => country.value === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            id={id}
            type='button'
            variant='outline'
            role='combobox'
            aria-expanded={open}
            aria-controls={`${id}-options`}
            aria-invalid={invalid}
            className='h-10 w-full justify-between px-3 font-normal'
          />
        }
      >
        {selected ? (
          <>
            <CountryFlag code={selected.value} />
            <span className='min-w-0 flex-1 truncate text-left'>{selected.label}</span>
          </>
        ) : (
          <span className='text-muted-foreground'>{placeholder}</span>
        )}
        <Icons.chevronDown className='size-4 shrink-0 text-muted-foreground' />
      </PopoverTrigger>
      <PopoverContent
        id={`${id}-options`}
        align='start'
        className='w-[min(32rem,calc(100vw-2rem))] p-0'
      >
        <Command>
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList>
            <CommandEmpty>{emptyLabel}</CommandEmpty>
            <CommandGroup>
              {countries.map((country) => (
                <CommandItem
                  key={country.value}
                  value={`${country.label} ${country.value}`}
                  onSelect={() => {
                    onChange(country.value);
                    setOpen(false);
                  }}
                >
                  <CountryFlag code={country.value} />
                  <span className='min-w-0 flex-1 truncate'>{country.label}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
