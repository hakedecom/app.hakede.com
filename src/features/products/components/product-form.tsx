'use client';

import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useOrganization } from '@clerk/nextjs';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { useAppForm } from '@/lib/form';
import { createProductMutation, updateProductMutation } from '../api/mutations';
import { productSchema, type MeterConfig, type ProductFormValues } from '../schemas/product';
import type { Product, ProductMutationPayload } from '../api/types';
import ProductCreditsSection, { type ProductCreditDraft } from './product-credits-section';
import { CountryFlag } from '@/components/country-flag';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { useFieldContext, useFieldInvalid } from '@/lib/form-context';
import { useI18n } from '@/i18n/provider';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';
import { PPP_COUNTRY_CODES } from '@/features/settings/ppp-defaults';
import { getMeters } from '@/features/meters/api/service';
import type { Meter } from '@/features/meters/api/types';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';

const taxOptions = [
  { value: 'digital_products', label: 'Digital products' },
  { value: 'saas', label: 'SaaS' },
  { value: 'e_book', label: 'E-Book' },
  { value: 'edtech', label: 'Edtech' }
];
const defaults: ProductFormValues = {
  name: '',
  brandId: '',
  taxCategory: '',
  description: '',
  pricingType: 'one_time',
  priceAmount: undefined,
  currency: 'USD',
  discountPercent: 0,
  taxInclusive: false,
  localizedPricing: false,
  purchasingPowerParity: false,
  cardOptional: false,
  payWhatYouWant: false,
  suggestedAmount: 0,
  repeatCount: 1,
  repeatInterval: 'month',
  trialPeriodDays: 0,
  trialAmount: undefined,
  subscriptionPeriodCount: 1,
  subscriptionPeriodInterval: 'Month',
  associatedAddonIds: [],
  associatedMeterIds: [],
  associatedMeterConfigs: []
};

function getProductFormDefaults(product: Product | null): ProductFormValues {
  if (!product) return defaults;

  return {
    ...defaults,
    name: product.name,
    // Products without an explicit brand use the business primary brand.
    // Keep the synthetic option selected while the brand list is loading.
    brandId: product.brand_id ?? '__primary_business__',
    taxCategory: product.tax_category as ProductFormValues['taxCategory'],
    description: product.description ?? '',
    pricingType:
      product.product_type === 'subscription'
        ? 'recurring'
        : product.product_type === 'usage'
          ? 'usage'
          : 'one_time',
    priceAmount: typeof product.price === 'number' ? product.price : undefined,
    currency: product.currency || defaults.currency,
    discountPercent: product.discount_percent ?? 0,
    taxInclusive: Boolean(product.tax_inclusive),
    purchasingPowerParity: Boolean(product.purchasing_power_parity),
    cardOptional: Boolean(product.card_optional),
    payWhatYouWant: Boolean(product.pay_what_you_want),
    suggestedAmount: (product.suggested_amount ?? 0) / 100,
    repeatCount:
      product.payment_frequency_count && product.payment_frequency_count > 0
        ? product.payment_frequency_count
        : 1,
    repeatInterval: (product.payment_frequency_interval?.toLowerCase() ??
      'month') as ProductFormValues['repeatInterval'],
    trialPeriodDays: product.trial_period_days ?? 0,
    trialAmount: product.trial_amount === undefined ? undefined : product.trial_amount / 100,
    subscriptionPeriodCount:
      product.subscription_period_count && product.subscription_period_count > 0
        ? product.subscription_period_count
        : 1,
    subscriptionPeriodInterval: product.subscription_period_interval ?? 'Month',
    associatedAddonIds: product.addon_ids ?? [],
    associatedMeterIds: product.meter_ids ?? [],
    associatedMeterConfigs:
      product.meter_configs?.map((config) => ({
        meterId: config.meter_id,
        freeThreshold: config.free_threshold,
        billInCredits: config.bill_in_credits,
        creditId: config.credit_id ?? '',
        pricePerUnit: config.price_per_unit,
        unitsPerCredit: config.units_per_credit
      })) ?? [],
    localizedPricing: Boolean(
      product.pricing_mode || product.country_prices?.length || product.currency_prices?.length
    )
  };
}
const paymentFrequencyIntervals = {
  day: 'Day',
  week: 'Week',
  month: 'Month',
  year: 'Year'
} as const;
export const currencyOptions = [
  ['USD', 'US', '$'],
  ['GBP', 'GB', '£'],
  ['EUR', 'EU', '€'],
  ['INR', 'IN', '₹'],
  ['AED', 'AE', 'د.إ'],
  ['ALL', 'AL', 'Lek'],
  ['AMD', 'AM', '֏'],
  ['AUD', 'AU', '$'],
  ['AWG', 'AW', 'ƒ'],
  ['AZN', 'AZ', '₼'],
  ['BAM', 'BA', 'KM'],
  ['BDT', 'BD', '৳'],
  ['BIF', 'BI', 'Fr'],
  ['BMD', 'BM', '$'],
  ['BND', 'BN', '$'],
  ['BOB', 'BO', 'Bs'],
  ['BRL', 'BR', 'R$'],
  ['BSD', 'BS', '$'],
  ['BWP', 'BW', 'P'],
  ['BZD', 'BZ', '$'],
  ['CAD', 'CA', '$'],
  ['CHF', 'CH', 'Fr'],
  ['CLP', 'CL', '$'],
  ['CNY', 'CN', '¥'],
  ['CRC', 'CR', '₡'],
  ['CZK', 'CZ', 'Kč'],
  ['DJF', 'DJ', 'Fr'],
  ['DKK', 'DK', 'kr'],
  ['DOP', 'DO', '$'],
  ['EGP', 'EG', '£'],
  ['ETB', 'ET', 'Br'],
  ['FJD', 'FJ', '$'],
  ['GEL', 'GE', '₾'],
  ['GMD', 'GM', 'D'],
  ['GNF', 'GN', 'Fr'],
  ['GTQ', 'GT', 'Q'],
  ['GYD', 'GY', '$'],
  ['HKD', 'HK', '$'],
  ['HNL', 'HN', 'L'],
  ['HUF', 'HU', 'Ft'],
  ['IDR', 'ID', 'Rp'],
  ['ILS', 'IL', '₪'],
  ['JPY', 'JP', '¥'],
  ['KMF', 'KM', 'Fr'],
  ['KRW', 'KR', '₩'],
  ['KZT', 'KZ', '₸'],
  ['LKR', 'LK', 'Rs'],
  ['LRD', 'LR', '$'],
  ['LSL', 'LS', 'L'],
  ['MAD', 'MA', 'د.م.'],
  ['MGA', 'MG', 'Ar'],
  ['MKD', 'MK', 'ден'],
  ['MOP', 'MO', 'MOP$'],
  ['MUR', 'MU', '₨'],
  ['MVR', 'MV', 'Rf'],
  ['MWK', 'MW', 'MK'],
  ['MXN', 'MX', '$'],
  ['MYR', 'MY', 'RM'],
  ['NGN', 'NG', '₦'],
  ['NOK', 'NO', 'kr'],
  ['NPR', 'NP', '₨'],
  ['NZD', 'NZ', '$'],
  ['PEN', 'PE', 'S/'],
  ['PGK', 'PG', 'K'],
  ['PHP', 'PH', '₱'],
  ['PLN', 'PL', 'zł'],
  ['PYG', 'PY', '₲'],
  ['QAR', 'QA', 'ر.ق'],
  ['RON', 'RO', 'lei'],
  ['RSD', 'RS', 'дин'],
  ['RWF', 'RW', 'Fr'],
  ['SAR', 'SA', '﷼'],
  ['SBD', 'SB', '$'],
  ['SCR', 'SC', '₨'],
  ['SEK', 'SE', 'kr'],
  ['SGD', 'SG', '$'],
  ['SZL', 'SZ', 'L'],
  ['THB', 'TH', '฿'],
  ['TOP', 'TO', 'T$'],
  ['TRY', 'TR', '₺'],
  ['TWD', 'TW', 'NT$'],
  ['TZS', 'TZ', 'Sh'],
  ['UYU', 'UY', '$U'],
  ['VND', 'VN', '₫'],
  ['VUV', 'VU', 'Vt'],
  ['WST', 'WS', 'T'],
  ['XAF', 'CM', 'Fr'],
  ['XOF', 'SN', 'Fr'],
  ['XPF', 'PF', 'Fr'],
  ['ZAR', 'ZA', 'R'],
  ['ZMW', 'ZM', 'ZK']
] as const;

function getCurrencySymbol(code: string): string {
  if (!/^[A-Z]{3}$/.test(code)) return '$';

  const symbolOverrides: Record<string, string> = {
    AED: 'د.إ',
    ALL: 'Lek',
    AMD: '֏',
    AWG: 'ƒ',
    AZN: '₼',
    BAM: 'KM',
    BDT: '৳',
    BOB: 'Bs',
    BRL: 'R$',
    CNY: '¥',
    CZK: 'Kč',
    EGP: '£',
    GEL: '₾',
    HUF: 'Ft',
    IDR: 'Rp',
    ILS: '₪',
    JPY: '¥',
    KRW: '₩',
    KZT: '₸',
    MAD: 'د.م.',
    MOP: 'MOP$',
    MUR: '₨',
    NGN: '₦',
    NPR: '₨',
    PEN: 'S/',
    PHP: '₱',
    PLN: 'zł',
    PYG: '₲',
    QAR: 'ر.ق',
    RON: 'lei',
    RSD: 'дин',
    SAR: '﷼',
    THB: '฿',
    TRY: '₺',
    TWD: 'NT$',
    UYU: '$U',
    VND: '₫',
    ZMW: 'ZK'
  };
  if (symbolOverrides[code]) return symbolOverrides[code];
  const configuredSymbol = currencyOptions.find(([currency]) => currency === code)?.[2];
  if (configuredSymbol && configuredSymbol !== code) return configuredSymbol;
  return (
    new Intl.NumberFormat('en', {
      style: 'currency',
      currency: code,
      currencyDisplay: 'narrowSymbol'
    })
      .formatToParts(0)
      .find((part) => part.type === 'currency')?.value ?? code
  );
}
type Brand = {
  id: string;
  name: string;
  primary?: boolean;
  logoDataUrl?: string | null;
};

export type Addon = {
  id: string;
  name: string;
  description?: string;
  price: number;
  currency: string;
  tax_category?: string;
  created_at?: string;
};

function CurrencySelect({
  onSymbolChange,
  onCurrencyChange,
  disabled = false,
  className
}: {
  onSymbolChange: (symbol: string) => void;
  onCurrencyChange?: (currency: string) => boolean;
  disabled?: boolean;
  className?: string;
}) {
  const field = useFieldContext<string>();
  const selected =
    currencyOptions.find(([code]) => code === field.state.value) ?? currencyOptions[0];
  return (
    <div className={cn('h-10 min-w-[124px]', className)}>
      <Select
        value={field.state.value}
        onValueChange={(value) => {
          const next = currencyOptions.find(([code]) => code === value) ?? currencyOptions[0];
          if (onCurrencyChange && !onCurrencyChange(next[0])) return;
          field.handleChange(next[0]);
          onSymbolChange(next[2]);
        }}
        disabled={disabled}
      >
        <SelectTrigger className='!h-full !min-h-10 w-full rounded-l-none !border-l !border-border-primary'>
          <SelectValue>
            <CountryFlag code={selected[1]} />
            {selected[0]}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {currencyOptions.map(([code, country]) => (
              <SelectItem key={code} value={code}>
                <CountryFlag code={country} />
                {code}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  );
}

function PriceAmountField({
  symbol,
  disabled = false,
  required = false
}: {
  symbol: string;
  disabled?: boolean;
  required?: boolean;
}) {
  const { t } = useI18n();
  const field = useFieldContext<number | undefined>();
  const isInvalid = useFieldInvalid();
  const displayValue =
    field.state.value === 0 && !field.state.meta.isTouched ? '' : (field.state.value ?? '');
  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={field.name}>
        {t('pages.products.priceLabel')}
        {required && ' *'}
      </FieldLabel>
      <p className='text-muted-foreground -mt-1 min-h-10 text-sm'>
        {t('pages.products.priceDescription')}
      </p>
      <div className='relative'>
        <span className='pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 font-light font-display'>
          {symbol}
        </span>
        <Input
          id={field.name}
          name={field.name}
          type='number'
          min={0.01}
          step={0.01}
          inputMode='decimal'
          placeholder={t('pages.products.pricePlaceholder')}
          value={displayValue}
          onBlur={field.handleBlur}
          onChange={(event) =>
            (() => {
              const value = event.target.value === '' ? undefined : Number(event.target.value);
              field.handleChange(value);
              if (value !== undefined && value < 0) field.handleBlur();
            })()
          }
          aria-invalid={isInvalid}
          aria-required={required}
          disabled={disabled}
          className='h-10 w-full rounded-r-none border-r-0 pl-6 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none [appearance:textfield]'
        />
      </div>
      <div className='min-h-5'>{isInvalid && <FieldError errors={field.state.meta.errors} />}</div>
    </Field>
  );
}

function SuggestedPriceField({ symbol }: { symbol: string }) {
  const { t } = useI18n();
  const field = useFieldContext<number>();
  const isInvalid = useFieldInvalid();

  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={field.name}>{t('pages.products.suggestedPrice')}</FieldLabel>
      <p className='text-muted-foreground -mt-1 text-sm'>
        {t('pages.products.suggestedPriceDescription')}
      </p>
      <div className='relative'>
        <span className='pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 font-light font-display'>
          {symbol}
        </span>
        <Input
          id={field.name}
          name={field.name}
          type='number'
          min={0}
          step={0.01}
          inputMode='decimal'
          placeholder='10.99'
          value={field.state.value || ''}
          onBlur={field.handleBlur}
          onChange={(event) =>
            field.handleChange(event.target.value === '' ? 0 : Number(event.target.value))
          }
          aria-invalid={isInvalid}
          className='h-10 pl-6 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none [appearance:textfield]'
        />
      </div>
      <div className='min-h-5'>{isInvalid && <FieldError errors={field.state.meta.errors} />}</div>
    </Field>
  );
}

function DiscountField({ disabled = false }: { disabled?: boolean }) {
  const { t } = useI18n();
  const field = useFieldContext<number | undefined>();
  const isInvalid = useFieldInvalid();
  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={field.name}>{t('pages.products.discountLabel')}</FieldLabel>
      <p className='text-muted-foreground -mt-1 min-h-10 text-sm'>
        {t('pages.products.discountDescription')}
      </p>
      <div className='relative'>
        <Input
          id={field.name}
          name={field.name}
          type='number'
          min={0}
          step={0.01}
          inputMode='decimal'
          placeholder='10%'
          value={field.state.value ?? ''}
          onBlur={() => {
            if (field.state.value === undefined) field.handleChange(0);
            field.handleBlur();
          }}
          onChange={(event) =>
            (() => {
              const value = event.target.value === '' ? undefined : Number(event.target.value);
              field.handleChange(value);
              if (value !== undefined && (value < 0 || value > 100)) field.handleBlur();
            })()
          }
          aria-invalid={isInvalid}
          disabled={disabled}
          className='h-10 pr-9 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none [appearance:textfield]'
        />
        <span className='pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm'>
          %
        </span>
      </div>
      <div className='min-h-5'>{isInvalid && <FieldError errors={field.state.meta.errors} />}</div>
    </Field>
  );
}

function DefaultDiscountField() {
  const field = useFieldContext<number | undefined>();
  const isInvalid = useFieldInvalid();

  return (
    <Field data-invalid={isInvalid}>
      <div className='relative'>
        <Input
          id={field.name}
          name={field.name}
          type='number'
          min={0}
          step={1}
          inputMode='numeric'
          placeholder='10'
          value={field.state.value || ''}
          onBlur={field.handleBlur}
          onChange={(event) =>
            (() => {
              const value = event.target.value === '' ? undefined : Number(event.target.value);
              field.handleChange(value);
              if (value !== undefined && (value < 0 || value > 100)) field.handleBlur();
            })()
          }
          aria-invalid={isInvalid}
          className='h-10 pr-9 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none [appearance:textfield]'
        />
        <span className='text-muted-foreground pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm'>
          %
        </span>
      </div>
      <div className='min-h-5'>{isInvalid && <FieldError errors={field.state.meta.errors} />}</div>
    </Field>
  );
}

function CheckboxField({
  label,
  disabled = false,
  onChange
}: {
  label: string;
  disabled?: boolean;
  onChange?: (checked: boolean) => void;
}) {
  const field = useFieldContext<boolean>();
  return (
    <label className='flex items-center gap-2 text-sm'>
      <Checkbox
        checked={field.state.value}
        disabled={disabled}
        onCheckedChange={(checked) => {
          const next = checked === true;
          field.handleChange(next);
          onChange?.(next);
        }}
      />
      {label}
    </label>
  );
}

type LocalizedOverride = { country?: string; currency: string; amount: number };
interface ProductFormLike {
  state: { values: ProductFormValues };
  Subscribe: (props: {
    selector: (state: { values: ProductFormValues }) => unknown;
    children: (value: ProductFormValues) => ReactNode;
  }) => ReactNode;
  AppField: (props: { name: keyof ProductFormValues; children: () => ReactNode }) => ReactNode;
  setFieldValue: <K extends keyof ProductFormValues>(name: K, value: ProductFormValues[K]) => void;
}

function MeterSelectSheet({
  open,
  onOpenChange,
  selectedMeterIds,
  selectedMeterConfigs,
  currencySymbol,
  onSave
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedMeterIds: string[];
  selectedMeterConfigs: MeterConfig[];
  currencySymbol: string;
  onSave: (meterIds: string[], meterConfigs: MeterConfig[]) => void;
}) {
  const { t } = useI18n();
  const [meters, setMeters] = useState<Meter[]>([]);
  const [meterSearch, setMeterSearch] = useState('');
  const [draftMeterIds, setDraftMeterIds] = useState(selectedMeterIds);
  const [draftMeterConfigs, setDraftMeterConfigs] = useState<MeterConfig[]>(selectedMeterConfigs);
  const [loading, setLoading] = useState(false);
  const [meterPickerOpen, setMeterPickerOpen] = useState(false);
  const [meterConfigError, setMeterConfigError] = useState('');
  const [invalidPriceMeterIds, setInvalidPriceMeterIds] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    setDraftMeterIds(selectedMeterIds);
    setDraftMeterConfigs(selectedMeterConfigs);
    setMeterConfigError('');
    setInvalidPriceMeterIds([]);
    setLoading(true);
    void Promise.all([
      getMeters(),
      selectedMeterIds.length > 0
        ? getMeters('active', { ids: selectedMeterIds })
        : Promise.resolve(null)
    ])
      .then(([page, selected]) => {
        const unique = new Map(
          [...page.items, ...(selected?.items ?? [])].map((meter) => [meter.id, meter])
        );
        setMeters([...unique.values()]);
      })
      .catch(() => setMeters([]))
      .finally(() => setLoading(false));
  }, [open, selectedMeterIds, selectedMeterConfigs]);

  useEffect(() => {
    const search = meterSearch.trim();
    if (!open || search.length < 3) return;
    let cancelled = false;
    const timeout = window.setTimeout(() => {
      void getMeters('active', { search })
        .then((response) => {
          if (cancelled) return;
          setMeters((current) => {
            const unique = new Map(current.map((meter) => [meter.id, meter]));
            for (const meter of response.items) unique.set(meter.id, meter);
            return [...unique.values()];
          });
        })
        .catch(() => {});
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [open, meterSearch]);

  function newMeterConfig(meterId: string): MeterConfig {
    return {
      meterId,
      freeThreshold: 0,
      billInCredits: false,
      creditId: '',
      pricePerUnit: 0,
      unitsPerCredit: 1000
    };
  }

  function updateMeterConfig(meterId: string, update: (config: MeterConfig) => MeterConfig) {
    setDraftMeterConfigs((current) =>
      current.map((config) => (config.meterId === meterId ? update(config) : config))
    );
  }

  useEffect(() => {
    function handleMeterCreated(event: MessageEvent) {
      if (event.origin !== window.location.origin || event.data?.type !== 'meter-created') return;
      const meter = event.data.meter as Meter | undefined;
      if (!meter?.id) return;
      setMeters((current) => [meter, ...current.filter((item) => item.id !== meter.id)]);
      setDraftMeterIds((current) =>
        current.includes(meter.id) || current.length >= 50 ? current : [...current, meter.id]
      );
    }
    window.addEventListener('message', handleMeterCreated);
    return () => window.removeEventListener('message', handleMeterCreated);
  }, []);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side='right' className='w-full overflow-hidden sm:max-w-md'>
        <SheetHeader>
          <SheetTitle>{t('pages.products.selectMeter')}</SheetTitle>
          <SheetDescription>{t('pages.products.meterLimit')}</SheetDescription>
        </SheetHeader>
        <div className='min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5'>
          <Button
            type='button'
            variant='secondary'
            className='w-full'
            onClick={() => window.open('/dashboard/product/create/meters', '_blank')}
          >
            {t('pages.products.createNewMeter')}
          </Button>
          <div className='space-y-2'>
            <p className='text-sm font-medium'>{t('pages.products.addMeters')}</p>
            <DropdownMenu open={meterPickerOpen} onOpenChange={setMeterPickerOpen}>
              <DropdownMenuTrigger
                render={
                  <Button
                    type='button'
                    variant='outline'
                    className='w-full justify-between font-normal'
                  >
                    <span className='truncate'>
                      {draftMeterIds.length === 0
                        ? t('pages.products.addMeters')
                        : meters
                            .filter((meter) => draftMeterIds.includes(meter.id))
                            .map((meter) => meter.name)
                            .join(', ')}
                    </span>
                    <Icons.chevronDown className='text-muted-foreground size-4 shrink-0' />
                  </Button>
                }
              />
              <DropdownMenuContent className='w-(--anchor-width) p-1' align='start'>
                <Input
                  value={meterSearch}
                  onChange={(event) => setMeterSearch(event.target.value)}
                  onKeyDown={(event) => event.stopPropagation()}
                  placeholder={t('common.search')}
                  aria-label={t('common.search')}
                />
                {loading ? (
                  <div className='text-muted-foreground p-3 text-sm'>{t('common.loading')}</div>
                ) : meters.filter(
                    (meter) =>
                      !draftMeterIds.includes(meter.id) &&
                      meter.name.toLocaleLowerCase().includes(meterSearch.toLocaleLowerCase())
                  ).length === 0 ? (
                  <div className='text-muted-foreground p-3 text-center text-sm'>
                    {meters.length === 0
                      ? t('pages.products.noMetersCreated')
                      : t('pages.products.allMetersSelected')}
                  </div>
                ) : (
                  meters
                    .filter(
                      (meter) =>
                        !draftMeterIds.includes(meter.id) &&
                        meter.name.toLocaleLowerCase().includes(meterSearch.toLocaleLowerCase())
                    )
                    .map((meter) => {
                      return (
                        <DropdownMenuCheckboxItem
                          key={meter.id}
                          onCheckedChange={(value) => {
                            if (value) {
                              setDraftMeterIds((current) =>
                                current.length >= 50 ? current : [...current, meter.id]
                              );
                              setDraftMeterConfigs((current) =>
                                current.some((config) => config.meterId === meter.id)
                                  ? current
                                  : [...current, newMeterConfig(meter.id)]
                              );
                            } else {
                              setDraftMeterIds((current) =>
                                current.filter((meterId) => meterId !== meter.id)
                              );
                              setDraftMeterConfigs((current) =>
                                current.filter((config) => config.meterId !== meter.id)
                              );
                            }
                          }}
                          onSelect={(event) => event.preventDefault()}
                        >
                          <span className='min-w-0'>
                            <span className='block truncate text-sm font-medium'>{meter.name}</span>
                            <span className='text-muted-foreground block truncate text-xs'>
                              {meter.event_name} · {meter.aggregation.type}
                            </span>
                          </span>
                        </DropdownMenuCheckboxItem>
                      );
                    })
                )}
              </DropdownMenuContent>
            </DropdownMenu>
            <div className='space-y-3'>
              {draftMeterIds.map((meterId) => {
                const meter = meters.find((item) => item.id === meterId);
                const config =
                  draftMeterConfigs.find((item) => item.meterId === meterId) ??
                  newMeterConfig(meterId);
                return (
                  <div key={meterId} className='space-y-3 rounded-lg border p-3'>
                    <div className='flex items-center justify-between gap-2'>
                      <p className='text-sm font-medium'>{meter?.name ?? meterId}</p>
                      <Button
                        type='button'
                        variant='ghost'
                        size='icon'
                        onClick={() => {
                          setDraftMeterIds((current) => current.filter((id) => id !== meterId));
                          setDraftMeterConfigs((current) =>
                            current.filter((item) => item.meterId !== meterId)
                          );
                        }}
                      >
                        <Icons.trash className='text-muted-foreground size-4' />
                      </Button>
                    </div>
                    <label className='space-y-1.5 text-sm'>
                      <span>
                        {t('pages.products.freeThreshold')}{' '}
                        <span className='text-destructive'>*</span>
                      </span>
                      <Input
                        type='number'
                        min={0}
                        value={config.freeThreshold}
                        onChange={(event) =>
                          updateMeterConfig(meterId, (current) => ({
                            ...current,
                            freeThreshold: Number(event.target.value)
                          }))
                        }
                      />
                      <span className='text-muted-foreground block text-xs'>
                        {t('pages.products.freeThresholdHint')}
                      </span>
                    </label>
                    <div className='flex items-center justify-between rounded-lg border px-3 py-2'>
                      <div>
                        <p className='text-sm'>{t('pages.products.billUsageInCredits')}</p>
                        <p className='text-muted-foreground text-xs'>
                          {t('pages.products.billUsageInCreditsHint')}
                        </p>
                      </div>
                      <Switch
                        checked={config.billInCredits}
                        onCheckedChange={(checked) =>
                          updateMeterConfig(meterId, (current) => ({
                            ...current,
                            billInCredits: checked
                          }))
                        }
                      />
                    </div>
                    {config.billInCredits ? (
                      <label className='space-y-1.5 text-sm'>
                        <span>{t('pages.products.selectCredit')}</span>
                        <select
                          className='border-input bg-background h-10 w-full rounded-md border px-3 text-sm'
                          value={config.creditId}
                          onChange={(event) =>
                            updateMeterConfig(meterId, (current) => ({
                              ...current,
                              creditId: event.target.value
                            }))
                          }
                        >
                          <option value=''>{t('pages.products.selectCredit')}</option>
                          <option value='' disabled>
                            {t('pages.products.noCreditsFound')}
                          </option>
                        </select>
                      </label>
                    ) : (
                      <>
                        <label className='space-y-1.5 text-sm'>
                          <span>
                            {t('pages.products.pricePerUnit')}{' '}
                            <span className='text-destructive'>*</span>
                          </span>
                          <Input
                            type='number'
                            min={0}
                            step='0.000001'
                            aria-invalid={invalidPriceMeterIds.includes(meterId)}
                            className={
                              invalidPriceMeterIds.includes(meterId)
                                ? 'border-destructive'
                                : undefined
                            }
                            value={config.pricePerUnit}
                            onChange={(event) => {
                              setInvalidPriceMeterIds((current) =>
                                current.filter((id) => id !== meterId)
                              );
                              setMeterConfigError('');
                              updateMeterConfig(meterId, (current) => ({
                                ...current,
                                pricePerUnit: Number(event.target.value)
                              }));
                            }}
                          />
                          {invalidPriceMeterIds.includes(meterId) && (
                            <span className='text-destructive block text-xs'>
                              {t('pages.products.pricePerUnitRequired')}
                            </span>
                          )}
                        </label>
                        <p className='text-muted-foreground text-xs'>
                          {t('pages.products.customerCharged')} {currencySymbol}{' '}
                          {Number(config.pricePerUnit * config.unitsPerCredit).toFixed(2)}{' '}
                          {t('pages.products.for')}{' '}
                          <select
                            className='text-foreground h-auto appearance-auto border-0 bg-transparent p-0 text-xs shadow-none outline-none'
                            value={config.unitsPerCredit}
                            onChange={(event) =>
                              updateMeterConfig(meterId, (current) => ({
                                ...current,
                                unitsPerCredit: Number(event.target.value)
                              }))
                            }
                          >
                            {[10, 100, 1000, 10000].map((value) => (
                              <option key={value} value={value}>
                                {value}
                              </option>
                            ))}
                          </select>{' '}
                          {t('pages.products.units')}
                        </p>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
            {meterConfigError && <p className='text-destructive text-sm'>{meterConfigError}</p>}
          </div>
        </div>
        <SheetFooter className='shrink-0 border-t px-6 py-4'>
          <div className='flex w-full gap-2'>
            <Button
              type='button'
              variant='outline'
              className='flex-1'
              onClick={() => onOpenChange(false)}
            >
              {t('common.cancel')}
            </Button>
            <Button
              type='button'
              className='flex-1'
              onClick={() => {
                const invalidPriceIds = draftMeterConfigs
                  .filter((config) => !config.billInCredits && config.pricePerUnit <= 0)
                  .map((config) => config.meterId);
                if (invalidPriceIds.length > 0) {
                  setInvalidPriceMeterIds(invalidPriceIds);
                  setMeterConfigError(t('pages.products.pricePerUnitRequired'));
                  return;
                }
                if (
                  draftMeterConfigs.some(
                    (config) => config.billInCredits && !config.creditId.trim()
                  )
                ) {
                  setMeterConfigError(t('pages.products.creditRequired'));
                  return;
                }
                onSave(draftMeterIds, draftMeterConfigs);
                onOpenChange(false);
              }}
            >
              {t('pages.products.saveMeters')}
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

function PricingFields({
  form,
  currencySymbol,
  setCurrencySymbol,
  invalidFields,
  pppAvailable,
  overrides,
  setOverrides,
  onLocalizedModeChange
}: {
  form: ProductFormLike;
  currencySymbol: string;
  setCurrencySymbol: (value: string) => void;
  invalidFields: string[];
  pppAvailable: boolean;
  overrides: LocalizedOverride[];
  setOverrides: (value: LocalizedOverride[]) => void;
  onLocalizedModeChange: (value: 'by_country' | 'by_currency') => void;
}) {
  const { t } = useI18n();
  const [localizedMode, setLocalizedMode] = useState<'by_country' | 'by_currency'>('by_country');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [deleteIndex, setDeleteIndex] = useState<number | null>(null);
  const [pendingLocalizedMode, setPendingLocalizedMode] = useState<
    'by_country' | 'by_currency' | null
  >(null);
  const [country, setCountry] = useState('');
  const [overrideCurrency, setOverrideCurrency] = useState('USD');
  const [overrideAmount, setOverrideAmount] = useState('');
  const [editOverrideCurrency, setEditOverrideCurrency] = useState('USD');
  const [editOverrideAmount, setEditOverrideAmount] = useState('');
  const countries = PPP_COUNTRY_CODES;
  const isCurrencyMode = localizedMode === 'by_currency';
  const countryNames = new Intl.DisplayNames(['en'], { type: 'region' });
  const selectedCurrency =
    currencyOptions.find(([code]) => code === overrideCurrency) ?? currencyOptions[0];
  const selectedEditCurrency =
    currencyOptions.find(([code]) => code === editOverrideCurrency) ?? currencyOptions[0];
  const editingOverride = editIndex === null ? undefined : overrides[editIndex];
  const [subscriptionOptions, setSubscriptionOptions] = useState({
    trialPeriod: form.state.values.trialPeriodDays > 0,
    // The toggle is not submitted as a separate field. A saved discount is
    // the source of truth for whether this option was enabled.
    defaultDiscount: (form.state.values.discountPercent ?? 0) > 0,
    cardOptional: form.state.values.cardOptional,
    subscriptionPeriod: form.state.values.subscriptionPeriodCount > 0,
    associatedAddOns: form.state.values.associatedAddonIds.length > 0
  });
  const [addons, setAddons] = useState<Addon[]>([]);
  const [addonSearch, setAddonSearch] = useState('');
  const [addonSheetOpen, setAddonSheetOpen] = useState(false);
  const [createAddonSheetOpen, setCreateAddonSheetOpen] = useState(false);
  const [draftAddonIds, setDraftAddonIds] = useState<string[]>([]);
  const [meterSheetOpen, setMeterSheetOpen] = useState(false);
  const [meterCatalog, setMeterCatalog] = useState<Meter[]>([]);

  useEffect(() => {
    if (!subscriptionOptions.associatedAddOns || addons.length > 0) return;
    const selected = form.state.values.associatedAddonIds;
    const requests = ['/api/addons?limit=50'];
    if (selected.length > 0) {
      requests.push(`/api/addons?ids=${encodeURIComponent(selected.slice(0, 10).join(','))}`);
    }
    void Promise.all(
      requests.map(async (url) => {
        const response = await fetch(url);
        return response.ok ? (((await response.json()) as { items?: Addon[] }).items ?? []) : [];
      })
    ).then((pages) => {
      const unique = new Map(pages.flat().map((addon) => [addon.id, addon]));
      setAddons([...unique.values()]);
    });
  }, [addons.length, subscriptionOptions.associatedAddOns]);

  useEffect(() => {
    const search = addonSearch.trim();
    if (!addonSheetOpen || search.length < 3) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => {
      void fetch(`/api/addons?limit=50&search=${encodeURIComponent(search)}`, {
        signal: controller.signal
      })
        .then((response) => (response.ok ? response.json() : null))
        .then((data: { items?: Addon[] } | null) => {
          if (!data?.items) return;
          setAddons((current) => {
            const unique = new Map(current.map((addon) => [addon.id, addon]));
            for (const addon of data.items ?? []) unique.set(addon.id, addon);
            return [...unique.values()];
          });
        })
        .catch((error: unknown) => {
          if (error instanceof Error && error.name === 'AbortError') return;
        });
    }, 300);
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [addonSearch, addonSheetOpen]);

  useEffect(() => {
    if (form.state.values.pricingType !== 'usage' || meterCatalog.length > 0) return;
    void Promise.all([
      getMeters(),
      form.state.values.associatedMeterIds.length > 0
        ? getMeters('active', { ids: form.state.values.associatedMeterIds })
        : Promise.resolve(null)
    ])
      .then(([page, selected]) => {
        const unique = new Map(
          [...page.items, ...(selected?.items ?? [])].map((meter) => [meter.id, meter])
        );
        setMeterCatalog([...unique.values()]);
      })
      .catch(() => setMeterCatalog([]));
  }, [form.state.values.pricingType, meterCatalog.length]);

  return (
    <form.Subscribe selector={(state) => state.values}>
      {(values) => {
        const isOneTime = values.pricingType === 'one_time';
        const payWhatYouWant = isOneTime && values.payWhatYouWant;
        const localized = values.localizedPricing;
        const baseCurrency = values.currency;
        return (
          <>
            <div className='grid gap-5 md:grid-cols-2'>
              <div className='space-y-1'>
                <div className='flex items-start'>
                  <div className='flex-1'>
                    <form.AppField
                      name='priceAmount'
                      children={() => (
                        <PriceAmountField
                          symbol={currencySymbol}
                          disabled={payWhatYouWant}
                          required={!payWhatYouWant}
                        />
                      )}
                    />
                  </div>
                  <form.AppField
                    name='currency'
                    children={() => (
                      <CurrencySelect
                        onSymbolChange={setCurrencySymbol}
                        className='mt-[71px]'
                        onCurrencyChange={(nextCurrency) => {
                          const conflicts =
                            localized &&
                            isCurrencyMode &&
                            overrides.some((item) => item.currency === nextCurrency);
                          if (conflicts) {
                            toast.error(t('pages.products.localizedCurrencyMustDiffer'));
                            return false;
                          }
                          return true;
                        }}
                        disabled={payWhatYouWant}
                      />
                    )}
                  />
                </div>
              </div>
              {values.pricingType !== 'one_time' ? (
                <Field>
                  <FieldLabel>{t('pages.products.repeatPaymentLabel')} *</FieldLabel>
                  <p className='text-muted-foreground -mt-1 min-h-10 text-sm'>
                    {t('pages.products.repeatPaymentDescription', {
                      amount: `${currencySymbol}${Number(values.priceAmount ?? 0)}`,
                      count: values.repeatCount,
                      interval:
                        values.repeatInterval === 'day'
                          ? t('pages.products.day')
                          : values.repeatInterval === 'week'
                            ? t('pages.products.week')
                            : values.repeatInterval === 'year'
                              ? t('pages.products.year')
                              : t('pages.products.month')
                    })}
                    {values.pricingType === 'usage' && (
                      <span> + {t('pages.products.meterCharges')}</span>
                    )}
                  </p>
                  <div className='flex h-10'>
                    <Input
                      type='number'
                      min={1}
                      value={values.repeatCount}
                      onChange={(event) =>
                        form.setFieldValue(
                          'repeatCount',
                          Math.max(1, Number(event.target.value) || 1)
                        )
                      }
                      className='h-full min-w-0 flex-1 rounded-r-none border-r-0 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none [appearance:textfield]'
                    />
                    <Select
                      value={values.repeatInterval}
                      onValueChange={(value) =>
                        form.setFieldValue(
                          'repeatInterval',
                          value as ProductFormValues['repeatInterval']
                        )
                      }
                    >
                      <SelectTrigger className='!h-full !min-h-10 w-36 rounded-l-none'>
                        <SelectValue>
                          {values.repeatInterval === 'day'
                            ? t('pages.products.day')
                            : values.repeatInterval === 'week'
                              ? t('pages.products.week')
                              : values.repeatInterval === 'year'
                                ? t('pages.products.year')
                                : t('pages.products.month')}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value='day'>{t('pages.products.day')}</SelectItem>
                        <SelectItem value='week'>{t('pages.products.week')}</SelectItem>
                        <SelectItem value='month'>{t('pages.products.month')}</SelectItem>
                        <SelectItem value='year'>{t('pages.products.year')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </Field>
              ) : (
                <form.AppField
                  name='discountPercent'
                  children={() => <DiscountField disabled={payWhatYouWant} />}
                />
              )}
            </div>
            <div className='grid gap-3'>
              <form.AppField
                name='taxInclusive'
                children={() => <CheckboxField label={t('pages.products.taxInclusivePricing')} />}
              />
              <form.AppField
                name='localizedPricing'
                children={() => (
                  <CheckboxField
                    label={t('pages.products.localizedPricing')}
                    onChange={(checked) => {
                      if (checked) return;
                      setOverrides([]);
                      setLocalizedMode('by_country');
                      onLocalizedModeChange('by_country');
                      setPendingLocalizedMode(null);
                      setSheetOpen(false);
                      setEditIndex(null);
                      setDeleteIndex(null);
                      setCountry('');
                      setOverrideCurrency('USD');
                      setOverrideAmount('');
                      setEditOverrideCurrency('USD');
                      setEditOverrideAmount('');
                    }}
                  />
                )}
              />
            </div>
            {localized && (
              <div className='space-y-3 pl-1'>
                <div className='grid gap-3 sm:grid-cols-2'>
                  {(['by_country', 'by_currency'] as const).map((mode) => (
                    <button
                      type='button'
                      key={mode}
                      onClick={() => {
                        if (mode !== localizedMode && overrides.length > 0) {
                          setPendingLocalizedMode(mode);
                          return;
                        }
                        setLocalizedMode(mode);
                        onLocalizedModeChange(mode);
                      }}
                      className={cn(
                        'rounded-lg border p-3 text-left text-sm',
                        localizedMode === mode && 'border-primary ring-1 ring-primary'
                      )}
                    >
                      <span className='font-medium'>
                        {mode === 'by_country'
                          ? t('pages.products.byCountry')
                          : t('pages.products.byCurrency')}
                      </span>
                      <span
                        className={cn(
                          'ml-auto float-right mt-0.5 size-4 rounded-full border',
                          localizedMode === mode &&
                            'border-primary bg-primary ring-4 ring-primary/20'
                        )}
                      />
                    </button>
                  ))}
                </div>
                {(localizedMode === 'by_country' || localizedMode === 'by_currency') && (
                  <>
                    <Button
                      type='button'
                      variant='secondary'
                      className='w-full'
                      onClick={() => setSheetOpen(true)}
                    >
                      <Icons.add className='mr-2 h-4 w-4' />
                      {isCurrencyMode
                        ? t('pages.products.addCurrencyOverride')
                        : t('pages.products.addCountryOverride')}
                    </Button>
                    {overrides.length > 0 && (
                      <div className='flex flex-wrap gap-2'>
                        {overrides.map((item) => {
                          const currency = currencyOptions.find(([code]) => code === item.currency);
                          return (
                            <span
                              key={`${item.country}-${item.currency}`}
                              className='flex items-center gap-2 rounded border px-3 py-1.5 text-sm'
                            >
                              {item.country ?? item.currency}
                              <CountryFlag
                                code={item.country ?? currency?.[1] ?? 'US'}
                                className='order-first'
                              />
                            </span>
                          );
                        })}
                        <button
                          type='button'
                          className='px-1.5 text-sm text-primary underline underline-offset-4'
                          onClick={() => setSheetOpen(true)}
                        >
                          + {t('pages.products.addMore')}
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
            <div>
              <form.AppField
                name='purchasingPowerParity'
                children={() => (
                  <CheckboxField
                    label={t('pages.products.purchasingPowerParity')}
                    disabled={!pppAvailable || payWhatYouWant}
                  />
                )}
              />
              {values.purchasingPowerParity && pppAvailable && (
                <div className='mt-3 ml-8'>
                  <div className='flex items-center justify-between rounded-lg border px-4 py-3 text-sm'>
                    <span>
                      {t('pages.products.pppCountries', {
                        count: PPP_COUNTRY_CODES.length
                      })}
                    </span>
                    <a
                      href='/settings?tab=business'
                      target='_blank'
                      rel='noopener noreferrer'
                      className='text-primary inline-flex items-center underline underline-offset-4'
                    >
                      {t('pages.products.pppEdit')}
                      <Icons.chevronRight className='ml-1 size-4' />
                    </a>
                  </div>
                  <p className='text-muted-foreground mt-2 text-sm'>
                    {t('pages.products.pppDescription')}
                  </p>
                </div>
              )}
            </div>
            {values.pricingType !== 'one_time' && (
              <div className='space-y-3'>
                {values.pricingType === 'recurring' && (
                  <SubscriptionOption
                    label={t('pages.products.trialPeriod')}
                    checked={subscriptionOptions.trialPeriod}
                    onCheckedChange={(checked) => {
                      setSubscriptionOptions((current) => ({
                        ...current,
                        trialPeriod: checked
                      }));
                      form.setFieldValue('trialPeriodDays', checked ? 7 : 0);
                    }}
                  />
                )}
                {values.pricingType === 'recurring' && subscriptionOptions.trialPeriod && (
                  <div className='grid min-w-0 gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]'>
                    <Field className='min-w-0'>
                      <FieldLabel>{t('pages.products.trialDuration')}</FieldLabel>
                      <p className='text-muted-foreground -mt-1 min-h-10 text-sm'>
                        {t('pages.products.trialDurationDescription')}
                      </p>
                      <div className='relative w-full'>
                        <Input
                          type='number'
                          min={1}
                          value={values.trialPeriodDays || ''}
                          onChange={(event) =>
                            form.setFieldValue(
                              'trialPeriodDays',
                              Math.max(1, Number(event.target.value) || 1)
                            )
                          }
                          placeholder={t('pages.products.trialPeriodPlaceholder')}
                          className='pr-14 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none [appearance:textfield]'
                        />
                        <span className='text-muted-foreground pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm'>
                          {t('pages.products.days')}
                        </span>
                      </div>
                    </Field>
                    <Field className='min-w-0'>
                      <FieldLabel>{t('pages.products.trialAmount')}</FieldLabel>
                      <p className='text-muted-foreground -mt-1 min-h-10 text-sm'>
                        {t('pages.products.trialAmountDescription')}
                      </p>
                      <div className='relative w-full'>
                        <span className='pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 font-light font-display'>
                          {currencySymbol}
                        </span>
                        <Input
                          type='number'
                          min={0}
                          step={0.01}
                          value={values.trialAmount ?? ''}
                          onChange={(event) =>
                            form.setFieldValue(
                              'trialAmount',
                              event.target.value === '' ? undefined : Number(event.target.value)
                            )
                          }
                          placeholder='0.00'
                          className='pl-6 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none [appearance:textfield]'
                        />
                      </div>
                    </Field>
                  </div>
                )}
                <SubscriptionOption
                  label={t('pages.products.defaultDiscount')}
                  checked={subscriptionOptions.defaultDiscount}
                  onCheckedChange={(checked) => {
                    setSubscriptionOptions((current) => ({
                      ...current,
                      defaultDiscount: checked
                    }));
                    if (checked && values.discountPercent === 0)
                      form.setFieldValue('discountPercent', 10);
                    if (!checked) form.setFieldValue('discountPercent', 0);
                  }}
                />
                {subscriptionOptions.defaultDiscount && (
                  <div className='max-w-sm'>
                    <form.AppField
                      name='discountPercent'
                      children={() => <DefaultDiscountField />}
                    />
                  </div>
                )}
                {values.pricingType === 'recurring' && (
                  <SubscriptionOption
                    label={t('pages.products.cardOptionalAtZeroPrice')}
                    checked={subscriptionOptions.cardOptional}
                    onCheckedChange={(checked) => {
                      setSubscriptionOptions((current) => ({
                        ...current,
                        cardOptional: checked
                      }));
                      form.setFieldValue('cardOptional', checked);
                    }}
                  />
                )}
                <SubscriptionOption
                  label={t('pages.products.subscriptionPeriod')}
                  checked={subscriptionOptions.subscriptionPeriod}
                  onCheckedChange={(checked) => {
                    setSubscriptionOptions((current) => ({
                      ...current,
                      subscriptionPeriod: checked
                    }));
                    if (checked) {
                      form.setFieldValue('subscriptionPeriodCount', 1);
                      form.setFieldValue('subscriptionPeriodInterval', 'Month');
                    }
                  }}
                />
                {subscriptionOptions.subscriptionPeriod && (
                  <div className='flex h-10'>
                    <Input
                      type='number'
                      min={1}
                      value={values.subscriptionPeriodCount}
                      onChange={(event) =>
                        form.setFieldValue(
                          'subscriptionPeriodCount',
                          Math.max(1, Number(event.target.value) || 1)
                        )
                      }
                      className='h-full min-w-0 flex-1 rounded-r-none border-r-0 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none [appearance:textfield]'
                    />
                    <Select
                      value={values.subscriptionPeriodInterval}
                      onValueChange={(value) =>
                        form.setFieldValue(
                          'subscriptionPeriodInterval',
                          value as ProductFormValues['subscriptionPeriodInterval']
                        )
                      }
                    >
                      <SelectTrigger className='!h-full !min-h-10 w-36 rounded-l-none'>
                        <SelectValue>
                          {values.subscriptionPeriodInterval === 'Day'
                            ? t('pages.products.day')
                            : values.subscriptionPeriodInterval === 'Week'
                              ? t('pages.products.week')
                              : values.subscriptionPeriodInterval === 'Year'
                                ? t('pages.products.year')
                                : t('pages.products.month')}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value='Day'>{t('pages.products.day')}</SelectItem>
                        <SelectItem value='Week'>{t('pages.products.week')}</SelectItem>
                        <SelectItem value='Month'>{t('pages.products.month')}</SelectItem>
                        <SelectItem value='Year'>{t('pages.products.year')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
                {values.pricingType === 'recurring' && (
                  <SubscriptionOption
                    label={t('pages.products.associatedAddOns')}
                    checked={subscriptionOptions.associatedAddOns}
                    onCheckedChange={(checked) =>
                      setSubscriptionOptions((current) => ({
                        ...current,
                        associatedAddOns: checked
                      }))
                    }
                    separated
                  />
                )}
                {values.pricingType === 'recurring' && subscriptionOptions.associatedAddOns && (
                  <div className='ml-8 space-y-3'>
                    {values.associatedAddonIds.length === 0 ? (
                      <div className='flex items-center justify-between rounded-lg border px-3 py-3'>
                        <div>
                          <p className='text-sm font-medium'>{t('pages.products.selectAddOns')}</p>
                          <p className='text-muted-foreground mt-1 text-xs'>
                            {t('pages.products.addOnsLimit')}
                          </p>
                        </div>
                        <Button
                          type='button'
                          variant='secondary'
                          size='icon'
                          onClick={() => {
                            setDraftAddonIds(values.associatedAddonIds);
                            setAddonSheetOpen(true);
                          }}
                          aria-label={t('pages.products.selectAddOns')}
                        >
                          <Icons.add />
                        </Button>
                      </div>
                    ) : (
                      <>
                        <div className='grid gap-2 sm:grid-cols-2'>
                          {values.associatedAddonIds.map((addonId) => {
                            const addon = addons.find((item) => item.id === addonId);
                            if (!addon) return null;
                            return (
                              <div
                                key={addon.id}
                                className='flex items-center justify-between rounded-lg border px-3 py-3'
                              >
                                <div className='min-w-0'>
                                  <p className='truncate text-sm font-medium'>{addon.name}</p>
                                  <p className='text-muted-foreground mt-1 text-xs'>
                                    {addon.currency} {(addon.price / 100).toFixed(2)}
                                  </p>
                                </div>
                                <Button
                                  type='button'
                                  variant='secondary'
                                  size='icon'
                                  onClick={() =>
                                    form.setFieldValue(
                                      'associatedAddonIds',
                                      values.associatedAddonIds.filter((id) => id !== addon.id)
                                    )
                                  }
                                  aria-label={t('pages.products.removeAddOn')}
                                >
                                  <Icons.trash className='size-4' />
                                </Button>
                              </div>
                            );
                          })}
                        </div>
                        <Button
                          type='button'
                          variant='secondary'
                          onClick={() => {
                            setDraftAddonIds(values.associatedAddonIds);
                            setAddonSheetOpen(true);
                          }}
                        >
                          <Icons.add className='mr-2 size-4' />
                          {t('pages.products.addMoreAddOns')}
                        </Button>
                      </>
                    )}
                  </div>
                )}
                <Sheet open={addonSheetOpen} onOpenChange={setAddonSheetOpen}>
                  <SheetContent className='w-full gap-0 overflow-y-auto p-0 sm:!max-w-xl'>
                    <SheetHeader className='border-b px-6 py-5'>
                      <SheetTitle>{t('pages.products.selectAddOns')}</SheetTitle>
                      <SheetDescription>{t('pages.products.addOnsLimit')}</SheetDescription>
                    </SheetHeader>
                    <div className='flex-1 space-y-4 px-6 py-6'>
                      <Button
                        type='button'
                        variant='secondary'
                        className='w-full'
                        onClick={() => setCreateAddonSheetOpen(true)}
                      >
                        {t('pages.products.createAddOn')}
                      </Button>
                      <div className='space-y-2'>
                        <p className='text-sm font-medium'>{t('pages.products.addAddOns')}</p>
                        <Input
                          value={addonSearch}
                          onChange={(event) => setAddonSearch(event.target.value)}
                          placeholder={t('common.search')}
                          aria-label={t('common.search')}
                        />
                        <Select
                          onValueChange={(value) => {
                            if (typeof value !== 'string') return;
                            if (draftAddonIds.length < 10 && !draftAddonIds.includes(value)) {
                              setDraftAddonIds((current) => [...current, value]);
                            }
                          }}
                        >
                          <SelectTrigger className='w-full'>
                            <SelectValue placeholder={t('pages.products.addAddOns')} />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              {addons
                                .filter(
                                  (addon) =>
                                    !draftAddonIds.includes(addon.id) &&
                                    addon.name
                                      .toLocaleLowerCase()
                                      .includes(addonSearch.toLocaleLowerCase())
                                )
                                .map((addon) => (
                                  <SelectItem key={addon.id} value={addon.id}>
                                    {addon.name} - {addon.currency} {(addon.price / 100).toFixed(2)}
                                  </SelectItem>
                                ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className='space-y-2'>
                        {draftAddonIds.map((addonId) => {
                          const addon = addons.find((item) => item.id === addonId);
                          if (!addon) return null;
                          return (
                            <div
                              key={addon.id}
                              className='flex items-center justify-between rounded-lg border px-3 py-3'
                            >
                              <div>
                                <p className='text-sm font-medium'>{addon.name}</p>
                                <p className='text-muted-foreground mt-1 text-xs'>
                                  {addon.currency} {(addon.price / 100).toFixed(2)}
                                </p>
                              </div>
                              <Button
                                type='button'
                                variant='secondary'
                                size='icon'
                                onClick={() =>
                                  setDraftAddonIds((current) =>
                                    current.filter((id) => id !== addon.id)
                                  )
                                }
                                aria-label={t('pages.products.removeAddOn')}
                              >
                                <Icons.trash className='size-4' />
                              </Button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    <SheetFooter className='border-t px-6 py-4'>
                      <div className='flex w-full gap-2'>
                        <Button
                          type='button'
                          variant='outline'
                          className='flex-1'
                          onClick={() => setAddonSheetOpen(false)}
                        >
                          {t('common.cancel')}
                        </Button>
                        <Button
                          type='button'
                          className='flex-1'
                          onClick={() => {
                            form.setFieldValue('associatedAddonIds', draftAddonIds);
                            setAddonSheetOpen(false);
                          }}
                        >
                          {t('pages.products.saveAddOns')}
                        </Button>
                      </div>
                    </SheetFooter>
                  </SheetContent>
                </Sheet>
                <CreateAddonSheet
                  open={createAddonSheetOpen}
                  onOpenChange={setCreateAddonSheetOpen}
                  onCreated={(addon) => {
                    setAddons((current) => [...current, addon]);
                    setDraftAddonIds((current) => [...current, addon.id]);
                  }}
                />
              </div>
            )}
            {values.pricingType === 'usage' && (
              <div
                className={cn(
                  'space-y-3 rounded-lg border p-4',
                  invalidFields.some(
                    (field) =>
                      field === 'associatedMeterIds' || field.startsWith('associatedMeterConfigs')
                  ) && 'border-destructive'
                )}
              >
                <p className='text-sm font-medium'>{t('pages.products.associatedMeters')} *</p>
                <div className='grid gap-3 md:grid-cols-2'>
                  {values.associatedMeterIds.map((meterId) => {
                    const config = values.associatedMeterConfigs.find(
                      (item) => item.meterId === meterId
                    );
                    const meter = meterCatalog.find((item) => item.id === meterId);
                    const summary = config?.billInCredits
                      ? t('pages.products.selectCredit')
                      : `${currencySymbol}${config?.pricePerUnit ?? 0} ${t('pages.products.perUnit')}${(config?.freeThreshold ?? 0) > 0 ? ` · ${t('pages.products.freeThreshold')}: ${config?.freeThreshold}` : ''}`;
                    return (
                      <div
                        key={meterId}
                        className='flex items-center justify-between rounded-lg border px-3 py-3'
                      >
                        <div className='min-w-0'>
                          <p className='truncate text-sm font-medium'>{meter?.name ?? meterId}</p>
                          <p className='text-muted-foreground mt-1 text-xs'>{summary}</p>
                        </div>
                        <Button
                          type='button'
                          variant='ghost'
                          size='icon'
                          onClick={() => {
                            form.setFieldValue(
                              'associatedMeterIds',
                              values.associatedMeterIds.filter((id) => id !== meterId)
                            );
                            form.setFieldValue(
                              'associatedMeterConfigs',
                              values.associatedMeterConfigs.filter(
                                (item) => item.meterId !== meterId
                              )
                            );
                          }}
                        >
                          <Icons.trash className='size-4' />
                        </Button>
                      </div>
                    );
                  })}
                </div>
                <Button type='button' variant='secondary' onClick={() => setMeterSheetOpen(true)}>
                  <Icons.add />
                  {t('pages.products.addMoreMeters')}
                </Button>
                {invalidFields.some(
                  (field) =>
                    field === 'associatedMeterIds' || field.startsWith('associatedMeterConfigs')
                ) && (
                  <p className='text-destructive text-xs'>{t('pages.products.metersValidation')}</p>
                )}
                <MeterSelectSheet
                  open={meterSheetOpen}
                  onOpenChange={setMeterSheetOpen}
                  selectedMeterIds={values.associatedMeterIds}
                  selectedMeterConfigs={values.associatedMeterConfigs}
                  currencySymbol={currencySymbol}
                  onSave={(meterIds, meterConfigs) => {
                    form.setFieldValue('associatedMeterIds', meterIds);
                    form.setFieldValue('associatedMeterConfigs', meterConfigs);
                    void getMeters('active', { ids: meterIds }).then((response) =>
                      setMeterCatalog((current) => {
                        const unique = new Map(current.map((meter) => [meter.id, meter]));
                        for (const meter of response.items) unique.set(meter.id, meter);
                        return [...unique.values()];
                      })
                    );
                  }}
                />
              </div>
            )}
            {values.pricingType === 'one_time' && (
              <div className='border-t pt-4'>
                <form.AppField
                  name='payWhatYouWant'
                  children={() => <CheckboxField label={t('pages.products.payWhatYouWant')} />}
                />
              </div>
            )}
            {payWhatYouWant && (
              <div className='grid gap-5 rounded-lg border px-5 py-4 md:grid-cols-2'>
                <Field>
                  <FieldLabel>{t('pages.products.minimumPrice')}</FieldLabel>
                  <p className='text-muted-foreground -mt-1 text-sm'>
                    {t('pages.products.minimumPriceDescription')}
                  </p>
                  <div className='flex h-10'>
                    <div className='relative min-w-0 flex-1'>
                      <span className='pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 font-light font-display'>
                        {currencySymbol}
                      </span>
                      <Input
                        type='number'
                        min={0.01}
                        step={0.01}
                        inputMode='decimal'
                        placeholder='0'
                        value={values.priceAmount ?? ''}
                        onChange={(event) =>
                          form.setFieldValue(
                            'priceAmount',
                            event.target.value === '' ? undefined : Number(event.target.value)
                          )
                        }
                        className='h-full rounded-r-none border-r-0 pl-6 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none [appearance:textfield]'
                      />
                    </div>
                    <form.AppField
                      name='currency'
                      children={() => (
                        <CurrencySelect
                          onSymbolChange={setCurrencySymbol}
                          className='min-w-[124px]'
                        />
                      )}
                    />
                  </div>
                </Field>
                <form.AppField
                  name='suggestedAmount'
                  children={() => <SuggestedPriceField symbol={currencySymbol} />}
                />
              </div>
            )}
            <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
              <SheetContent className='w-full gap-0 overflow-y-auto p-0 sm:!max-w-xl'>
                <SheetHeader className='border-b px-6 py-5'>
                  <SheetTitle>{t('pages.products.localizedPricingTitle')}</SheetTitle>
                  <SheetDescription>
                    {t('pages.products.localizedPricingDescription')}
                  </SheetDescription>
                </SheetHeader>
                <div className='space-y-6 px-6 py-8'>
                  <div className='space-y-3'>
                    <div className='text-sm font-medium'>
                      {isCurrencyMode
                        ? t('pages.products.addCurrencyOverride')
                        : t('pages.products.addCountryOverride')}
                    </div>
                    {!isCurrencyMode && (
                      <Field>
                        <Select
                          value={country}
                          onValueChange={(value) => {
                            const next = value ?? '';
                            setCountry(next);
                            if (isCurrencyMode) setOverrideCurrency(next || 'USD');
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue>
                              {country ? (
                                <>
                                  <CountryFlag
                                    code={isCurrencyMode ? selectedCurrency[1] : country}
                                  />
                                  {isCurrencyMode ? country : countryNames.of(country)}
                                </>
                              ) : (
                                <span className='text-muted-foreground'>
                                  {isCurrencyMode
                                    ? t('pages.products.selectCurrency')
                                    : t('pages.products.selectCountry')}
                                </span>
                              )}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            {isCurrencyMode
                              ? currencyOptions
                                  .filter(
                                    ([code]) => !overrides.some((item) => item.currency === code)
                                  )
                                  .map(([code, flag]) => (
                                    <SelectItem key={code} value={code}>
                                      <CountryFlag code={flag} />
                                      {code}
                                    </SelectItem>
                                  ))
                              : countries
                                  .filter(
                                    (code) => !overrides.some((item) => item.country === code)
                                  )
                                  .map((code) => (
                                    <SelectItem key={code} value={code}>
                                      <CountryFlag code={code} />
                                      {countryNames.of(code)}
                                    </SelectItem>
                                  ))}
                          </SelectContent>
                        </Select>
                      </Field>
                    )}
                    <div className='flex gap-2'>
                      {isCurrencyMode && (
                        <Field className='min-w-0 flex-1'>
                          <Select
                            value={country}
                            onValueChange={(value) => {
                              const next = value ?? '';
                              setCountry(next);
                              setOverrideCurrency(next || 'USD');
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue>
                                {country ? (
                                  <>
                                    <CountryFlag code={selectedCurrency[1]} />
                                    {country}
                                  </>
                                ) : (
                                  <span className='text-muted-foreground'>
                                    {t('pages.products.selectCurrency')}
                                  </span>
                                )}
                              </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                              {currencyOptions
                                .filter(
                                  ([code]) =>
                                    code !== baseCurrency &&
                                    !overrides.some((item) => item.currency === code)
                                )
                                .map(([code, flag]) => (
                                  <SelectItem key={code} value={code}>
                                    <CountryFlag code={flag} />
                                    {code}
                                  </SelectItem>
                                ))}
                            </SelectContent>
                          </Select>
                        </Field>
                      )}
                      {!isCurrencyMode && (
                        <Field className='min-w-0 flex-1'>
                          <Select
                            value={overrideCurrency}
                            onValueChange={(value) => setOverrideCurrency(value ?? 'USD')}
                          >
                            <SelectTrigger>
                              <SelectValue>
                                <CountryFlag code={selectedCurrency[1]} />
                                {selectedCurrency[0]}
                              </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                              {currencyOptions.map(([code, flag]) => (
                                <SelectItem key={code} value={code}>
                                  <CountryFlag code={flag} />
                                  {code}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </Field>
                      )}
                      <Field className='w-32'>
                        <div className='relative'>
                          <span className='pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted-foreground'>
                            {getCurrencySymbol(overrideCurrency)}
                          </span>
                          <Input
                            type='number'
                            min={0}
                            placeholder='0.00'
                            value={overrideAmount}
                            onChange={(event) => setOverrideAmount(event.target.value)}
                            className='pl-8 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none [appearance:textfield]'
                          />
                        </div>
                      </Field>
                      <Button
                        type='button'
                        variant='secondary'
                        onClick={() => {
                          if (
                            !overrideAmount ||
                            !country ||
                            (isCurrencyMode && country === baseCurrency)
                          )
                            return;
                          const exists = isCurrencyMode
                            ? overrides.some((item) => item.currency === country)
                            : overrides.some((item) => item.country === country);
                          if (exists) return;
                          setOverrides([
                            ...overrides,
                            isCurrencyMode
                              ? {
                                  currency: country,
                                  amount: Number(overrideAmount)
                                }
                              : {
                                  country,
                                  currency: overrideCurrency,
                                  amount: Number(overrideAmount)
                                }
                          ]);
                          setCountry('');
                          setOverrideAmount('');
                        }}
                      >
                        {t('pages.products.add')}
                      </Button>
                    </div>
                    <p className='text-muted-foreground text-sm'>
                      {isCurrencyMode
                        ? t('pages.products.currencyPriceDescription')
                        : t('pages.products.countryPriceDescription')}
                    </p>
                  </div>
                  {overrides.length > 0 && (
                    <div className='space-y-3'>
                      <div className='text-sm font-medium'>
                        {isCurrencyMode
                          ? t('pages.products.currencyOverrides')
                          : t('pages.products.countryOverrides')}
                      </div>
                      <div className='overflow-hidden rounded-xl border'>
                        <div className='grid grid-cols-[1fr_1fr_auto] bg-muted px-4 py-3 text-sm text-muted-foreground [&>span:not(:last-child)]:border-r [&>span:not(:last-child)]:border-border [&>span:not(:last-child)]:pr-3'>
                          <span>
                            {isCurrencyMode
                              ? t('pages.products.currency')
                              : t('pages.products.country')}
                          </span>
                          <span>{t('pages.products.amount')}</span>
                          <span>{t('pages.products.actions')}</span>
                        </div>
                        {overrides.map((item, index) => {
                          const currency = currencyOptions.find(([code]) => code === item.currency);
                          return (
                            <div
                              key={`${item.country}-${item.currency}`}
                              className='grid grid-cols-[1fr_1fr_auto] items-center gap-2 border-t px-4 py-3 text-sm'
                            >
                              <span className='flex items-center gap-2 font-medium'>
                                <CountryFlag code={item.country ?? currency?.[1] ?? 'US'} />
                                {item.country ? countryNames.of(item.country) : item.currency}
                              </span>
                              <span>
                                {getCurrencySymbol(item.currency)} {item.amount}
                              </span>
                              <span className='flex gap-2'>
                                <Button
                                  type='button'
                                  variant='secondary'
                                  size='icon'
                                  onClick={() => {
                                    setEditIndex(index);
                                    setCountry(item.country ?? '');
                                    setEditOverrideCurrency(item.currency);
                                    setEditOverrideAmount(String(item.amount));
                                  }}
                                >
                                  <Icons.edit className='h-4 w-4' />
                                </Button>
                                <Button
                                  type='button'
                                  variant='outline'
                                  size='icon'
                                  onClick={() => setDeleteIndex(index)}
                                >
                                  <Icons.trash className='h-4 w-4' />
                                </Button>
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </SheetContent>
            </Sheet>
            <Dialog open={editIndex !== null} onOpenChange={(open) => !open && setEditIndex(null)}>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>
                    {t('pages.products.editCountryPriceTitle', {
                      country: editingOverride
                        ? isCurrencyMode
                          ? editingOverride.currency
                          : (countryNames.of(editingOverride.country ?? '') ??
                            editingOverride.country ??
                            '')
                        : ''
                    })}
                  </DialogTitle>
                  <DialogDescription>
                    {t('pages.products.editCountryPriceDescription')}
                  </DialogDescription>
                </DialogHeader>
                <div className='flex gap-2'>
                  <Field className='min-w-0 flex-1'>
                    <Select
                      value={editOverrideCurrency}
                      onValueChange={(value) => setEditOverrideCurrency(value ?? 'USD')}
                    >
                      <SelectTrigger>
                        <SelectValue>
                          <CountryFlag code={selectedEditCurrency[1]} />
                          {selectedEditCurrency[0]}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {currencyOptions.map(([code, flag]) => (
                          <SelectItem key={code} value={code}>
                            <CountryFlag code={flag} />
                            {code}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field className='w-32'>
                    <div className='relative'>
                      <span className='pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted-foreground'>
                        {getCurrencySymbol(editOverrideCurrency)}
                      </span>
                      <Input
                        className='pl-8 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none [appearance:textfield]'
                        type='number'
                        min={0}
                        value={editOverrideAmount}
                        onChange={(event) => setEditOverrideAmount(event.target.value)}
                      />
                    </div>
                  </Field>
                </div>
                <DialogFooter>
                  <Button type='button' variant='secondary' onClick={() => setEditIndex(null)}>
                    {t('pages.products.cancel')}
                  </Button>
                  <Button
                    type='button'
                    onClick={() => {
                      if (editIndex === null || !editOverrideAmount) return;
                      const duplicate = overrides.some(
                        (item, index) =>
                          index !== editIndex &&
                          (isCurrencyMode
                            ? item.currency === editOverrideCurrency
                            : item.country === country)
                      );
                      if (duplicate) return;
                      setOverrides(
                        overrides.map((item, index) =>
                          index === editIndex
                            ? {
                                ...item,
                                currency: editOverrideCurrency,
                                amount: Number(editOverrideAmount)
                              }
                            : item
                        )
                      );
                      setEditIndex(null);
                      setCountry('');
                      setEditOverrideAmount('');
                    }}
                  >
                    {t('pages.products.update')}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <Dialog
              open={deleteIndex !== null}
              onOpenChange={(open) => !open && setDeleteIndex(null)}
            >
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{t('pages.products.deleteCountryPriceTitle')}</DialogTitle>
                  <DialogDescription>
                    {t('pages.products.deleteCountryPriceDescription')}
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button type='button' variant='secondary' onClick={() => setDeleteIndex(null)}>
                    {t('pages.products.cancel')}
                  </Button>
                  <Button
                    type='button'
                    variant='destructive'
                    onClick={() => {
                      if (deleteIndex !== null)
                        setOverrides(overrides.filter((_, index) => index !== deleteIndex));
                      setDeleteIndex(null);
                    }}
                  >
                    {t('pages.products.delete')}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <Dialog
              open={pendingLocalizedMode !== null}
              onOpenChange={(open) => !open && setPendingLocalizedMode(null)}
            >
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>
                    {t(
                      pendingLocalizedMode === 'by_country'
                        ? 'pages.products.switchToCountryPricingTitle'
                        : 'pages.products.switchPricingModeTitle'
                    )}
                  </DialogTitle>
                  <DialogDescription>
                    {t(
                      pendingLocalizedMode === 'by_country'
                        ? 'pages.products.switchToCountryPricingDescription'
                        : 'pages.products.switchPricingModeDescription'
                    )}
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button
                    type='button'
                    variant='secondary'
                    onClick={() => setPendingLocalizedMode(null)}
                  >
                    {t('pages.products.cancel')}
                  </Button>
                  <Button
                    type='button'
                    onClick={() => {
                      if (pendingLocalizedMode === null) return;
                      setOverrides([]);
                      setLocalizedMode(pendingLocalizedMode);
                      onLocalizedModeChange(pendingLocalizedMode);
                      setPendingLocalizedMode(null);
                      setCountry('');
                      setOverrideAmount('');
                    }}
                  >
                    {t(
                      pendingLocalizedMode === 'by_country'
                        ? 'pages.products.switchToCountryPricingConfirm'
                        : 'pages.products.switchPricingModeConfirm'
                    )}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </>
        );
      }}
    </form.Subscribe>
  );
}

function SubscriptionOption({
  label,
  checked,
  onCheckedChange,
  separated = false
}: {
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  separated?: boolean;
}) {
  return (
    <label className={cn('flex items-center gap-2 text-sm', separated && 'border-t pt-5')}>
      <Checkbox checked={checked} onCheckedChange={(value) => onCheckedChange(value === true)} />
      {label}
      <Icons.info className='text-muted-foreground size-3.5' />
    </label>
  );
}

export function CreateAddonSheet({
  open,
  onOpenChange,
  onCreated,
  onUpdated,
  initialData = null
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (addon: Addon) => void;
  onUpdated?: (addon: Addon) => void;
  initialData?: Addon | null;
}) {
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [taxCategory, setTaxCategory] = useState('digital_products');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(initialData?.name ?? '');
    setDescription(initialData?.description ?? '');
    setPrice(initialData ? (initialData.price / 100).toFixed(2) : '');
    setCurrency(initialData?.currency ?? 'USD');
    setTaxCategory(initialData?.tax_category ?? 'digital_products');
    setImageFile(null);
    setImagePreview('');
    setError('');
  }, [initialData, open]);

  function reset() {
    setName('');
    setDescription('');
    setPrice('');
    setCurrency('USD');
    setTaxCategory('digital_products');
    setImageFile(null);
    setImagePreview('');
    setError('');
  }

  function close() {
    if (!isSaving) {
      onOpenChange(false);
      reset();
    }
  }

  async function toBase64(file: File): Promise<string> {
    const bytes = new Uint8Array(await file.arrayBuffer());
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary);
  }

  async function submit() {
    const trimmedName = name.trim();
    const trimmedDescription = description.trim();
    const numericPrice = Number(price);
    if (trimmedName.length < 1 || trimmedName.length > 15) {
      setError(t('pages.products.addOnNameValidation'));
      return;
    }
    if (trimmedDescription.length < 1 || trimmedDescription.length > 100) {
      setError(t('pages.products.addOnDescriptionValidation'));
      return;
    }
    if (price.trim() === '' || !Number.isFinite(numericPrice) || numericPrice < 0.01) {
      setError(t('pages.products.addOnPriceValidation'));
      return;
    }
    if (imageFile && imageFile.size > 3 * 1024 * 1024) {
      setError(t('pages.products.addOnImageValidation'));
      return;
    }
    setError('');
    setIsSaving(true);
    try {
      const response = await fetch(
        initialData ? `/api/addons/${encodeURIComponent(initialData.id)}` : '/api/addons',
        {
          method: initialData ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: trimmedName,
            description: trimmedDescription,
            price: Math.round(numericPrice * 100),
            currency,
            tax_category: taxCategory,
            image_data: imageFile ? await toBase64(imageFile) : undefined,
            image_content_type: imageFile?.type
          })
        }
      );
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        throw new Error(payload?.error?.message ?? t('pages.products.addOnCreateError'));
      }
      const addon = (await response.json()) as Addon;
      if (initialData) onUpdated?.(addon);
      else onCreated(addon);
      close();
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : t('pages.products.addOnCreateError')
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Sheet open={open} onOpenChange={(nextOpen) => (nextOpen ? onOpenChange(true) : close())}>
      <SheetContent className='w-full gap-0 overflow-y-auto p-0 sm:!max-w-md'>
        <SheetHeader className='border-b px-6 py-5'>
          <SheetTitle>
            {initialData ? t('pages.products.editAddOn') : t('pages.products.newAddOn')}
          </SheetTitle>
          <SheetDescription>{t('pages.products.newAddOnDescription')}</SheetDescription>
        </SheetHeader>
        <div className='flex-1 space-y-5 overflow-y-auto px-6 py-6'>
          <div className='space-y-2'>
            <label className='text-sm font-medium'>
              {t('pages.products.addOnName')} <span className='text-destructive'>*</span>
            </label>
            <p className='text-muted-foreground text-sm'>{t('pages.products.addOnNameHint')}</p>
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={t('pages.products.addOnNamePlaceholder')}
              maxLength={15}
            />
          </div>
          <div className='space-y-2'>
            <label className='text-sm font-medium'>
              {t('pages.products.addOnDescription')} <span className='text-destructive'>*</span>
            </label>
            <p className='text-muted-foreground text-sm'>
              {t('pages.products.addOnDescriptionHint')}
            </p>
            <div className='overflow-hidden rounded-lg border'>
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder={t('pages.products.addOnDescriptionPlaceholder')}
                maxLength={100}
                className='min-h-32 w-full resize-none p-3 text-sm outline-none'
              />
            </div>
          </div>
          <div className='space-y-2'>
            <label className='text-sm font-medium'>
              {t('pages.products.addOnPrice')} <span className='text-destructive'>*</span>
            </label>
            <p className='text-muted-foreground text-sm'>{t('pages.products.addOnPriceHint')}</p>
            <div className='flex h-10 w-full'>
              <div className='relative min-w-0 flex-1'>
                <span className='pointer-events-none absolute left-2 top-1/2 -translate-y-1/2'>
                  {getCurrencySymbol(currency)}
                </span>
                <Input
                  type='number'
                  min={0.01}
                  step={0.01}
                  value={price}
                  onChange={(event) => setPrice(event.target.value)}
                  placeholder={t('pages.products.addOnPricePlaceholder')}
                  className={cn(
                    '!h-10 rounded-r-none border-r-0 pl-8 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none [appearance:textfield]',
                    getCurrencySymbol(currency).length > 2 && 'pl-12'
                  )}
                />
              </div>
              <Select
                value={currency}
                onValueChange={(value) => typeof value === 'string' && setCurrency(value)}
              >
                <SelectTrigger className='!h-10 !min-h-10 w-32 rounded-l-none'>
                  <SelectValue>
                    <span className='flex items-center gap-2'>
                      <CountryFlag
                        code={currencyOptions.find(([code]) => code === currency)?.[1] ?? 'US'}
                      />
                      {currency}
                    </span>
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {currencyOptions.map(([code, flag]) => (
                    <SelectItem key={code} value={code}>
                      <CountryFlag code={flag} />
                      {code}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className='space-y-2'>
            <label className='text-sm font-medium'>
              {t('pages.products.taxCategoryLabel')} <span className='text-destructive'>*</span>
            </label>
            <p className='text-muted-foreground text-sm'>
              {t('pages.products.addOnTaxCategoryHint')}
            </p>
            <Select
              value={taxCategory}
              onValueChange={(value) => typeof value === 'string' && setTaxCategory(value)}
            >
              <SelectTrigger className='w-full'>
                <SelectValue>{t(`pages.products.taxOptions.${taxCategory}`)}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {taxOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {t(`pages.products.taxOptions.${option.value}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className='space-y-2'>
            <label className='text-sm font-medium'>{t('pages.products.addOnImage')}</label>
            <p className='text-muted-foreground text-sm'>{t('pages.products.addOnImageHint')}</p>
            <label className='flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed text-sm text-primary'>
              <input
                type='file'
                accept='image/png,image/jpeg'
                className='hidden'
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  setImageFile(file);
                  setImagePreview(URL.createObjectURL(file));
                }}
              />
              {imagePreview ? (
                <img
                  src={imagePreview}
                  alt={t('pages.products.addOnImage')}
                  className='h-24 rounded object-contain'
                />
              ) : (
                <>
                  <Icons.upload className='mb-2 size-5' />
                  <span>{t('pages.products.addOnUpload')}</span>
                  <span className='text-muted-foreground mt-1 text-xs'>
                    {t('pages.products.addOnUploadHint')}
                  </span>
                </>
              )}
            </label>
          </div>
          {error && <p className='text-destructive text-sm'>{error}</p>}
        </div>
        <SheetFooter className='border-t px-6 py-4'>
          <div className='flex w-full gap-2'>
            <Button
              type='button'
              variant='outline'
              className='flex-1'
              onClick={close}
              disabled={isSaving}
            >
              {t('common.cancel')}
            </Button>
            <Button
              type='button'
              className='flex-1'
              onClick={() => void submit()}
              disabled={isSaving}
            >
              {initialData
                ? t('pages.products.updateAddOnSubmit')
                : t('pages.products.createAddOnSubmit')}
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

function ProductPreview({
  values,
  brands,
  imagePreview,
  t
}: {
  values: ProductFormValues;
  brands: Brand[];
  imagePreview: string;
  t: (key: string) => string;
}) {
  const currency = values.currency || 'USD';
  const symbol = getCurrencySymbol(currency);
  const payWhatYouWant = values.pricingType === 'one_time' && values.payWhatYouWant;
  const isRecurring = values.pricingType === 'recurring';
  const minimumAmount = Number(values.priceAmount ?? 0);
  const amount =
    payWhatYouWant && values.suggestedAmount > 0 ? values.suggestedAmount : minimumAmount;
  const discount = Number(values.discountPercent ?? 0);
  const discountedAmount = amount * (1 - discount / 100);
  const discountAmount = amount - discountedAmount;
  const taxRate = 0.1;
  const taxAmount = values.taxInclusive
    ? discountedAmount - discountedAmount / (1 + taxRate)
    : discountedAmount * taxRate;
  const subtotal = values.taxInclusive ? amount - taxAmount : amount;
  const total = values.taxInclusive ? discountedAmount : discountedAmount + taxAmount;
  const taxInclusiveLabel = values.taxInclusive ? t('pages.products.previewTaxIncluded') : '';
  const selectedBrand =
    brands.find((brand) => brand.id === values.brandId) ?? brands.find((brand) => brand.primary);
  const brandLogoUrl = selectedBrand?.logoDataUrl;
  const formatAmount = (value: number) => symbol + value.toFixed(2);
  const hasDescription = Boolean(values.description.trim());
  const hasTrial = isRecurring && values.trialPeriodDays > 0;
  const trialAmount = Number(values.trialAmount ?? 0);
  const trialTotal = values.taxInclusive ? trialAmount : trialAmount * (1 + taxRate);
  const trialEndDate = new Date();
  trialEndDate.setDate(trialEndDate.getDate() + values.trialPeriodDays);
  const formattedTrialEndDate = new Intl.DateTimeFormat('en-GB').format(trialEndDate);
  const intervalLabel =
    values.repeatInterval === 'day'
      ? t('pages.products.day')
      : values.repeatInterval === 'week'
        ? t('pages.products.week')
        : values.repeatInterval === 'year'
          ? t('pages.products.year')
          : t('pages.products.month');

  return (
    <Card className='h-fit min-h-[478px] lg:sticky lg:top-20'>
      <CardHeader className='gap-2 px-5 py-5'>
        <CardTitle className='text-sm'>{t('pages.products.previewTitle')}</CardTitle>
        <CardDescription className='text-xs leading-4'>
          {t('pages.products.previewDescription')}
        </CardDescription>
      </CardHeader>
      <CardContent className='border-t p-0'>
        <div className='flex items-center justify-between gap-3 px-5 py-4 text-xs'>
          <div className='flex min-w-0 items-center gap-2'>
            {brandLogoUrl ? (
              <Image
                src={brandLogoUrl}
                alt=''
                width={28}
                height={28}
                loading='lazy'
                unoptimized
                className='size-7 rounded object-cover'
              />
            ) : (
              <div className='bg-muted size-7 rounded' />
            )}
            <span className='truncate font-medium'>
              {selectedBrand?.name || t('pages.products.previewBrand')}
            </span>
          </div>
          <Button
            type='button'
            variant='outline'
            size='sm'
            className='h-7 px-2 text-[10px]'
            disabled
          >
            {t('pages.products.payIn')} {currency}
            <Icons.chevronDown data-icon='inline-end' />
          </Button>
        </div>
        <div
          className={cn(
            'border-t px-5 py-5',
            hasDescription ? 'flex items-start gap-4' : 'flex items-center gap-4'
          )}
        >
          {imagePreview && (
            <img
              src={imagePreview}
              alt={t('pages.products.productPreview')}
              className='size-16 rounded-lg object-cover'
            />
          )}
          {payWhatYouWant ? (
            <div className='min-w-0 flex-1'>
              <p className='text-muted-foreground text-xs'>
                {values.name || t('pages.products.previewProductName')}
              </p>
              <p className='mt-1 text-base font-semibold'>{formatAmount(discountedAmount)}</p>
              <p className='text-muted-foreground mt-5 text-[10px]'>
                {t('pages.products.previewSetPrice')} ({formatAmount(minimumAmount)}{' '}
                {t('pages.products.previewMinimum')})
              </p>
              <div className='mt-1 flex h-8 items-center justify-between rounded-md border text-xs'>
                <span className='pl-3'>{symbol} 3</span>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  className='h-full rounded-l-none border-y-0 border-r-0 px-2 text-[10px]'
                  disabled
                >
                  {t('pages.products.previewEdit')}
                </Button>
              </div>
            </div>
          ) : (
            <div className={cn('min-w-0', hasDescription && 'flex-1')}>
              <div className={cn(hasDescription && 'flex items-start justify-between gap-3')}>
                <div className='min-w-0'>
                  <p className='text-muted-foreground text-xs'>
                    {values.name || t('pages.products.previewProductName')}
                  </p>
                  {hasDescription && (
                    <p className='text-muted-foreground mt-1 truncate text-[10px]'>
                      {values.description}
                    </p>
                  )}
                </div>
                {hasDescription && (
                  <div className='shrink-0 text-xs font-medium'>
                    {discount > 0 && (
                      <span className='text-muted-foreground mr-2 line-through'>
                        {formatAmount(amount)}
                      </span>
                    )}
                    <span>
                      {formatAmount(discountedAmount)}
                      {isRecurring && (
                        <span className='text-muted-foreground ml-1 font-normal'>
                          / {intervalLabel}
                        </span>
                      )}
                    </span>
                    {taxInclusiveLabel && (
                      <span className='text-muted-foreground ml-1 font-normal'>
                        {taxInclusiveLabel}
                      </span>
                    )}
                  </div>
                )}
              </div>
              {!hasDescription && (
                <div className='mt-1 text-sm font-semibold'>
                  {discount > 0 && (
                    <span className='text-muted-foreground mr-2 text-xs line-through'>
                      {formatAmount(amount)}
                    </span>
                  )}
                  <span>
                    {formatAmount(discountedAmount)}
                    {isRecurring && (
                      <span className='text-muted-foreground ml-1 text-xs font-normal'>
                        / {intervalLabel}
                      </span>
                    )}
                  </span>
                  {taxInclusiveLabel && (
                    <span className='text-muted-foreground ml-1 text-xs font-normal'>
                      {taxInclusiveLabel}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
        <div className='flex items-center justify-between gap-3 border-t px-5 py-3'>
          <span className='text-muted-foreground text-[10px]'>
            {t('pages.products.previewDiscount')}
          </span>
          <Button
            type='button'
            variant='outline'
            size='sm'
            className='h-7 px-2 text-[10px]'
            disabled
          >
            {t('pages.products.previewDiscountAction')}
          </Button>
        </div>
        <div className='grid gap-3 border-t px-5 py-5 text-xs'>
          <div className='flex justify-between'>
            <span className='text-muted-foreground'>{t('pages.products.previewSubtotal')}</span>
            <span>{formatAmount(subtotal)}</span>
          </div>
          {discount > 0 && (
            <div className='flex justify-between'>
              <span className='text-muted-foreground'>
                {t('pages.products.previewDiscountAmount')}
              </span>
              <span>
                -{formatAmount(discountAmount)} ({discount}%)
              </span>
            </div>
          )}
          <div className='flex justify-between'>
            <span className='text-muted-foreground'>{t('pages.products.previewTax')}</span>
            <span>{formatAmount(taxAmount)}</span>
          </div>
          <div className='flex justify-between font-semibold'>
            <span>
              {hasTrial
                ? t('pages.products.previewTotalAfterTrial')
                : t('pages.products.previewTotal')}
            </span>
            <span>{formatAmount(total)}</span>
          </div>
          {hasTrial && (
            <div className='mt-1 border-t pt-4'>
              <div className='flex justify-between'>
                <div>
                  <p className='font-medium'>
                    {values.trialPeriodDays}{' '}
                    {trialAmount > 0
                      ? t('pages.products.previewDayPaidTrial')
                      : t('pages.products.previewDayFreeTrial')}
                  </p>
                  <p className='text-muted-foreground mt-1 text-[10px]'>
                    {t('pages.products.previewTrialEnds')} {formattedTrialEndDate}
                  </p>
                </div>
                <span>{formatAmount(trialTotal)}</span>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default function ProductForm({
  initialData,
  pageTitle,
  duplicate = false
}: {
  initialData: Product | null;
  pageTitle: string;
  duplicate?: boolean;
}) {
  const router = useRouter();
  const { t } = useI18n();
  const { organization } = useOrganization();
  const [brands, setBrands] = useState<Brand[]>([]);
  const [currencySymbol, setCurrencySymbol] = useState(() =>
    getCurrencySymbol(initialData?.currency ?? 'USD')
  );
  const [imageName, setImageName] = useState(() =>
    initialData?.image_url ? (initialData.image_name ?? 'Mevcut ürün görseli') : ''
  );
  const [imageError, setImageError] = useState('');
  const [imageUploading, setImageUploading] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [imagePreview, setImagePreview] = useState(() =>
    initialData?.image_url ? `/api/products/${encodeURIComponent(initialData.id)}/image` : ''
  );
  const [invalidFields, setInvalidFields] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [countryOverrides, setCountryOverrides] = useState<LocalizedOverride[]>(() =>
    initialData?.pricing_mode === 'by_currency'
      ? (initialData.currency_prices ?? []).map((item) => ({ ...item }))
      : (initialData?.country_prices ?? []).map((item) => ({ ...item }))
  );
  const [pppAvailable, setPppAvailable] = useState(false);
  const [productCredits, setProductCredits] = useState<ProductCreditDraft[]>(
    () => initialData?.credit_entitlements ?? []
  );
  const [localizedPricingMode, setLocalizedPricingMode] = useState<'by_country' | 'by_currency'>(
    initialData?.pricing_mode ?? 'by_country'
  );
  const createMutation = useMutation({
    ...createProductMutation,
    onSuccess: () => {
      toast.success(t('pages.products.productCreated'));
      router.push('/dashboard/product');
    },
    onError: () => toast.error(t('pages.products.createProductError'))
  });
  const updateMutation = useMutation({
    ...updateProductMutation,
    onSuccess: () => {
      toast.success(t('pages.products.productUpdated'));
      router.push('/dashboard/product');
    },
    onError: () => toast.error(t('pages.products.updateProductError'))
  });

  useEffect(() => {
    void fetch('/api/business/brands')
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { items?: Brand[] } | null) => {
        const apiBrands = data?.items ?? [];
        const primaryBrand = apiBrands.find((brand) => brand.primary);
        setBrands([
          {
            id: '__primary_business__',
            name: organization?.name ?? primaryBrand?.name ?? t('pages.products.primaryBusiness'),
            primary: true,
            logoDataUrl: primaryBrand?.logoDataUrl
          },
          ...apiBrands.filter((brand) => !brand.primary)
        ]);
      });
  }, [organization?.name]);

  useEffect(() => {
    void fetch('/api/business/settings')
      .then((response) => (response.ok ? response.json() : null))
      .then(
        (
          settings: {
            adaptiveCurrencyEnabled?: boolean;
            pppPrices?: Record<string, number>;
          } | null
        ) => {
          const count = Object.keys(settings?.pppPrices ?? {}).length;
          setPppAvailable(Boolean(settings?.adaptiveCurrencyEnabled) && count > 0);
        }
      )
      .catch(() => {
        setPppAvailable(false);
      });
  }, []);

  async function uploadImage(file: File): Promise<void> {
    setImageUploading(true);
    setImageError('');
    try {
      if (
        !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
        file.size > 3 * 1024 * 1024
      )
        throw new Error(t('pages.products.imageValidation'));
      setImageFile(file);
      setRemoveImage(false);
      setImageName(file.name);
      setImagePreview(URL.createObjectURL(file));
    } catch (error) {
      setImageError(error instanceof Error ? error.message : t('pages.products.imageUploadError'));
    } finally {
      setImageUploading(false);
    }
  }

  async function fileToBase64(file: File): Promise<string> {
    const buffer = await file.arrayBuffer();
    let binary = '';
    for (const byte of new Uint8Array(buffer)) binary += String.fromCharCode(byte);
    return btoa(binary);
  }

  const form = useAppForm({
    defaultValues: getProductFormDefaults(initialData),
    validators: { onSubmit: productSchema },
    onSubmitInvalid: ({ formApi }) => {
      const invalidFieldNames = Object.entries(formApi.state.fieldMeta)
        .filter(([, meta]) => meta?.errors?.length)
        .map(([fieldName]) => fieldName);
      const pricingType = formApi.state.values.pricingType;
      const activeInvalidFieldNames = invalidFieldNames.filter((fieldName) => {
        const isMeterField =
          fieldName === 'associatedMeterIds' || fieldName.startsWith('associatedMeterConfigs');
        const isRecurringField =
          fieldName.startsWith('repeat') ||
          fieldName.startsWith('trial') ||
          fieldName === 'associatedAddonIds';
        const isOneTimeField = fieldName === 'payWhatYouWant' || fieldName === 'suggestedAmount';
        if (pricingType !== 'usage' && isMeterField) return false;
        if (pricingType !== 'recurring' && isRecurringField) return false;
        if (pricingType !== 'one_time' && isOneTimeField) return false;
        return true;
      });
      setInvalidFields(activeInvalidFieldNames);
      const fieldLabels: Record<string, string> = {
        name: t('pages.products.productName'),
        taxCategory: t('pages.products.taxCategory'),
        description: t('pages.products.productDescriptionLabel'),
        pricingType: t('pages.products.pricingType'),
        priceAmount: t('pages.products.priceLabel'),
        currency: t('pages.products.currency'),
        discountPercent: t('pages.products.defaultDiscount'),
        repeatCount: t('pages.products.repeatPaymentLabel'),
        repeatInterval: t('pages.products.repeatPaymentLabel'),
        trialPeriodDays: t('pages.products.trialPeriod'),
        associatedAddonIds: t('pages.products.associatedAddOns'),
        associatedMeterIds: t('pages.products.associatedMeters'),
        associatedMeterConfigs: t('pages.products.associatedMeters')
      };
      const invalidFields = activeInvalidFieldNames.map((fieldName) => {
        const rootField = fieldName.split(/[.[\]]/)[0];
        return fieldLabels[rootField] ?? rootField;
      });
      toast.error(
        invalidFields.length > 0
          ? `Lütfen geçersiz alanları kontrol edin: ${invalidFields.join(', ')}`
          : 'Lütfen form alanlarını kontrol edin.'
      );
    },
    onSubmit: async ({ value }) => {
      setInvalidFields([]);
      const hasBaseCurrencyConflict =
        value.localizedPricing &&
        localizedPricingMode === 'by_currency' &&
        countryOverrides.some((item) => item.currency === value.currency);

      if (hasBaseCurrencyConflict) {
        toast.error(t('pages.products.localizedCurrencyMustDiffer'));
        return;
      }

      const imageData = imageFile ? await fileToBase64(imageFile) : undefined;
      const payload: ProductMutationPayload = {
        name: value.name,
        brand_id:
          value.brandId && value.brandId !== '__primary_business__' ? value.brandId : undefined,
        tax_category: value.taxCategory,
        description: value.description,
        metadata: initialData?.metadata ?? {},
        addon_ids: value.pricingType === 'recurring' ? value.associatedAddonIds : [],
        meter_ids: value.pricingType === 'usage' ? value.associatedMeterIds : [],
        meter_configs:
          value.pricingType === 'usage'
            ? value.associatedMeterConfigs.map((config) => ({
                meter_id: config.meterId,
                free_threshold: config.freeThreshold,
                bill_in_credits: config.billInCredits,
                credit_id: config.creditId || undefined,
                price_per_unit: config.pricePerUnit,
                units_per_credit: config.unitsPerCredit
              }))
            : [],
        credit_entitlements: productCredits,
        country_prices:
          localizedPricingMode === 'by_country'
            ? countryOverrides.filter(
                (
                  item
                ): item is {
                  country: string;
                  currency: string;
                  amount: number;
                } => Boolean(item.country)
              )
            : undefined,
        currency_prices:
          localizedPricingMode === 'by_currency'
            ? countryOverrides.map(({ currency, amount }) => ({
                currency,
                amount
              }))
            : undefined,
        image_data: imageData ?? (duplicate ? initialData?.image_data : undefined),
        image_content_type:
          imageFile?.type ?? (duplicate ? initialData?.image_content_type : undefined),
        remove_image: removeImage && !imageFile,
        price: {
          type: value.pricingType,
          currency: value.currency,
          amount: Math.round((value.priceAmount ?? 0) * 100),
          discount_percent: value.discountPercent ?? 0,
          tax_inclusive: Boolean(value.taxInclusive),
          purchasing_power_parity: Boolean(value.purchasingPowerParity),
          card_optional: value.pricingType === 'recurring' && Boolean(value.cardOptional),
          pay_what_you_want: value.pricingType === 'one_time' && value.payWhatYouWant,
          suggested_amount:
            value.pricingType === 'one_time' && value.payWhatYouWant && value.suggestedAmount > 0
              ? Math.round(value.suggestedAmount * 100)
              : undefined,
          payment_frequency_count:
            value.pricingType === 'recurring' ? value.repeatCount : undefined,
          payment_frequency_interval:
            value.pricingType === 'recurring'
              ? paymentFrequencyIntervals[value.repeatInterval]
              : undefined,
          subscription_period_count:
            value.pricingType === 'recurring' ? value.subscriptionPeriodCount : undefined,
          subscription_period_interval:
            value.pricingType === 'recurring' ? value.subscriptionPeriodInterval : undefined,
          trial_period_days:
            value.pricingType === 'recurring' && value.trialPeriodDays > 0
              ? value.trialPeriodDays
              : undefined,
          trial_amount:
            value.pricingType === 'recurring' && value.trialPeriodDays > 0 && value.trialAmount
              ? Math.round(value.trialAmount * 100)
              : undefined,
          pricing_mode: value.localizedPricing ? localizedPricingMode : undefined
        }
      };
      if (initialData && !duplicate) {
        updateMutation.mutate({ id: initialData.id, values: payload });
      } else {
        createMutation.mutate(payload);
      }
    }
  });

  useEffect(() => {
    if (initialData || brands.length === 0 || form.state.values.brandId) return;
    form.setFieldValue('brandId', brands[0].id);
  }, [brands, form, initialData]);

  function selectPricingType(value: ProductFormValues['pricingType']) {
    form.setFieldValue('pricingType', value);
    setInvalidFields([]);
    for (const fieldName of [
      'associatedMeterIds',
      'associatedMeterConfigs',
      'associatedAddonIds',
      'repeatCount',
      'repeatInterval',
      'trialPeriodDays',
      'payWhatYouWant',
      'suggestedAmount'
    ]) {
      form.setFieldMeta(fieldName as never, (meta) => ({
        ...meta,
        errorMap: { ...meta?.errorMap, onSubmit: undefined }
      }));
    }
  }

  const select = (
    name: 'brandId' | 'taxCategory',
    label: string,
    options: { value: string; label: string }[],
    required = false
  ) => (
    <form.AppField
      name={name}
      children={(field) => (
        <field.SelectField
          label={label}
          required={required}
          options={options}
          placeholder={t('pages.products.selectField', { label })}
        />
      )}
    />
  );
  return (
    <div className='mx-auto grid w-full max-w-6xl gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]'>
      <div className='min-w-0 space-y-5'>
        <Card>
          <CardHeader>
            <CardTitle>{pageTitle}</CardTitle>
            <CardDescription>
              {initialData && !duplicate
                ? t('pages.products.editDescription')
                : t('pages.products.createDescription')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup className='gap-5'>
              <form.AppField
                name='name'
                children={(field) => (
                  <field.TextField
                    label={t('pages.products.productNameLabel')}
                    required
                    placeholder={t('pages.products.productNamePlaceholder')}
                  />
                )}
              />
              {select(
                'brandId',
                t('pages.products.brandLabel'),
                brands.map((b) => ({
                  value: b.id,
                  label: b.name
                }))
              )}
              {select(
                'taxCategory',
                t('pages.products.taxCategoryLabel'),
                taxOptions.map((option) => ({
                  ...option,
                  label: t(`pages.products.taxOptions.${option.value}`)
                })),
                true
              )}
            </FieldGroup>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t('pages.products.mediaDescriptionTitle')}</CardTitle>
            <CardDescription>{t('pages.products.mediaDescriptionDescription')}</CardDescription>
          </CardHeader>
          <CardContent className='space-y-5'>
            <form.AppField
              name='description'
              children={(field) => (
                <field.TextareaField
                  label={t('pages.products.productDescriptionLabel')}
                  placeholder={t('pages.products.productDescriptionPlaceholder')}
                  rows={5}
                  maxLength={1000}
                />
              )}
            />
            <div className='space-y-2'>
              <label className='text-sm font-medium'>{t('pages.products.productImage')}</label>
              <p className='text-muted-foreground text-xs'>
                {t('pages.products.productImageDescription')}
              </p>
              <Input
                ref={fileInputRef}
                type='file'
                accept='image/png,image/jpeg,image/webp'
                disabled={imageUploading}
                className='hidden'
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void uploadImage(file);
                }}
              />
              {imageName ? (
                <div className='flex items-center gap-3 rounded-lg border p-4'>
                  <img
                    src={imagePreview}
                    alt={t('pages.products.productPreview')}
                    className='size-20 rounded-lg object-cover'
                  />
                  <div className='min-w-0 flex-1'>
                    <p className='truncate text-sm'>{imageName}</p>
                    <p className='text-muted-foreground text-xs'>
                      {imageFile ? (imageFile.size / 1024).toFixed(1) + ' KB' : ''}
                    </p>
                  </div>
                  <Button
                    type='button'
                    variant='secondary'
                    size='icon'
                    onClick={() => {
                      setImageFile(null);
                      setRemoveImage(true);
                      setImageName('');
                      setImagePreview('');
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    aria-label={t('pages.products.removeImage')}
                  >
                    <Icons.trash />
                  </Button>
                </div>
              ) : (
                <button
                  type='button'
                  className='flex min-h-28 w-full flex-col items-center justify-center gap-2 rounded-lg border text-sm'
                  onClick={() => fileInputRef.current?.click()}
                  disabled={imageUploading}
                >
                  <span className='bg-muted flex size-9 items-center justify-center rounded-full'>
                    <Icons.upload />
                  </span>
                  <span>
                    {imageUploading
                      ? t('pages.products.preparingImage')
                      : t('pages.products.uploadImage')}
                  </span>
                  <span className='text-muted-foreground text-xs'>
                    {t('pages.products.imageRequirements')}
                  </span>
                </button>
              )}
              {imageError && <p className='text-destructive text-xs'>{imageError}</p>}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t('pages.products.pricingTitle')}</CardTitle>
            <CardDescription>{t('pages.products.pricingDescription')}</CardDescription>
          </CardHeader>
          <CardContent className='space-y-5'>
            <form.Subscribe selector={(state) => state.values.pricingType}>
              {(pricingType) => (
                <div className='grid gap-3 md:grid-cols-3'>
                  {[
                    [
                      'one_time',
                      t('pages.products.oneTime'),
                      t('pages.products.oneTimeDescription')
                    ],
                    [
                      'recurring',
                      t('pages.products.subscription'),
                      t('pages.products.subscriptionDescription')
                    ],
                    [
                      'usage',
                      t('pages.products.usageBasedBilling'),
                      t('pages.products.usageDescription')
                    ]
                  ].map(([value, label, description]) => (
                    <button
                      type='button'
                      key={value}
                      onClick={() => selectPricingType(value as ProductFormValues['pricingType'])}
                      className={cn(
                        'rounded-lg border px-4 py-3 text-left transition-colors',
                        pricingType === value && 'border-primary ring-1 ring-primary'
                      )}
                    >
                      <div className='flex items-start justify-between gap-3'>
                        <div className='font-medium'>{label}</div>
                        <span
                          className={cn(
                            'mt-0.5 size-4 shrink-0 rounded-full border',
                            pricingType === value &&
                              'border-primary bg-primary ring-4 ring-primary/20'
                          )}
                        />
                      </div>
                      <div className='text-muted-foreground mt-1 text-sm'>{description}</div>
                    </button>
                  ))}
                </div>
              )}
            </form.Subscribe>
            <PricingFields
              form={form as unknown as ProductFormLike}
              currencySymbol={currencySymbol}
              setCurrencySymbol={setCurrencySymbol}
              invalidFields={invalidFields}
              pppAvailable={pppAvailable}
              overrides={countryOverrides}
              setOverrides={setCountryOverrides}
              onLocalizedModeChange={setLocalizedPricingMode}
            />
          </CardContent>
        </Card>
        <ProductCreditsSection
          initialCredits={initialData?.credit_entitlements}
          onChange={setProductCredits}
        />
        <Card>
          <CardHeader>
            <CardTitle>{t('pages.products.entitlementsTitle')}</CardTitle>
            <CardDescription>{t('pages.products.entitlementsDescription')}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className='flex flex-wrap gap-2'>
              {[
                'entitlementDiscord',
                'entitlementGithub',
                'entitlementTelegram',
                'entitlementLicense',
                'entitlementFeatureFlag',
                'entitlementDigitalFiles',
                'entitlementNotion',
                'entitlementFramer'
              ].map((item) => (
                <span key={item} className='rounded border px-3 py-1.5 text-sm'>
                  {t(`pages.products.${item}`)}
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
        <div className='flex justify-end gap-2'>
          <Button type='button' variant='outline' onClick={() => router.back()}>
            {t('pages.products.cancel')}
          </Button>
          <LoadingButton
            loading={createMutation.isPending || updateMutation.isPending}
            type='button'
            onClick={() => void form.handleSubmit()}
          >
            {initialData && !duplicate
              ? t('pages.products.updateProduct')
              : t('pages.products.addProduct')}
          </LoadingButton>
        </div>
      </div>
      <form.Subscribe selector={(state) => state.values}>
        {(values) => (
          <ProductPreview values={values} brands={brands} imagePreview={imagePreview} t={t} />
        )}
      </form.Subscribe>
    </div>
  );
}
