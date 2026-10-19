'use client';

import { useState } from 'react';
import type { ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useOrganization } from '@clerk/nextjs';
import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useAppForm } from '@/lib/form';
import { useI18n } from '@/i18n/provider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Icons } from '@/components/icons';
import { CountryFlag } from '@/components/country-flag';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { currencyOptions as productCurrencyOptions } from '@/features/products/components/product-form';
import { productsQueryOptions } from '@/features/products/api/queries';
import { customersQueryOptions } from '@/features/customers/api/queries';
import { createDiscount } from '../api/service';
import { updateDiscount } from '../api/service';
import { discountSchema, type DiscountFormValues } from '../schemas/discount';
import type { Discount, DiscountMutationPayload } from '../api/types';

const defaults: DiscountFormValues = {
  name: '',
  code: '',
  type: 'percentage',
  amount: 0,
  currency: 'USD',
  productIds: [],
  customerIds: [],
  currencyOptions: [],
  customerEligibility: 'any',
  preserveOnPlanChange: false,
  metadata: [],
  startsAt: '',
  endsAt: ''
};

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className='grid gap-2 text-sm font-medium'>
      {label}
      {children}
    </label>
  );
}

function getCurrencySymbol(currency: string): string {
  const productCurrency = productCurrencyOptions.find(([code]) => code === currency)?.[2];
  if (productCurrency) return productCurrency;

  return (
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      currencyDisplay: 'narrowSymbol'
    })
      .formatToParts(0)
      .find((part) => part.type === 'currency')?.value ?? currency
  );
}

function DiscountPreview({
  values,
  businessName,
  t,
  applyProducts,
  selectedProductIds,
  selectedCustomerIds,
  currencyOptionsEnabled,
  currencyOptions,
  advanced
}: {
  values: DiscountFormValues;
  businessName?: string;
  t: (key: string) => string;
  applyProducts: boolean;
  selectedProductIds: string[];
  selectedCustomerIds: string[];
  currencyOptionsEnabled: boolean;
  currencyOptions: Array<{ currency: string; amount: number; isDefault: boolean }>;
  advanced: {
    starts: boolean;
    ends: boolean;
    cycles: boolean;
    usage: boolean;
    customer: boolean;
    minimum: boolean;
    metadata: boolean;
  };
}) {
  const [tab, setTab] = useState<'summary' | 'preview'>('summary');
  const currency = values.currency || 'USD';
  const baseAmount = 100;
  const discountAmount =
    values.type === 'percentage' ? baseAmount * (values.amount / 100) : values.amount;
  const subtotal = baseAmount;
  const appliedDiscount = values.code ? discountAmount : 0;
  const discountedSubtotal = Math.max(0, subtotal - appliedDiscount);
  const tax = discountedSubtotal * 0.1;
  const total = discountedSubtotal + tax;
  const formatAmount = (amount: number) =>
    new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(amount);
  const formatDate = (value?: string) =>
    value
      ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(value))
      : '';

  return (
    <Card className='h-fit lg:sticky lg:top-6'>
      <div className='border-b px-5 py-4'>
        <div className='inline-flex rounded-lg border bg-muted/50 p-0.5 text-xs'>
          {(['summary', 'preview'] as const).map((item) => (
            <button
              key={item}
              type='button'
              className={`rounded-md px-3 py-1.5 ${tab === item ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground'}`}
              onClick={() => setTab(item)}
            >
              {item === 'summary'
                ? t('pages.discounts.summaryTab')
                : t('pages.discounts.previewTab')}
            </button>
          ))}
        </div>
      </div>
      {tab === 'summary' ? (
        <CardContent className='space-y-5 p-5 text-sm'>
          <div>
            <CardTitle className='text-sm'>{t('pages.discounts.summaryTitle')}</CardTitle>
            <CardDescription className='mt-2 text-xs leading-5'>
              {t('pages.discounts.summaryDescription')}
            </CardDescription>
          </div>
          <div className='border-t pt-4'>
            <div className={!values.name ? 'text-muted-foreground' : 'font-medium'}>
              {values.name || t('pages.discounts.summaryName')}
            </div>
            <div className={!values.code ? 'text-muted-foreground' : ''}>
              {values.code || t('pages.discounts.summaryCode')}
            </div>
          </div>
          <div className='border-t pt-4'>
            <div className='text-xs uppercase text-muted-foreground'>
              {t('pages.discounts.summaryValue')}
            </div>
            <div>
              {values.amount
                ? `${values.amount}${values.type === 'percentage' ? '%' : ` ${values.currency}`}`
                : t('pages.discounts.summaryNotSet')}
            </div>
          </div>
          {((advanced.starts && values.startsAt) || (advanced.ends && values.endsAt)) && (
            <div className='border-t pt-4'>
              <div className='text-xs uppercase text-muted-foreground'>
                {t('pages.discounts.scheduleTitle')}
              </div>
              <div>
                {advanced.starts &&
                  values.startsAt &&
                  `${t('pages.discounts.starts')} ${formatDate(values.startsAt)}`}
                {advanced.starts && values.startsAt && advanced.ends && values.endsAt && ', '}
                {advanced.ends &&
                  values.endsAt &&
                  `${t('pages.discounts.expires')} ${formatDate(values.endsAt)}`}
              </div>
            </div>
          )}
          {applyProducts && selectedProductIds.length > 0 && (
            <div className='border-t pt-4'>
              <div className='text-xs uppercase text-muted-foreground'>
                {t('pages.discounts.productsTitle')}
              </div>
              <div>
                {selectedProductIds.length} {t('pages.discounts.selectedProducts')}
              </div>
            </div>
          )}
          {values.customerEligibility === 'specific' && selectedCustomerIds.length > 0 && (
            <div className='border-t pt-4'>
              <div className='text-xs uppercase text-muted-foreground'>
                {t('pages.discounts.customersTitle')}
              </div>
              <div>
                {selectedCustomerIds.length} {t('pages.discounts.selectedCustomers')}
              </div>
            </div>
          )}
          {((advanced.usage && values.usageLimit) ||
            (advanced.customer && values.perCustomerUsageLimit)) && (
            <div className='border-t pt-4'>
              <div className='text-xs uppercase text-muted-foreground'>
                {t('pages.discounts.usageLimits')}
              </div>
              <div className='grid gap-1'>
                {advanced.usage && values.usageLimit && (
                  <div>
                    {values.usageLimit} {t('pages.discounts.totalRedemptions')}
                  </div>
                )}
                {advanced.customer && values.perCustomerUsageLimit && (
                  <div>
                    {values.perCustomerUsageLimit} {t('pages.discounts.perCustomer')}
                  </div>
                )}
              </div>
            </div>
          )}
          {advanced.minimum && values.minimumOrderValue && values.minimumOrderValue > 0 && (
            <div className='border-t pt-4'>
              <div className='text-xs uppercase text-muted-foreground'>
                {t('pages.discounts.minimumOrderSummary')}
              </div>
              <div>{formatAmount(values.minimumOrderValue)}</div>
            </div>
          )}
          {advanced.cycles && values.subscriptionCycles && values.subscriptionCycles > 0 && (
            <div className='border-t pt-4'>
              <div className='text-xs uppercase text-muted-foreground'>
                {t('pages.discounts.durationTitle')}
              </div>
              <div>
                {values.subscriptionCycles} {t('pages.discounts.billingCycle')}
              </div>
            </div>
          )}
          {values.preserveOnPlanChange && (
            <div className='border-t pt-4'>
              <div className='text-xs uppercase text-muted-foreground'>
                {t('pages.discounts.planChangesTitle')}
              </div>
              <div>{t('pages.discounts.preservedPlanChange')}</div>
            </div>
          )}
          {currencyOptionsEnabled && currencyOptions.length > 0 && (
            <div className='border-t pt-4'>
              <div className='text-xs uppercase text-muted-foreground'>
                {t('pages.discounts.currencyOptions')}
              </div>
              <div>{currencyOptions.map((option) => option.currency).join(', ')}</div>
            </div>
          )}
          {advanced.metadata && values.metadata.some((item) => item.key.trim()) && (
            <div className='border-t pt-4'>
              <div className='text-xs uppercase text-muted-foreground'>
                {t('pages.discounts.metadataTitle')}
              </div>
              <div className='grid gap-1'>
                {values.metadata
                  .filter((item) => item.key.trim())
                  .map((item) => (
                    <div key={item.key}>
                      {item.key}: {item.value}
                    </div>
                  ))}
              </div>
            </div>
          )}
        </CardContent>
      ) : (
        <CardContent className='p-0 text-xs'>
          <div className='flex items-center justify-between gap-3 px-5 py-5'>
            <div className='flex min-w-0 items-center gap-2'>
              <div className='flex size-7 shrink-0 items-center justify-center rounded bg-muted text-[10px] font-semibold'>
                {businessName?.slice(0, 2).toUpperCase() || 'B'}
              </div>
              <span className='truncate font-medium'>
                {businessName || t('pages.discounts.previewBusiness')}
              </span>
            </div>
            <Button
              type='button'
              variant='outline'
              size='sm'
              className='h-7 px-2 text-[10px]'
              disabled
            >
              {t('pages.discounts.payIn')} {currency}
              <Icons.chevronDown data-icon='inline-end' />
            </Button>
          </div>
          <div className='border-t px-5 py-5'>
            <p className='text-muted-foreground'>{t('pages.discounts.previewProduct')}</p>
            <div className='mt-2 flex items-center justify-between gap-3 text-sm font-semibold'>
              <span>{formatAmount(baseAmount)}</span>
              <Icons.edit className='size-3.5 text-muted-foreground' />
            </div>
          </div>
          <div className='flex items-center justify-between border-t px-5 py-4'>
            <span className='text-muted-foreground'>
              {t('pages.discounts.previewDiscountCode')}
            </span>
            <span className='rounded-md border px-3 py-1.5 text-muted-foreground'>
              {values.code || t('pages.discounts.previewCodePlaceholder')}
            </span>
          </div>
          <div className='grid gap-3 border-t px-5 py-5'>
            <div className='flex justify-between'>
              <span className='text-muted-foreground'>{t('pages.discounts.previewSubtotal')}</span>
              <span>{formatAmount(subtotal)}</span>
            </div>
            {appliedDiscount > 0 && (
              <div className='flex justify-between'>
                <span className='text-muted-foreground'>
                  {t('pages.discounts.previewDiscount')}
                </span>
                <span>-{formatAmount(appliedDiscount)}</span>
              </div>
            )}
            <div className='flex justify-between'>
              <span className='text-muted-foreground'>{t('pages.discounts.previewTax')}</span>
              <span>
                {formatAmount(tax)} ({t('pages.discounts.previewTaxRate')})
              </span>
            </div>
            <div className='flex justify-between font-semibold'>
              <span>{t('pages.discounts.previewTotal')}</span>
              <span>{formatAmount(total)}</span>
            </div>
          </div>
        </CardContent>
      )}
    </Card>
  );
}

export default function DiscountForm({ initialData }: { initialData: Discount | null }) {
  const { t } = useI18n();
  const { organization } = useOrganization();
  const router = useRouter();
  const [advanced, setAdvanced] = useState({
    starts: Boolean(initialData?.starts_at),
    ends: Boolean(initialData?.ends_at),
    cycles: Boolean(initialData?.subscription_cycles),
    usage: Boolean(initialData?.usage_limit),
    customer: Boolean(initialData?.per_customer_usage_limit),
    minimum: false,
    metadata: Boolean(initialData?.metadata && Object.keys(initialData.metadata).length)
  });
  const [applyProducts, setApplyProducts] = useState(Boolean(initialData?.product_ids?.length));
  const [productSearch, setProductSearch] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>(
    initialData?.product_ids ?? []
  );
  const [selectedCustomerIds, setSelectedCustomerIds] = useState<string[]>(
    initialData?.customer_ids ?? []
  );
  const [customerEligibility, setCustomerEligibility] = useState<
    DiscountFormValues['customerEligibility']
  >(initialData?.customer_eligibility ?? 'any');
  const [currencyOptionsEnabled, setCurrencyOptionsEnabled] = useState(
    Boolean(initialData?.currency_options?.length)
  );
  const [currencyOptions, setCurrencyOptions] = useState(
    initialData?.currency_options?.map((option) => ({
      currency: option.currency,
      amount: option.amount ?? option.max_amount_possible ?? 0,
      isDefault: Boolean(option.is_default)
    })) ?? []
  );
  const productsQuery = useQuery({
    ...productsQueryOptions({
      page: 1,
      limit: 100,
      status: 'active',
      search: productSearch || undefined
    }),
    enabled: applyProducts
  });
  const customersQuery = useQuery({
    ...customersQueryOptions({
      page: 1,
      limit: 100
    }),
    enabled: customerEligibility === 'specific'
  });
  const mutation = useMutation({
    mutationFn: (values: DiscountMutationPayload) =>
      initialData ? updateDiscount(initialData.id, values) : createDiscount(values),
    onSuccess: () => {
      toast.success(
        initialData ? t('pages.discounts.toastUpdated') : t('pages.discounts.toastCreated')
      );
      router.push('/dashboard/sales/discounts');
    },
    onError: (error) =>
      toast.error(
        error instanceof Error && error.message === 'discount_code_in_use'
          ? t('pages.discounts.codeInUse')
          : t('pages.discounts.toastSaveError')
      )
  });
  const form = useAppForm({
    defaultValues: initialData
      ? {
          ...defaults,
          name: initialData.name,
          code: initialData.code,
          type: initialData.discount_type,
          amount: initialData.amount_bps / 100,
          currency: initialData.currency ?? 'USD',
          productIds: initialData.product_ids ?? [],
          customerIds: initialData.customer_ids ?? [],
          currencyOptions:
            initialData.currency_options?.map((option) => ({
              currency: option.currency,
              amount: option.amount ?? option.max_amount_possible ?? 0,
              isDefault: Boolean(option.is_default)
            })) ?? [],
          startsAt: initialData.starts_at?.slice(0, 10) ?? '',
          endsAt: initialData.ends_at?.slice(0, 10) ?? '',
          subscriptionCycles: initialData.subscription_cycles ?? undefined,
          usageLimit: initialData.usage_limit ?? undefined,
          perCustomerUsageLimit: initialData.per_customer_usage_limit ?? undefined,
          customerEligibility: initialData.customer_eligibility,
          preserveOnPlanChange: initialData.preserve_on_plan_change,
          minimumOrderValue: undefined,
          metadata: Object.entries(initialData.metadata ?? {}).map(([key, value]) => ({
            key,
            value
          }))
        }
      : defaults,
    validators: { onSubmit: discountSchema },
    onSubmit: async ({ value }) => {
      const payload: DiscountMutationPayload = {
        name: value.name,
        code: value.code.toUpperCase(),
        discount_type: value.type,
        amount_bps: Math.round(value.amount * 100),
        currency: value.type === 'flat' ? value.currency : undefined,
        currency_options: currencyOptionsEnabled ? currencyOptions : undefined,
        product_ids: applyProducts ? selectedProductIds : undefined,
        customer_ids: value.customerEligibility === 'specific' ? selectedCustomerIds : undefined,
        customer_eligibility: value.customerEligibility,
        starts_at:
          advanced.starts && value.startsAt ? new Date(value.startsAt).toISOString() : undefined,
        ends_at: advanced.ends && value.endsAt ? new Date(value.endsAt).toISOString() : undefined,
        subscription_cycles: advanced.cycles ? value.subscriptionCycles : undefined,
        usage_limit: advanced.usage ? value.usageLimit : undefined,
        per_customer_usage_limit: advanced.customer ? value.perCustomerUsageLimit : undefined,
        preserve_on_plan_change: value.preserveOnPlanChange,
        metadata: Object.fromEntries(
          value.metadata
            .filter((item) => item.key.trim())
            .map((item) => [item.key.trim(), item.value])
        )
      };
      await mutation.mutateAsync(payload);
    }
  });
  const generateCode = () =>
    form.setFieldValue('code', Math.random().toString(36).slice(2, 10).toUpperCase());
  const toggle = (key: keyof typeof advanced) =>
    setAdvanced((current) => ({ ...current, [key]: !current[key] }));
  const visibleCustomers = (customersQuery.data?.items ?? []).filter((customer) => {
    const search = customerSearch.trim().toLowerCase();
    if (!search) return true;
    return `${customer.name ?? ''} ${customer.email ?? ''}`.toLowerCase().includes(search);
  });
  const row = (title: string, key: keyof typeof advanced, content: React.ReactNode) => (
    <div className='border-b py-5 last:border-b-0'>
      <div className='flex items-center justify-between gap-4'>
        <span className='text-sm font-medium'>{title}</span>
        <Switch checked={advanced[key]} onCheckedChange={() => toggle(key)} />
      </div>
      {advanced[key] && <div className='mt-4 max-w-md'>{content}</div>}
    </div>
  );
  return (
    <form
      id='discount-form'
      className='mx-auto grid w-full max-w-6xl gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]'
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void form.handleSubmit();
      }}
    >
      <div className='min-w-0 space-y-5'>
        <Card>
          <CardHeader>
            <CardTitle>{t('pages.discounts.detailsTitle')}</CardTitle>
          </CardHeader>
          <CardContent className='space-y-5'>
            <form.Field name='name'>
              {(field) => (
                <Field label={`${t('pages.discounts.nameLabel')} *`}>
                  <Input
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                    placeholder={t('pages.discounts.namePlaceholder')}
                  />
                </Field>
              )}
            </form.Field>
            <form.Field name='code'>
              {(field) => (
                <Field label={`${t('pages.discounts.codeLabel')} *`}>
                  <div className='flex gap-2'>
                    <Input
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value.toUpperCase())}
                      placeholder={t('pages.discounts.codePlaceholder')}
                    />
                    <Button type='button' variant='outline' onClick={generateCode}>
                      {t('pages.discounts.generateCode')}
                    </Button>
                  </div>
                </Field>
              )}
            </form.Field>
            <form.Field name='type'>
              {(field) => (
                <div className='grid gap-2 text-sm font-medium'>
                  {t('pages.discounts.typeLabel')} *
                  <div className='grid gap-3 md:grid-cols-2'>
                    {[
                      [
                        'percentage',
                        t('pages.discounts.percentage'),
                        t('pages.discounts.percentageDescription')
                      ],
                      ['flat', t('pages.discounts.flat'), t('pages.discounts.flatDescription')]
                    ].map(([value, label, description]) => (
                      <button
                        type='button'
                        key={value}
                        onClick={() => field.handleChange(value as DiscountFormValues['type'])}
                        className={`rounded-lg border p-4 text-left ${field.state.value === value ? 'border-primary ring-1 ring-primary' : ''}`}
                      >
                        <span className='font-medium'>{label}</span>
                        <span className='mt-1 block text-sm text-muted-foreground'>
                          {description}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </form.Field>
            <form.Subscribe selector={(state) => state.values.type}>
              {(type) => (
                <div className='grid gap-2 text-sm font-medium'>
                  {type === 'percentage'
                    ? `${t('pages.discounts.percentageField')} *`
                    : `${t('pages.discounts.amountField')} *`}
                  <div className='flex'>
                    <form.Field name='amount'>
                      {(field) => (
                        <Input
                          type='number'
                          min='0.01'
                          step='0.01'
                          max={type === 'percentage' ? 100 : undefined}
                          value={field.state.value || ''}
                          onBlur={field.handleBlur}
                          onChange={(event) => {
                            const value = Number(event.target.value);
                            field.handleChange(
                              type === 'percentage'
                                ? Math.max(0, Math.min(value, 100))
                                : Math.max(0, value)
                            );
                          }}
                          className='rounded-r-none'
                        />
                      )}
                    </form.Field>
                    <span className='flex items-center rounded-r-md border border-l-0 bg-muted px-3 text-sm'>
                      {type === 'percentage' ? '%' : t('pages.discounts.currencyUsd')}
                    </span>
                  </div>
                </div>
              )}
            </form.Subscribe>
            <div className='border-t pt-5'>
              <div className='flex items-center justify-between gap-4'>
                <div>
                  <div className='text-sm font-medium'>{t('pages.discounts.currencyOptions')}</div>
                  <p className='mt-1 text-xs text-muted-foreground'>
                    {t('pages.discounts.currencyOptionsDescription')}
                  </p>
                </div>
                <Switch
                  checked={currencyOptionsEnabled}
                  onCheckedChange={(enabled) => {
                    setCurrencyOptionsEnabled(enabled);
                    if (enabled && currencyOptions.length === 0) {
                      setCurrencyOptions([{ currency: 'USD', amount: 0, isDefault: true }]);
                    }
                  }}
                />
              </div>
              {currencyOptionsEnabled && (
                <div className='mt-4 space-y-3'>
                  {currencyOptions.length > 1 && (
                    <div className='grid gap-3 text-xs font-medium sm:grid-cols-[4rem_minmax(0,1fr)_auto]'>
                      <span className='text-center'>{t('pages.discounts.defaultCurrency')}</span>
                      <span>
                        {t('pages.discounts.maxDiscountLabel')}{' '}
                        <span className='text-destructive'>*</span>
                      </span>
                      <span />
                    </div>
                  )}
                  {currencyOptions.map((option, index) => (
                    <div
                      key={`${option.currency}-${index}`}
                      className={`grid min-w-0 gap-3 sm:items-center ${currencyOptions.length > 1 ? 'sm:grid-cols-[4rem_minmax(0,1fr)_auto]' : 'sm:grid-cols-[minmax(0,1fr)_auto]'}`}
                    >
                      {currencyOptions.length > 1 ? (
                        <label className='flex items-center justify-center text-xs'>
                          <input
                            type='radio'
                            name='default-discount-currency'
                            checked={option.isDefault}
                            onChange={() =>
                              setCurrencyOptions((current) =>
                                current.map((item, itemIndex) => ({
                                  ...item,
                                  isDefault: itemIndex === index
                                }))
                              )
                            }
                          />
                        </label>
                      ) : null}
                      <div className='flex min-w-0'>
                        <div className='relative min-w-0 flex-1'>
                          <span className='pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted-foreground'>
                            {getCurrencySymbol(option.currency)}
                          </span>
                          <Input
                            type='number'
                            min='0'
                            placeholder={t('pages.discounts.maxDiscountPlaceholder')}
                            value={option.amount || ''}
                            onChange={(event) =>
                              setCurrencyOptions((current) =>
                                current.map((item, itemIndex) =>
                                  itemIndex === index
                                    ? { ...item, amount: Math.max(0, Number(event.target.value)) }
                                    : item
                                )
                              )
                            }
                            className='min-w-0 rounded-r-none pl-12'
                          />
                        </div>
                        <Select
                          value={option.currency}
                          onValueChange={(value) =>
                            setCurrencyOptions((current) =>
                              current.map((item, itemIndex) =>
                                itemIndex === index ? { ...item, currency: value ?? 'USD' } : item
                              )
                            )
                          }
                        >
                          <SelectTrigger className='h-10 w-28 shrink-0 rounded-l-none'>
                            <SelectValue>
                              <span className='flex items-center gap-2'>
                                <CountryFlag
                                  code={
                                    productCurrencyOptions.find(
                                      ([code]) => code === option.currency
                                    )?.[1] ?? 'US'
                                  }
                                />
                                {option.currency}
                              </span>
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            {productCurrencyOptions
                              .filter(
                                ([code]) =>
                                  code === option.currency ||
                                  !currencyOptions.some(
                                    (item, itemIndex) =>
                                      itemIndex !== index && item.currency === code
                                  )
                              )
                              .map(([code, flag]) => (
                                <SelectItem key={code} value={code}>
                                  <CountryFlag code={flag} />
                                  {code}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <Button
                        type='button'
                        variant='ghost'
                        size='icon'
                        disabled={currencyOptions.length === 1}
                        aria-label={t('pages.discounts.removeCurrency')}
                        onClick={() =>
                          setCurrencyOptions((current) =>
                            current.filter((_, itemIndex) => itemIndex !== index)
                          )
                        }
                      >
                        <Icons.trash className='size-4' />
                      </Button>
                    </div>
                  ))}
                  <Button
                    type='button'
                    variant='outline'
                    disabled={currencyOptions.length >= productCurrencyOptions.length}
                    onClick={() => {
                      const nextCurrency = productCurrencyOptions.find(
                        ([code]) => !currencyOptions.some((item) => item.currency === code)
                      )?.[0];
                      if (!nextCurrency) return;
                      setCurrencyOptions((current) => [
                        ...current,
                        { currency: nextCurrency, amount: 0, isDefault: current.length === 0 }
                      ]);
                    }}
                  >
                    <Icons.add className='mr-2 size-4' />
                    {t('pages.discounts.addCurrency')}
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t('pages.discounts.eligibilityTitle')}</CardTitle>
            <CardDescription>{t('pages.discounts.eligibilityDescription')}</CardDescription>
          </CardHeader>
          <CardContent className='divide-y p-0'>
            <div className='border-b px-6 py-5'>
              <div className='flex items-center justify-between gap-4'>
                <span className='text-sm font-medium'>{t('pages.discounts.specificProducts')}</span>
                <Switch checked={applyProducts} onCheckedChange={setApplyProducts} />
              </div>
              {applyProducts && (
                <div className='mt-4 space-y-3'>
                  <Input
                    className='h-11'
                    placeholder={t('pages.discounts.searchProducts')}
                    value={productSearch}
                    onChange={(event) => setProductSearch(event.target.value)}
                  />
                  {selectedProductIds.length > 0 && (
                    <div className='flex flex-wrap gap-2'>
                      {selectedProductIds.map((id) => {
                        const product = productsQuery.data?.items.find((item) => item.id === id);
                        return (
                          <button
                            key={id}
                            type='button'
                            className='rounded-md border px-2 py-1 text-xs'
                            onClick={() =>
                              setSelectedProductIds((current) =>
                                current.filter((item) => item !== id)
                              )
                            }
                          >
                            {product?.name ?? id} ×
                          </button>
                        );
                      })}
                    </div>
                  )}
                  <div className='max-h-56 overflow-y-auto rounded-lg border bg-muted/20'>
                    {(productsQuery.data?.items ?? []).map((product) => (
                      <button
                        key={product.id}
                        type='button'
                        className='block w-full border-b px-4 py-2.5 text-left text-sm last:border-b-0 hover:bg-muted'
                        onClick={() =>
                          setSelectedProductIds((current) =>
                            current.includes(product.id)
                              ? current.filter((id) => id !== product.id)
                              : [...current, product.id]
                          )
                        }
                      >
                        {selectedProductIds.includes(product.id) ? '✓ ' : ''}
                        {product.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className='px-6 py-5'>
              <form.Field name='customerEligibility'>
                {(field) => (
                  <Field label={t('pages.discounts.redeemWho')}>
                    <Select
                      value={field.state.value}
                      onValueChange={(value) => {
                        const nextEligibility = value as DiscountFormValues['customerEligibility'];
                        setCustomerEligibility(nextEligibility);
                        field.handleChange(nextEligibility);
                      }}
                    >
                      <SelectTrigger className='h-11 w-full bg-background'>
                        <SelectValue>
                          {field.state.value === 'any'
                            ? t('pages.discounts.anyCustomer')
                            : field.state.value === 'first_time'
                              ? t('pages.discounts.firstTimeCustomers')
                              : field.state.value === 'existing'
                                ? t('pages.discounts.existingCustomers')
                                : t('pages.discounts.specificCustomers')}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value='any'>{t('pages.discounts.anyCustomer')}</SelectItem>
                        <SelectItem value='first_time'>
                          {t('pages.discounts.firstTimeCustomers')}
                        </SelectItem>
                        <SelectItem value='existing'>
                          {t('pages.discounts.existingCustomers')}
                        </SelectItem>
                        <SelectItem value='specific'>
                          {t('pages.discounts.specificCustomers')}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              </form.Field>
            </div>
            <form.Field name='customerEligibility'>
              {(field) =>
                field.state.value === 'specific' && (
                  <div className='border-t px-6 py-5'>
                    <Input
                      className='h-11'
                      placeholder={t('pages.discounts.searchCustomers')}
                      value={customerSearch}
                      onChange={(event) => setCustomerSearch(event.target.value)}
                    />
                    {selectedCustomerIds.length > 0 && (
                      <div className='mt-3 flex flex-wrap gap-2'>
                        {selectedCustomerIds.map((id) => {
                          const customer = customersQuery.data?.items.find(
                            (item) => item.id === id
                          );
                          return (
                            <button
                              key={id}
                              type='button'
                              className='rounded-md border px-2 py-1 text-xs'
                              onClick={() =>
                                setSelectedCustomerIds((current) =>
                                  current.filter((item) => item !== id)
                                )
                              }
                            >
                              {customer?.name || customer?.email || id} ×
                            </button>
                          );
                        })}
                      </div>
                    )}
                    <div className='mt-3 max-h-56 overflow-y-auto rounded-lg border bg-muted/20'>
                      {visibleCustomers.map((customer) => (
                        <button
                          key={customer.id}
                          type='button'
                          className='block w-full border-b px-4 py-2.5 text-left text-sm last:border-b-0 hover:bg-muted'
                          onClick={() =>
                            setSelectedCustomerIds((current) =>
                              current.includes(customer.id)
                                ? current.filter((id) => id !== customer.id)
                                : [...current, customer.id]
                            )
                          }
                        >
                          {selectedCustomerIds.includes(customer.id) ? '✓ ' : ''}
                          {customer.name || customer.email || customer.id}
                        </button>
                      ))}
                    </div>
                  </div>
                )
              }
            </form.Field>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t('pages.discounts.advancedTitle')}</CardTitle>
          </CardHeader>
          <CardContent className='divide-y'>
            {row(
              t('pages.discounts.startDate'),
              'starts',
              <form.Field name='startsAt'>
                {(field) => (
                  <Input
                    type='date'
                    value={field.state.value}
                    onChange={(event) => field.handleChange(event.target.value)}
                  />
                )}
              </form.Field>
            )}
            {row(
              t('pages.discounts.expirationDate'),
              'ends',
              <form.Field name='endsAt'>
                {(field) => (
                  <Input
                    type='date'
                    value={field.state.value}
                    onChange={(event) => field.handleChange(event.target.value)}
                  />
                )}
              </form.Field>
            )}
            {row(
              t('pages.discounts.billingCyclesLimit'),
              'cycles',
              <form.Field name='subscriptionCycles'>
                {(field) => (
                  <Input
                    type='number'
                    min='1'
                    placeholder={t('pages.discounts.cyclesPlaceholder')}
                    value={field.state.value ?? ''}
                    onChange={(event) =>
                      field.handleChange(
                        event.target.value ? Number(event.target.value) : undefined
                      )
                    }
                  />
                )}
              </form.Field>
            )}
            {row(
              t('pages.discounts.totalRedemptionsLimit'),
              'usage',
              <form.Field name='usageLimit'>
                {(field) => (
                  <Input
                    type='number'
                    min='1'
                    placeholder={t('pages.discounts.totalLimitPlaceholder')}
                    value={field.state.value ?? ''}
                    onChange={(event) =>
                      field.handleChange(
                        event.target.value ? Number(event.target.value) : undefined
                      )
                    }
                  />
                )}
              </form.Field>
            )}
            {row(
              t('pages.discounts.perCustomerLimit'),
              'customer',
              <form.Field name='perCustomerUsageLimit'>
                {(field) => (
                  <Input
                    type='number'
                    min='1'
                    placeholder={t('pages.discounts.perCustomerPlaceholder')}
                    value={field.state.value ?? ''}
                    onChange={(event) =>
                      field.handleChange(
                        event.target.value ? Number(event.target.value) : undefined
                      )
                    }
                  />
                )}
              </form.Field>
            )}
            {row(
              t('pages.discounts.minimumOrder'),
              'minimum',
              <form.Field name='minimumOrderValue'>
                {(field) => (
                  <Input
                    type='number'
                    min='0'
                    placeholder={t('pages.discounts.minimumOrderPlaceholder')}
                    value={field.state.value ?? ''}
                    onChange={(event) =>
                      field.handleChange(
                        event.target.value ? Number(event.target.value) : undefined
                      )
                    }
                  />
                )}
              </form.Field>
            )}
            <div className='py-5'>
              <div className='flex items-center justify-between'>
                <span className='text-sm font-medium'>
                  {t('pages.discounts.preservePlanChange')}
                </span>
                <form.Field name='preserveOnPlanChange'>
                  {(field) => (
                    <Switch checked={field.state.value} onCheckedChange={field.handleChange} />
                  )}
                </form.Field>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <div className='flex items-center justify-between gap-4'>
              <div>
                <CardTitle>{t('pages.discounts.metadataTitle')}</CardTitle>
                <CardDescription>{t('pages.discounts.metadataDescription')}</CardDescription>
              </div>
              <Switch checked={advanced.metadata} onCheckedChange={() => toggle('metadata')} />
            </div>
          </CardHeader>
          {advanced.metadata && (
            <CardContent>
              <form.Field name='metadata' mode='array'>
                {(field) => (
                  <div className='space-y-3'>
                    {field.state.value.map((_, index) => (
                      <div key={index} className='grid gap-3 sm:grid-cols-[1fr_1fr_auto]'>
                        <form.Field name={`metadata[${index}].key`}>
                          {(item) => (
                            <Input
                              aria-label={t('pages.discounts.metadataKeyAria')}
                              placeholder={t('pages.discounts.metadataKeyPlaceholder')}
                              value={item.state.value}
                              onChange={(event) => item.handleChange(event.target.value)}
                            />
                          )}
                        </form.Field>
                        <form.Field name={`metadata[${index}].value`}>
                          {(item) => (
                            <Input
                              aria-label={t('pages.discounts.metadataValueAria')}
                              placeholder={t('pages.discounts.metadataValuePlaceholder')}
                              value={item.state.value}
                              onChange={(event) => item.handleChange(event.target.value)}
                            />
                          )}
                        </form.Field>
                        <Button
                          type='button'
                          variant='ghost'
                          size='icon'
                          aria-label={t('pages.discounts.removeMetadataAria')}
                          onClick={() => field.removeValue(index)}
                        >
                          <span aria-hidden='true'>×</span>
                        </Button>
                      </div>
                    ))}
                    <Button
                      type='button'
                      variant='outline'
                      onClick={() => field.pushValue({ key: '', value: '' })}
                    >
                      <Icons.add className='mr-2 size-4' />
                      {t('pages.discounts.addPair')}
                    </Button>
                  </div>
                )}
              </form.Field>
            </CardContent>
          )}
        </Card>
      </div>
      <form.Subscribe selector={(state) => state.values}>
        {(values) => (
          <DiscountPreview
            values={values}
            businessName={organization?.name}
            t={t}
            applyProducts={applyProducts}
            selectedProductIds={selectedProductIds}
            selectedCustomerIds={selectedCustomerIds}
            currencyOptionsEnabled={currencyOptionsEnabled}
            currencyOptions={currencyOptions}
            advanced={advanced}
          />
        )}
      </form.Subscribe>
      <div className='hidden'>
        <CardContent className='space-y-5 text-sm'>
          <form.Subscribe selector={(state) => state.values}>
            {(values) => (
              <>
                <div>
                  <div className='text-muted-foreground'>{t('pages.discounts.summaryName')}</div>
                  <div>{values.name || t('pages.discounts.summaryName')}</div>
                  <div>{values.code || t('pages.discounts.summaryCode')}</div>
                </div>
                <div className='border-t pt-4'>
                  <div className='text-xs uppercase text-muted-foreground'>
                    {t('pages.discounts.summaryValue')}
                  </div>
                  <div>
                    {values.amount
                      ? `${values.amount}${values.type === 'percentage' ? '%' : ` ${values.currency}`}`
                      : t('pages.discounts.summaryNotSet')}
                  </div>
                </div>
                <div className='border-t pt-4'>
                  <div className='text-xs uppercase text-muted-foreground'>
                    {t('pages.discounts.usageLimits')}
                  </div>
                  <div>
                    {values.usageLimit ?? '–'} {t('pages.discounts.totalRedemptions')},{' '}
                    {values.perCustomerUsageLimit ?? '–'} {t('pages.discounts.perCustomer')}
                  </div>
                </div>
              </>
            )}
          </form.Subscribe>
        </CardContent>
      </div>
    </form>
  );
}
