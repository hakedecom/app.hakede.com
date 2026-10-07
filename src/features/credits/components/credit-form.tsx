'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList
} from '@/components/ui/command';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { SheetFooter } from '@/components/ui/sheet';
import { Switch } from '@/components/ui/switch';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { CountryFlag } from '@/components/country-flag';
import { useI18n } from '@/i18n/provider';
import { IconChevronDown } from '@tabler/icons-react';
import { toast } from 'sonner';
import { creditCurrencyOptions } from '../currency-options';
import type { CreditRecord } from '../credit-types';

function getCurrencySymbol(code: string): string {
  try {
    return (
      new Intl.NumberFormat('en', {
        style: 'currency',
        currency: code,
        currencyDisplay: 'narrowSymbol'
      })
        .formatToParts(0)
        .find((part) => part.type === 'currency')?.value ?? code
    );
  } catch {
    return code;
  }
}

type CreditFormProps = {
  onCancel: () => void;
  onCreated: (credit: CreditRecord) => void;
  initialCredit?: CreditRecord;
  onSaved?: (credit: CreditRecord) => void;
};

export default function CreditForm({
  onCancel,
  onCreated,
  initialCredit,
  onSaved
}: CreditFormProps) {
  const { t } = useI18n();
  const isEditing = Boolean(initialCredit);
  const [name, setName] = useState(initialCredit?.name ?? '');
  const [type, setType] = useState<'custom' | 'fiat'>(initialCredit?.type ?? 'custom');
  const [unitName, setUnitName] = useState(initialCredit?.unitName ?? '');
  const [currency, setCurrency] = useState(initialCredit?.currency || 'USD');
  const [precision, setPrecision] = useState(String(initialCredit?.precision ?? 2));
  const [expiry, setExpiry] = useState(initialCredit?.expiry ?? '30');
  const [customExpiry, setCustomExpiry] = useState('');
  const [rollover, setRollover] = useState(initialCredit?.rollover ?? false);
  const [rolloverPercentage, setRolloverPercentage] = useState(
    String(initialCredit?.rolloverPercentage ?? 100)
  );
  const [rolloverTimeframe, setRolloverTimeframe] = useState(
    initialCredit?.rolloverTimeframe ?? 'Month'
  );
  const [rolloverIntervalCount, setRolloverIntervalCount] = useState(
    String(initialCredit?.rolloverTimeframeCount ?? '')
  );
  const [rolloverCount, setRolloverCount] = useState(String(initialCredit?.rolloverCount ?? ''));
  const [overage, setOverage] = useState(initialCredit?.overage ?? false);
  const [overageLimit, setOverageLimit] = useState(String(initialCredit?.overageLimit ?? ''));
  const [pricePerUnit, setPricePerUnit] = useState(initialCredit?.pricePerUnit ?? '');
  const [overageBehavior, setOverageBehavior] = useState(initialCredit?.overageBehavior ?? 'carry');
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const [invalidFields, setInvalidFields] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const selectedCurrency =
    creditCurrencyOptions.find(([code]) => code === currency) ?? creditCurrencyOptions[0];
  const currencySymbol = getCurrencySymbol(currency);

  function clearInvalid(field: string) {
    setInvalidFields((current) => current.filter((item) => item !== field));
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const missingFields: string[] = [];
    if (!name.trim()) missingFields.push('name');
    if (type === 'custom' && !unitName.trim()) missingFields.push('unitName');
    if (expiry === 'custom') {
      const customExpiryValue = Number(customExpiry);
      if (
        !customExpiry.trim() ||
        !Number.isInteger(customExpiryValue) ||
        customExpiryValue < 0 ||
        customExpiryValue > 36500
      ) {
        missingFields.push('expiry');
      }
    }
    if (rollover && !rolloverIntervalCount.trim()) missingFields.push('rollover');
    if (overage && !pricePerUnit.trim()) missingFields.push('price');

    setInvalidFields(missingFields);
    if (missingFields.length > 0) {
      const messages: Record<string, string> = {
        name: t('pages.products.creditValidationName'),
        unitName: t('pages.products.creditValidationUnitName'),
        expiry: t('pages.products.creditValidationExpiry'),
        rollover: t('pages.products.creditValidationRollover'),
        price: t('pages.products.creditValidationPrice')
      };
      toast.error(messages[missingFields[0]]);
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(
        isEditing ? `/api/credits/${encodeURIComponent(initialCredit?.id ?? '')}` : '/api/credits',
        {
          method: isEditing ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name.trim(),
            type,
            unitName: type === 'custom' ? unitName.trim() : currency,
            currency,
            precision: Number(precision),
            expiry: expiry === 'custom' ? customExpiry.trim() : expiry,
            rollover,
            rolloverPercentage: rollover ? Number(rolloverPercentage) : null,
            rolloverTimeframeCount: rollover ? Number(rolloverIntervalCount) : null,
            rolloverTimeframe,
            rolloverCount: rollover && rolloverCount ? Number(rolloverCount) : null,
            overage,
            overageLimit: overage && overageLimit ? Number(overageLimit) : null,
            pricePerUnit: overage ? pricePerUnit : '',
            overageBehavior
          })
        }
      );

      if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(`Credit save failed: ${response.status} ${errorBody}`);
      }
      const savedCredit = (await response.json()) as CreditRecord;
      if (isEditing) onSaved?.(savedCredit);
      else onCreated(savedCredit);
    } catch (error) {
      console.error('Failed to create credit', error);
      toast.error(t('pages.products.creditCreateFailed'));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className='flex min-h-0 flex-1 flex-col' noValidate onSubmit={submit}>
      <div className='min-h-0 flex-1 space-y-7 overflow-y-auto px-6 py-6'>
        <section className='space-y-5'>
          <h2 className='text-sm font-medium'>{t('pages.products.creditBasicInformation')}</h2>
          <Field
            label={t('pages.products.creditName')}
            hint={t('pages.products.creditNameHint')}
            required
            invalid={invalidFields.includes('name')}
          >
            <Input
              aria-invalid={invalidFields.includes('name')}
              className={invalidInputClass(invalidFields.includes('name'))}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                clearInvalid('name');
              }}
              placeholder={t('pages.products.creditNamePlaceholder')}
            />
          </Field>
        </section>

        <section className='space-y-5 border-t pt-6'>
          <h2 className='text-sm font-medium'>{t('pages.products.creditGeneralSettings')}</h2>
          <div className='grid gap-3 sm:grid-cols-2'>
            <ChoiceCard
              checked={type === 'custom'}
              onClick={() => setType('custom')}
              title={t('pages.products.customUnit')}
              description={t('pages.products.customUnitHint')}
            />
            <ChoiceCard
              checked={type === 'fiat'}
              onClick={() => setType('fiat')}
              title={t('pages.products.fiatCredits')}
              description={t('pages.products.fiatCreditsHint')}
            />
          </div>

          {type === 'custom' ? (
            <Field
              label={t('pages.products.creditUnitName')}
              hint={t('pages.products.creditUnitNameHint')}
              required
              invalid={invalidFields.includes('unitName')}
            >
              <Input
                aria-invalid={invalidFields.includes('unitName')}
                className={invalidInputClass(invalidFields.includes('unitName'))}
                value={unitName}
                onChange={(event) => {
                  setUnitName(event.target.value);
                  clearInvalid('unitName');
                }}
                placeholder={t('pages.products.creditUnitNamePlaceholder')}
              />
            </Field>
          ) : (
            <Field label={t('pages.products.creditCurrency')} required>
              <CurrencyCombobox
                value={currency}
                open={currencyOpen}
                onOpenChange={setCurrencyOpen}
                invalid={invalidFields.includes('currency')}
                onChange={(value) => {
                  setCurrency(value);
                  clearInvalid('currency');
                }}
              />
            </Field>
          )}

          {type === 'custom' && (
            <Field
              label={t('pages.products.creditPrecision')}
              hint={t('pages.products.creditPrecisionHint')}
              required
            >
              {isEditing ? (
                <TooltipProvider delay={0}>
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <div className='cursor-not-allowed'>
                          <select
                            className={`${inputClass(invalidFields.includes('precision'))} cursor-not-allowed`}
                            value={precision}
                            disabled
                            aria-label={t('pages.products.creditPrecision')}
                          >
                            <option value='0'>{t('pages.products.creditPrecisionWhole')}</option>
                            <option value='1'>{t('pages.products.creditPrecisionOne')}</option>
                            <option value='2'>{t('pages.products.creditPrecisionTwo')}</option>
                            <option value='3'>{t('pages.products.creditPrecisionThree')}</option>
                          </select>
                        </div>
                      }
                    />
                    <TooltipContent side='top'>
                      {t('pages.products.creditPrecisionLocked')}
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              ) : (
                <select
                  className={inputClass(invalidFields.includes('precision'))}
                  value={precision}
                  onChange={(event) => setPrecision(event.target.value)}
                >
                  <option value='0'>{t('pages.products.creditPrecisionWhole')}</option>
                  <option value='1'>{t('pages.products.creditPrecisionOne')}</option>
                  <option value='2'>{t('pages.products.creditPrecisionTwo')}</option>
                  <option value='3'>{t('pages.products.creditPrecisionThree')}</option>
                </select>
              )}
            </Field>
          )}

          <Field
            label={t('pages.products.creditExpiry')}
            hint={t('pages.products.creditExpiryHint')}
            required
            invalid={invalidFields.includes('expiry')}
          >
            <select
              className={inputClass(invalidFields.includes('expiry'))}
              value={expiry}
              onChange={(event) => {
                setExpiry(event.target.value);
                clearInvalid('expiry');
              }}
            >
              <option value='7'>{t('pages.products.creditExpiry7Days')}</option>
              <option value='30'>{t('pages.products.creditExpiry30Days')}</option>
              <option value='60'>{t('pages.products.creditExpiry60Days')}</option>
              <option value='90'>{t('pages.products.creditExpiry90Days')}</option>
              <option value='custom'>{t('pages.products.creditExpiryCustom')}</option>
              <option value='never'>{t('pages.products.creditExpiryNever')}</option>
            </select>
            {expiry === 'custom' && (
              <Input
                type='number'
                min='1'
                max='36500'
                aria-invalid={invalidFields.includes('expiry')}
                className={invalidInputClass(invalidFields.includes('expiry'), 'mt-3')}
                value={customExpiry}
                onChange={(event) => {
                  setCustomExpiry(event.target.value);
                  clearInvalid('expiry');
                }}
                placeholder={t('pages.products.creditExpiryCustomPlaceholder')}
              />
            )}
          </Field>
        </section>

        <section className='space-y-5 border-t pt-6'>
          <SettingToggle
            label={t('pages.products.creditRollover')}
            hint={t('pages.products.creditRolloverHint')}
            checked={rollover}
            onCheckedChange={setRollover}
          />
          {rollover && (
            <div className='space-y-5'>
              <Field
                label={t('pages.products.creditRolloverPercentage')}
                hint={t('pages.products.creditRolloverPercentageHint')}
              >
                <input
                  className='accent-primary w-full'
                  type='range'
                  aria-label={t('pages.products.creditRolloverPercentage')}
                  min='0'
                  max='100'
                  value={rolloverPercentage}
                  onChange={(event) => setRolloverPercentage(event.target.value)}
                />
                <div className='text-muted-foreground flex justify-between text-xs'>
                  <span>0%</span>
                  <span>{rolloverPercentage}%</span>
                  <span>100%</span>
                </div>
              </Field>
              <Field
                label={t('pages.products.creditRolloverTimeframe')}
                hint={t('pages.products.creditRolloverTimeframeHint')}
                required
                invalid={invalidFields.includes('rollover')}
              >
                <div className='flex w-full'>
                  <Input
                    placeholder={t('pages.products.creditEnterCount')}
                    aria-invalid={invalidFields.includes('rollover')}
                    className={invalidInputClass(
                      invalidFields.includes('rollover'),
                      'h-10 flex-1 rounded-r-none'
                    )}
                    value={rolloverIntervalCount}
                    onChange={(event) => {
                      setRolloverIntervalCount(event.target.value);
                      clearInvalid('rollover');
                    }}
                  />
                  <select
                    className='border-input bg-background h-10 w-24 shrink-0 rounded-r-md border border-l-0 px-3 text-sm'
                    value={rolloverTimeframe}
                    onChange={(event) => setRolloverTimeframe(event.target.value)}
                  >
                    <option value='Day'>{t('pages.products.creditDay')}</option>
                    <option value='Week'>{t('pages.products.creditWeek')}</option>
                    <option value='Month'>{t('pages.products.creditMonth')}</option>
                    <option value='Year'>{t('pages.products.creditYear')}</option>
                  </select>
                </div>
              </Field>
              <Field
                label={t('pages.products.creditRolloverCount')}
                hint={t('pages.products.creditRolloverCountHint')}
              >
                <Input
                  value={rolloverCount}
                  onChange={(event) => setRolloverCount(event.target.value)}
                  placeholder={t('pages.products.creditNoLimit')}
                />
              </Field>
            </div>
          )}
        </section>

        <section className='space-y-5 border-t pt-6'>
          <SettingToggle
            label={t('pages.products.creditAllowOverage')}
            hint={t('pages.products.creditAllowOverageHint')}
            checked={overage}
            onCheckedChange={setOverage}
          />
          {overage && (
            <div className='space-y-5'>
              <div className='space-y-5'>
                <Field
                  label={t('pages.products.creditOverageLimit')}
                  hint={t('pages.products.creditOverageLimitHint')}
                >
                  <Input
                    value={overageLimit}
                    onChange={(event) => setOverageLimit(event.target.value)}
                    placeholder={t('pages.products.creditOverageLimitPlaceholder')}
                  />
                </Field>
                <Field
                  label={t('pages.products.creditPricePerUnit')}
                  hint={t('pages.products.creditPricePerUnitHint')}
                  required
                  invalid={invalidFields.includes('price')}
                >
                  <div className='flex w-full'>
                    <div className='relative flex-1'>
                      <span className='text-muted-foreground pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm'>
                        {currencySymbol}
                      </span>
                      <Input
                        type='number'
                        min='0'
                        aria-invalid={invalidFields.includes('price')}
                        className={invalidInputClass(
                          invalidFields.includes('price'),
                          'h-10 appearance-none rounded-r-none pl-7 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none'
                        )}
                        value={pricePerUnit}
                        onChange={(event) => {
                          setPricePerUnit(event.target.value);
                          clearInvalid('price');
                        }}
                        placeholder='0.00'
                      />
                    </div>
                    <div
                      className='border-input bg-muted text-muted-foreground flex h-10 w-28 shrink-0 items-center gap-2 rounded-r-md border border-l-0 px-3 text-sm'
                      aria-label={t('pages.products.creditCurrency')}
                    >
                      <CountryFlag code={selectedCurrency[1]} />
                      <span>{selectedCurrency[0]}</span>
                    </div>
                  </div>
                </Field>
              </div>
              <Field label={t('pages.products.creditOverageBehavior')} required>
                <div className='space-y-4 pt-2 pb-2'>
                  {[
                    ['forgive', 'creditForgiveOverage', 'creditForgiveOverageHint'],
                    ['bill', 'creditBillOverage', 'creditBillOverageHint'],
                    ['carry', 'creditCarryOverage', 'creditCarryOverageHint'],
                    ['auto_repay', 'creditAutoRepayOverage', 'creditAutoRepayOverageHint']
                  ].map(([value, labelKey, hintKey]) => (
                    <ChoiceCard
                      key={value}
                      checked={overageBehavior === value}
                      onClick={() => setOverageBehavior(value)}
                      title={t(`pages.products.${labelKey}`)}
                      description={t(`pages.products.${hintKey}`)}
                    />
                  ))}
                </div>
              </Field>
            </div>
          )}
        </section>
      </div>
      <SheetFooter className='border-t px-6 py-4 sm:flex-row'>
        <Button type='button' variant='secondary' className='flex-1' onClick={onCancel}>
          {t('common.back')}
        </Button>
        <Button type='submit' className='flex-1' disabled={isSubmitting}>
          {t(isEditing ? 'pages.products.saveCreditChanges' : 'pages.products.createCredit')}
        </Button>
      </SheetFooter>
    </form>
  );
}

function Field({
  label,
  hint,
  required,
  invalid,
  children
}: {
  label: string;
  hint?: string;
  required?: boolean;
  invalid?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className='space-y-3'>
      <label className={`text-sm font-medium ${invalid ? 'text-destructive' : ''}`}>
        {label}
        {required && <span className='text-destructive ml-1'>*</span>}
      </label>
      {hint && <p className='text-muted-foreground text-xs'>{hint}</p>}
      {children}
    </div>
  );
}

function inputClass(invalid: boolean) {
  return `border-input bg-background h-10 w-full rounded-md border px-3 text-sm ${invalid ? 'border-destructive ring-2 ring-destructive/20' : ''}`;
}

function invalidInputClass(invalid: boolean, className = '') {
  return `${className} ${invalid ? 'border-destructive ring-2 ring-destructive/20' : ''}`;
}

function SettingToggle({
  label,
  hint,
  checked,
  onCheckedChange
}: {
  label: string;
  hint: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className='flex items-center justify-between gap-4'>
      <div>
        <p className='text-sm font-medium'>{label}</p>
        <p className='text-muted-foreground text-xs'>{hint}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}

function CurrencyCombobox({
  value,
  open,
  onOpenChange,
  onChange,
  invalid = false
}: {
  value: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChange: (value: string) => void;
  invalid?: boolean;
}) {
  const { t, locale } = useI18n();
  const currencyNames = new Intl.DisplayNames([locale === 'tr' ? 'tr' : 'en'], {
    type: 'currency'
  });
  const selected =
    creditCurrencyOptions.find(([code]) => code === value) ?? creditCurrencyOptions[0];
  const selectedName = currencyNames.of(selected[0]) ?? selected[0];

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger
        render={
          <button
            type='button'
            className={`border-input bg-background flex h-10 w-full items-center justify-between rounded-md border px-3 text-left text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 ${invalid ? 'border-destructive ring-2 ring-destructive/20' : ''}`}
            aria-label={t('pages.products.creditCurrency')}
          />
        }
      >
        <span className='flex min-w-0 items-center gap-2'>
          <CountryFlag code={selected[1]} />
          <span className='truncate'>{selected[0]}</span>
          <span className='text-muted-foreground hidden truncate sm:inline'>{selectedName}</span>
        </span>
        <IconChevronDown className='text-muted-foreground size-4 shrink-0' />
      </PopoverTrigger>
      <PopoverContent
        align='start'
        className='w-(--anchor-width) min-w-[240px] overflow-hidden p-0'
      >
        <Command>
          <CommandInput placeholder={t('pages.products.creditSearchCurrency')} />
          <CommandList className='max-h-72'>
            <CommandEmpty>{t('pages.products.creditNoCurrencyResults')}</CommandEmpty>
            {creditCurrencyOptions.map(([code, countryCode]) => {
              const name = currencyNames.of(code) ?? code;
              return (
                <CommandItem
                  key={code}
                  value={`${code} ${name}`}
                  onSelect={() => {
                    onChange(code);
                    onOpenChange(false);
                  }}
                  className='gap-2 px-2.5 py-2'
                >
                  <CountryFlag code={countryCode} />
                  <span className='w-9 shrink-0 font-medium'>{code}</span>
                  <span className='truncate text-muted-foreground'>{name}</span>
                </CommandItem>
              );
            })}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function ChoiceCard({
  checked,
  onClick,
  title,
  description
}: {
  checked: boolean;
  onClick: () => void;
  title: string;
  description: string;
}) {
  return (
    <button
      type='button'
      aria-label={title}
      aria-pressed={checked}
      className={`w-full rounded-lg border p-4 text-left transition-colors ${checked ? 'border-lime-500 ring-1 ring-lime-500' : 'hover:bg-muted/50'}`}
      onClick={onClick}
    >
      <span className='flex items-start gap-3'>
        <span
          className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border ${checked ? 'border-lime-500' : 'border-input'}`}
        >
          {checked && <span className='size-2 rounded-full bg-lime-500' />}
        </span>
        <span>
          <span className='block text-sm font-medium'>{title}</span>
          <span className='text-muted-foreground mt-1 block text-xs leading-4'>{description}</span>
        </span>
      </span>
    </button>
  );
}
