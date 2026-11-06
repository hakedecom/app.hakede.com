'use client';

import { useMemo, useState } from 'react';
import { enUS, tr } from 'date-fns/locale';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { parseAsInteger, parseAsString, useQueryStates } from 'nuqs';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Icons } from '@/components/icons';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { useI18n } from '@/i18n/provider';
import { cn } from '@/lib/utils';
import { paymentsQueryOptions } from '../api/queries';
import type { Payment } from '../api/types';
import { initiatePaymentRefund } from '../api/service';
import { PaymentMethodMark } from './payment-method-mark';
import {
  formatPaymentDate,
  formatPaymentMoney,
  formatPaymentStatus,
  PaymentStatusBadge
} from './payment-presentation';
import { PaymentShareDialog } from './payment-share-dialog';
import type { DateRange } from 'react-day-picker';

const PAYMENT_STATUSES = [
  'succeeded',
  'failed',
  'cancelled',
  'processing',
  'requires_customer_action',
  'requires_merchant_action',
  'requires_payment_method',
  'requires_confirmation',
  'requires_capture',
  'partially_captured',
  'partially_captured_and_capturable'
];

const PAYMENT_CURRENCIES = [
  'USD',
  'EUR',
  'GBP',
  'TRY',
  'AED',
  'AUD',
  'BRL',
  'CAD',
  'CHF',
  'CNY',
  'DKK',
  'HKD',
  'INR',
  'JPY',
  'KRW',
  'MXN',
  'NOK',
  'NZD',
  'PLN',
  'RON',
  'SEK',
  'SGD',
  'THB',
  'ZAR'
];

const DATE_RANGE_PRESETS = [
  'today',
  'yesterday',
  'last7Days',
  'last30Days',
  'monthToDate',
  'lastMonth',
  'yearToDate',
  'lastYear'
] as const;

type DateRangePreset = (typeof DATE_RANGE_PRESETS)[number];

const PAYMENT_COLUMNS = [
  'amount',
  'status',
  'paymentId',
  'paymentMethod',
  'pricingType',
  'customerEmail',
  'date',
  'customerName',
  'subscriptionId',
  'currency',
  'brandId',
  'invoiceId',
  'digitalProductsDelivered',
  'hasLicenseKey',
  'paymentMethodType',
  'paymentProvider',
  'cardNetwork',
  'cardLastFour',
  'refundStatus',
  'disputeStatus',
  'invoiceUrl'
] as const;

type PaymentColumnKey = (typeof PAYMENT_COLUMNS)[number];

const FIXED_ACTION_COLUMN_COUNT = 2;

const INITIAL_VISIBLE_COLUMNS: Record<PaymentColumnKey, boolean> = {
  amount: true,
  status: true,
  paymentId: true,
  paymentMethod: true,
  pricingType: true,
  customerEmail: false,
  date: true,
  customerName: true,
  subscriptionId: false,
  currency: false,
  brandId: false,
  invoiceId: false,
  digitalProductsDelivered: false,
  hasLicenseKey: false,
  paymentMethodType: false,
  paymentProvider: false,
  cardNetwork: false,
  cardLastFour: false,
  refundStatus: false,
  disputeStatus: false,
  invoiceUrl: false
};

function paymentMethod(payment: Payment) {
  if (payment.card_last_four) {
    return `${payment.card_network || payment.payment_method || 'Card'} ···· ${payment.card_last_four}`;
  }
  return payment.payment_method || payment.payment_method_type;
}

function displayStatus(value: string) {
  return value ? value.replaceAll('_', ' ') : null;
}

function isSafeExternalUrl(value: string) {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

function getColumnWidthClassName(column: PaymentColumnKey) {
  switch (column) {
    case 'amount':
      return 'w-32';
    case 'status':
      return 'w-44';
    case 'paymentId':
      return 'w-52';
    case 'paymentMethod':
      return 'w-44';
    case 'pricingType':
      return 'w-36';
    case 'date':
      return 'w-40';
    case 'customerName':
      return 'w-36';
    default:
      return 'min-w-40';
  }
}

function canInitiateRefund(payment: Payment) {
  return payment.status === 'succeeded' && !payment.refund_status;
}

function paymentDetailsHref(paymentId: string) {
  return `/dashboard/transactions/payments/${encodeURIComponent(paymentId)}?backTo=%2Fdashboard%2Ftransactions%2Fpayments`;
}

function parseFilterDate(value: string | null) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function formatFilterDateParam(value: Date) {
  const year = value.getFullYear();
  const month = `${value.getMonth() + 1}`.padStart(2, '0');
  const day = `${value.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function startOfDay(value: Date) {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
}

function dateRangeForPreset(preset: DateRangePreset): DateRange {
  const today = startOfDay(new Date());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  switch (preset) {
    case 'today':
      return { from: today, to: today };
    case 'yesterday':
      return { from: yesterday, to: yesterday };
    case 'last7Days': {
      const from = new Date(today);
      from.setDate(from.getDate() - 6);
      return { from, to: today };
    }
    case 'last30Days': {
      const from = new Date(today);
      from.setDate(from.getDate() - 29);
      return { from, to: today };
    }
    case 'monthToDate':
      return { from: new Date(today.getFullYear(), today.getMonth(), 1), to: today };
    case 'lastMonth':
      return {
        from: new Date(today.getFullYear(), today.getMonth() - 1, 1),
        to: new Date(today.getFullYear(), today.getMonth(), 0)
      };
    case 'yearToDate':
      return { from: new Date(today.getFullYear(), 0, 1), to: today };
    case 'lastYear':
      return {
        from: new Date(today.getFullYear() - 1, 0, 1),
        to: new Date(today.getFullYear() - 1, 11, 31)
      };
  }
}

export function PaymentsListing() {
  const { locale, t } = useI18n();
  const router = useRouter();
  const [visibleColumns, setVisibleColumns] = useState(INITIAL_VISIBLE_COLUMNS);
  const [params, setParams] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    perPage: parseAsInteger.withDefault(10),
    status: parseAsString,
    currency: parseAsString,
    from: parseAsString,
    to: parseAsString
  });
  const pageSize = [10, 25, 50].includes(params.perPage) ? params.perPage : 10;
  const filters = {
    page: Math.max(1, params.page),
    pageSize,
    ...(params.status ? { status: params.status } : {}),
    ...(params.currency ? { currency: params.currency } : {}),
    ...(params.from ? { from: params.from } : {}),
    ...(params.to ? { to: params.to } : {})
  };
  const { data, isFetching, isError, refetch } = useQuery(paymentsQueryOptions(filters));
  const [refundPayment, setRefundPayment] = useState<Payment | null>(null);
  const [sharePayment, setSharePayment] = useState<Payment | null>(null);
  const [isInitiatingRefund, setIsInitiatingRefund] = useState(false);
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const [currencySearch, setCurrencySearch] = useState('');
  const [draftCurrency, setDraftCurrency] = useState('');
  const [statusOpen, setStatusOpen] = useState(false);
  const [draftStatus, setDraftStatus] = useState('');
  const [dateOpen, setDateOpen] = useState(false);
  const [draftDateRange, setDraftDateRange] = useState<DateRange | undefined>();
  const summary = useMemo(() => {
    const volume = new Map<string, number>();
    let successful = 0;
    let failed = 0;
    for (const payment of data?.items ?? []) {
      if (payment.status === 'succeeded') {
        successful += 1;
        volume.set(payment.currency, (volume.get(payment.currency) ?? 0) + payment.total_amount);
      }
      if (payment.status === 'failed') failed += 1;
    }
    return {
      successful,
      failed,
      volume: [...volume.entries()]
        .map(([currency, amount]) => formatPaymentMoney(amount, currency, locale))
        .join(' · ')
    };
  }, [data?.items, locale]);
  const items = data?.items ?? [];
  const activeColumns = PAYMENT_COLUMNS.filter((column) => visibleColumns[column]);
  const columnCount = activeColumns.length + FIXED_ACTION_COLUMN_COUNT;
  const useFixedTableLayout = columnCount <= 9;
  const expandedTableMinWidth = `${Math.max(columnCount * 176, 1230)}px`;
  const availableCurrencies = PAYMENT_CURRENCIES.filter((currency) =>
    currency.includes(currencySearch.trim().toUpperCase())
  );
  const selectedDateRange = {
    from: parseFilterDate(params.from),
    to: parseFilterDate(params.to)
  };
  const hasDateRange = Boolean(selectedDateRange.from && selectedDateRange.to);
  const calendarLocale = locale === 'tr' ? tr : enUS;
  const calendarDefaultMonth = useMemo(() => {
    const from = draftDateRange?.from ?? selectedDateRange.from;
    const to = draftDateRange?.to ?? selectedDateRange.to;
    if (!from && !to) return new Date();
    if (
      from &&
      to &&
      (from.getFullYear() !== to.getFullYear() || from.getMonth() !== to.getMonth())
    ) {
      return new Date(to.getFullYear(), to.getMonth() - 1, 1);
    }
    const anchor = from ?? to!;
    return new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  }, [draftDateRange?.from, draftDateRange?.to, selectedDateRange.from, selectedDateRange.to]);
  const hasActiveFilters = Boolean(params.currency || params.status || hasDateRange);

  function formatFilterDate(value: string) {
    const date = parseFilterDate(value);
    if (!date) return value;
    return new Intl.DateTimeFormat(locale === 'tr' ? 'tr-TR' : 'en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }).format(date);
  }

  function clearAllFilters() {
    void setParams({ currency: null, from: null, to: null, status: null, page: 1 });
  }

  function toggleColumn(column: PaymentColumnKey) {
    setVisibleColumns((current) => ({ ...current, [column]: !current[column] }));
  }

  function headerFor(column: PaymentColumnKey) {
    return t(`pages.payments.${column}`);
  }

  function renderCell(column: PaymentColumnKey, payment: Payment) {
    switch (column) {
      case 'amount':
        return (
          <span className='font-medium'>
            {formatPaymentMoney(payment.total_amount, payment.currency, locale)}
          </span>
        );
      case 'status':
        return (
          <PaymentStatusBadge
            status={payment.status}
            href={payment.status === 'failed' ? paymentDetailsHref(payment.id) : undefined}
          />
        );
      case 'paymentId':
        return (
          <span className='block max-w-44 truncate font-mono text-xs' title={payment.id}>
            {payment.id}
          </span>
        );
      case 'paymentMethod':
        return (
          <span className='inline-flex items-center gap-2 whitespace-nowrap'>
            <PaymentMethodMark
              network={payment.card_network}
              method={payment.payment_method_type || payment.payment_method}
            />
            {paymentMethod(payment)}
          </span>
        );
      case 'pricingType':
        return (
          <span
            className={cn(
              'inline-flex rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap',
              payment.is_subscription
                ? 'border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-400'
                : 'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-400'
            )}
          >
            {payment.is_subscription
              ? t('pages.payments.subscription')
              : t('pages.payments.oneTime')}
          </span>
        );
      case 'customerEmail':
        return (
          <span className='block max-w-52 truncate' title={payment.customer_email}>
            {payment.customer_email}
          </span>
        );
      case 'date':
        return (
          <span className='whitespace-nowrap'>{formatPaymentDate(payment.created_at, locale)}</span>
        );
      case 'customerName':
        return (
          <span className='block max-w-44 truncate' title={payment.customer_name}>
            {payment.customer_name}
          </span>
        );
      case 'subscriptionId':
        return (
          <span
            className='block max-w-44 truncate font-mono text-xs'
            title={payment.subscription_id}
          >
            {payment.subscription_id}
          </span>
        );
      case 'currency':
        return payment.currency;
      case 'brandId':
        return (
          <span className='block max-w-44 truncate font-mono text-xs' title={payment.brand_id}>
            {payment.brand_id}
          </span>
        );
      case 'invoiceId':
        return (
          <span className='block max-w-44 truncate font-mono text-xs' title={payment.invoice_id}>
            {payment.invoice_id}
          </span>
        );
      case 'digitalProductsDelivered':
        return payment.digital_products_delivered
          ? t('pages.payments.yes')
          : t('pages.payments.no');
      case 'hasLicenseKey':
        return payment.has_license_key ? t('pages.payments.yes') : t('pages.payments.no');
      case 'paymentMethodType':
        return payment.payment_method_type;
      case 'paymentProvider':
        return payment.payment_provider;
      case 'cardNetwork':
        return payment.card_network;
      case 'cardLastFour':
        return payment.card_last_four ? `•••• ${payment.card_last_four}` : null;
      case 'refundStatus':
        return displayStatus(payment.refund_status);
      case 'disputeStatus':
        return displayStatus(payment.dispute_status);
      case 'invoiceUrl':
        return isSafeExternalUrl(payment.invoice_url) ? (
          <a
            className='inline-flex items-center gap-1 text-primary hover:underline'
            href={payment.invoice_url}
            target='_blank'
            rel='noreferrer'
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => event.stopPropagation()}
          >
            {t('pages.payments.openInvoice')}
            <Icons.externalLink className='size-3' />
          </a>
        ) : null;
    }
  }

  async function createRefund() {
    if (!refundPayment || isInitiatingRefund) return;
    setIsInitiatingRefund(true);
    try {
      await initiatePaymentRefund(refundPayment.id);
      toast.success(t('pages.payments.refundInitiated'));
      setRefundPayment(null);
      await refetch();
    } catch {
      toast.error(t('pages.payments.refundFailed'));
    } finally {
      setIsInitiatingRefund(false);
    }
  }

  return (
    <div className='min-w-0 space-y-4'>
      <div className='grid gap-3 md:grid-cols-3'>
        {[
          [t('pages.payments.successful'), String(summary.successful)],
          [t('pages.payments.paymentVolume'), summary.volume],
          [t('pages.payments.failed'), String(summary.failed)]
        ].map(([label, value]) => (
          <div key={label} className='rounded-xl border bg-card px-5 py-4 shadow-sm'>
            <p className='text-sm text-muted-foreground'>{label}</p>
            <p className='mt-2 text-2xl font-semibold tracking-tight'>{value}</p>
            <p className='mt-1 text-xs text-muted-foreground'>{t('pages.payments.currentPage')}</p>
          </div>
        ))}
      </div>

      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div className='flex items-center gap-2'>
          <Button
            variant='outline'
            size='sm'
            onClick={() => toast.warning(t('pages.payments.reportEmpty'))}
          >
            <Icons.fileTypePdf />
            {t('pages.payments.buildReport')}
          </Button>
          <Popover>
            <PopoverTrigger
              render={
                <Button variant='outline' size='sm'>
                  <Icons.settings />
                  {t('pages.payments.editColumns')}
                </Button>
              }
            />
            <PopoverContent align='start' className='w-72 p-0'>
              <p className='border-b px-3 py-2 text-sm font-medium'>
                {t('pages.payments.toggleColumns')}
              </p>
              <div className='max-h-80 overflow-y-auto p-1'>
                {PAYMENT_COLUMNS.map((column) => (
                  <Button
                    key={column}
                    variant='ghost'
                    size='sm'
                    role='menuitemcheckbox'
                    aria-checked={visibleColumns[column]}
                    tabIndex={0}
                    className='w-full justify-start'
                    onClick={() => toggleColumn(column)}
                  >
                    <Icons.check
                      className={cn('size-4', visibleColumns[column] ? 'opacity-100' : 'opacity-0')}
                    />
                    {headerFor(column)}
                  </Button>
                ))}
              </div>
            </PopoverContent>
          </Popover>
        </div>

        <div className='flex flex-wrap items-center gap-2'>
          <Popover
            open={currencyOpen}
            onOpenChange={(open) => {
              setCurrencyOpen(open);
              if (open) {
                setDraftCurrency(params.currency ?? '');
                setCurrencySearch('');
              }
            }}
          >
            <PopoverTrigger
              render={
                <Button type='button' variant='secondary' size='sm'>
                  <Icons.sales />
                  {t('pages.payments.currency')}
                </Button>
              }
            />
            <PopoverContent align='end' className='w-64 space-y-3 p-3'>
              <div className='border-b pb-2 text-sm font-medium'>
                {t('pages.payments.filterBy')}
              </div>
              <div className='space-y-2'>
                <p className='text-sm text-muted-foreground'>{t('pages.payments.currency')}</p>
                <Input
                  value={currencySearch}
                  placeholder={t('pages.payments.searchCurrency')}
                  onChange={(event) => setCurrencySearch(event.target.value)}
                />
                <RadioGroup
                  value={draftCurrency}
                  onValueChange={setDraftCurrency}
                  className='max-h-52 gap-2 overflow-y-auto pr-1'
                >
                  {availableCurrencies.map((currency) => (
                    <label
                      key={currency}
                      className='flex cursor-pointer items-center gap-2 text-sm'
                    >
                      <RadioGroupItem value={currency} />
                      {currency}
                    </label>
                  ))}
                </RadioGroup>
              </div>
              <div className='flex gap-2 border-t pt-3'>
                <Button
                  type='button'
                  variant='secondary'
                  className='flex-1'
                  onClick={() => {
                    setDraftCurrency('');
                    void setParams({ currency: null, page: 1 });
                    setCurrencyOpen(false);
                  }}
                >
                  {t('pages.payments.clear')}
                </Button>
                <Button
                  type='button'
                  className='flex-1'
                  onClick={() => {
                    void setParams({ currency: draftCurrency || null, page: 1 });
                    setCurrencyOpen(false);
                  }}
                >
                  {t('pages.payments.apply')}
                </Button>
              </div>
            </PopoverContent>
          </Popover>

          <Popover
            open={statusOpen}
            onOpenChange={(open) => {
              setStatusOpen(open);
              if (open) setDraftStatus(params.status ?? '');
            }}
          >
            <PopoverTrigger
              render={
                <Button type='button' variant='secondary' size='sm'>
                  <Icons.adjustments />
                  {t('pages.payments.filters')}
                </Button>
              }
            />
            <PopoverContent align='end' className='w-64 space-y-3 p-3'>
              <div className='border-b pb-2 text-sm font-medium'>
                {t('pages.payments.filterBy')}
              </div>
              <div className='space-y-2'>
                <p className='text-sm text-muted-foreground'>{t('pages.payments.status')}</p>
                <RadioGroup
                  value={draftStatus}
                  onValueChange={setDraftStatus}
                  className='max-h-52 gap-2 overflow-y-auto pr-1'
                >
                  {PAYMENT_STATUSES.map((status) => (
                    <label key={status} className='flex cursor-pointer items-center gap-2 text-sm'>
                      <RadioGroupItem value={status} />
                      {formatPaymentStatus(status, t)}
                    </label>
                  ))}
                </RadioGroup>
              </div>
              <div className='flex gap-2 border-t pt-3'>
                <Button
                  type='button'
                  variant='secondary'
                  className='flex-1'
                  onClick={() => {
                    setDraftStatus('');
                    void setParams({ status: null, page: 1 });
                    setStatusOpen(false);
                  }}
                >
                  {t('pages.payments.clear')}
                </Button>
                <Button
                  type='button'
                  className='flex-1'
                  onClick={() => {
                    void setParams({ status: draftStatus || null, page: 1 });
                    setStatusOpen(false);
                  }}
                >
                  {t('pages.payments.apply')}
                </Button>
              </div>
            </PopoverContent>
          </Popover>

          <Popover
            open={dateOpen}
            onOpenChange={(open) => {
              setDateOpen(open);
              if (open) setDraftDateRange(selectedDateRange);
            }}
          >
            <PopoverTrigger
              render={
                <Button type='button' variant='secondary' size='sm'>
                  <Icons.calendar />
                  {hasDateRange
                    ? `${formatFilterDate(params.from!)} - ${formatFilterDate(params.to!)}`
                    : t('pages.payments.selectDateRange')}
                </Button>
              }
            />
            <PopoverContent
              align='end'
              className='w-fit max-w-[calc(100vw-2rem)] p-0 duration-200 ease-out will-change-transform'
            >
              <div className='flex min-w-0 flex-col sm:flex-row'>
                <div className='flex shrink-0 flex-col gap-1 border-b p-3 sm:w-44 sm:border-r sm:border-b-0'>
                  {DATE_RANGE_PRESETS.map((preset) => (
                    <Button
                      key={preset}
                      type='button'
                      variant='ghost'
                      size='sm'
                      className='justify-start whitespace-nowrap'
                      onClick={() => {
                        const range = dateRangeForPreset(preset);
                        setDraftDateRange(range);
                        void setParams({
                          from: formatFilterDateParam(range.from!),
                          to: formatFilterDateParam(range.to!),
                          page: 1
                        });
                        setDateOpen(false);
                      }}
                    >
                      {t(`pages.payments.${preset}`)}
                    </Button>
                  ))}
                </div>
                <div className='min-w-0 overflow-x-auto'>
                  <Calendar
                    mode='range'
                    numberOfMonths={2}
                    defaultMonth={calendarDefaultMonth}
                    locale={calendarLocale}
                    selected={draftDateRange}
                    onSelect={setDraftDateRange}
                    disabled={{ after: new Date() }}
                  />
                </div>
              </div>
              <div className='flex justify-end gap-2 border-t p-3'>
                <Button
                  type='button'
                  variant='secondary'
                  size='sm'
                  onClick={() => {
                    setDraftDateRange(undefined);
                    void setParams({ from: null, to: null, page: 1 });
                    setDateOpen(false);
                  }}
                >
                  {t('pages.payments.reset')}
                </Button>
                <Button
                  type='button'
                  size='sm'
                  disabled={!draftDateRange?.from || !draftDateRange?.to}
                  onClick={() => {
                    if (!draftDateRange?.from || !draftDateRange.to) return;
                    void setParams({
                      from: formatFilterDateParam(draftDateRange.from),
                      to: formatFilterDateParam(draftDateRange.to),
                      page: 1
                    });
                    setDateOpen(false);
                  }}
                >
                  {t('pages.payments.apply')}
                </Button>
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </div>

      {hasActiveFilters && (
        <div className='flex flex-wrap items-center gap-2'>
          {params.status && (
            <Button
              type='button'
              variant='secondary'
              size='xs'
              onClick={() => void setParams({ status: null, page: 1 })}
            >
              {t('pages.payments.status')}: {formatPaymentStatus(params.status, t)}
              <Icons.close />
            </Button>
          )}
          {hasDateRange && (
            <Button
              type='button'
              variant='secondary'
              size='xs'
              onClick={() => void setParams({ from: null, to: null, page: 1 })}
            >
              {t('pages.payments.date')}: {formatFilterDate(params.from!)} -{' '}
              {formatFilterDate(params.to!)}
              <Icons.close />
            </Button>
          )}
          {params.currency && (
            <Button
              type='button'
              variant='secondary'
              size='xs'
              onClick={() => void setParams({ currency: null, page: 1 })}
            >
              {t('pages.payments.currency')}: {params.currency}
              <Icons.close />
            </Button>
          )}
          <Button type='button' variant='ghost' size='xs' onClick={clearAllFilters}>
            <Icons.close />
            {t('pages.payments.clearAll')}
          </Button>
        </div>
      )}

      <div className='w-full min-w-0 max-w-full overflow-hidden rounded-xl border bg-card'>
        <Table
          className={cn(useFixedTableLayout ? 'w-full table-fixed' : 'w-max min-w-full table-auto')}
          style={
            useFixedTableLayout ? undefined : { minWidth: `max(100%, ${expandedTableMinWidth})` }
          }
        >
          <TableHeader className='bg-muted/60'>
            <TableRow>
              {activeColumns.map((column) => (
                <TableHead key={column} className={getColumnWidthClassName(column)}>
                  {headerFor(column)}
                </TableHead>
              ))}
              <TableHead className='w-36'>{t('pages.payments.refund')}</TableHead>
              <TableHead className='w-20'>{t('pages.payments.actions')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isFetching && !data ? (
              Array.from({ length: pageSize }, (_, index) => (
                <TableRow key={index} className='animate-pulse'>
                  <TableCell colSpan={columnCount}>
                    <div className='h-4 rounded bg-muted' />
                  </TableCell>
                </TableRow>
              ))
            ) : isError ? (
              <TableRow>
                <TableCell colSpan={columnCount} className='h-28 text-center'>
                  {t('pages.payments.loadError')}{' '}
                  <Button size='sm' variant='outline' onClick={() => void refetch()}>
                    {t('pages.payments.retry')}
                  </Button>
                </TableCell>
              </TableRow>
            ) : !data?.brand_linked ? (
              <TableRow>
                <TableCell colSpan={columnCount} className='h-28 text-center text-muted-foreground'>
                  {t('pages.payments.brandNotConnected')}
                </TableCell>
              </TableRow>
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columnCount} className='h-28 text-center text-muted-foreground'>
                  {t('pages.payments.noPayments')}
                </TableCell>
              </TableRow>
            ) : (
              items.map((payment) => (
                <TableRow
                  key={payment.id}
                  className={cn(
                    'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isFetching && 'opacity-60'
                  )}
                  role='link'
                  tabIndex={0}
                  aria-label={t('pages.payments.openPayment', { id: payment.id })}
                  onClick={() => router.push(paymentDetailsHref(payment.id))}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      router.push(paymentDetailsHref(payment.id));
                    }
                  }}
                >
                  {activeColumns.map((column) => (
                    <TableCell key={column} className={getColumnWidthClassName(column)}>
                      {renderCell(column, payment)}
                    </TableCell>
                  ))}
                  <TableCell className='w-36'>
                    <span
                      className={cn(!canInitiateRefund(payment) && 'cursor-not-allowed')}
                      title={
                        !canInitiateRefund(payment)
                          ? t('pages.payments.refundUnavailable')
                          : undefined
                      }
                    >
                      <Button
                        type='button'
                        variant='secondary'
                        size='sm'
                        disabled={!canInitiateRefund(payment)}
                        onClick={(event) => {
                          event.stopPropagation();
                          setRefundPayment(payment);
                        }}
                        onKeyDown={(event) => event.stopPropagation()}
                      >
                        {t('pages.payments.initiateRefund')}
                      </Button>
                    </span>
                  </TableCell>
                  <TableCell className='w-20'>
                    <Button
                      type='button'
                      variant='ghost'
                      size='icon-sm'
                      className='cursor-pointer'
                      aria-label={t('pages.payments.sharePayment')}
                      onClick={(event) => {
                        event.stopPropagation();
                        setSharePayment(payment);
                      }}
                      onKeyDown={(event) => event.stopPropagation()}
                    >
                      <Icons.share />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <AlertDialog
        open={Boolean(refundPayment)}
        onOpenChange={(open) => {
          if (!open && !isInitiatingRefund) setRefundPayment(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('pages.payments.refundConfirmTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {refundPayment
                ? t('pages.payments.refundConfirmDescription', {
                    amount: formatPaymentMoney(
                      refundPayment.total_amount,
                      refundPayment.currency,
                      locale
                    )
                  })
                : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isInitiatingRefund}>
              {t('pages.payments.cancel')}
            </AlertDialogCancel>
            <AlertDialogAction disabled={isInitiatingRefund} onClick={() => void createRefund()}>
              {isInitiatingRefund
                ? t('pages.payments.initiatingRefund')
                : t('pages.payments.confirmRefund')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <PaymentShareDialog
        payment={sharePayment}
        open={Boolean(sharePayment)}
        onOpenChange={(open) => {
          if (!open) setSharePayment(null);
        }}
      />

      <div className='flex w-full flex-wrap items-center justify-end gap-2 overflow-auto p-1 sm:gap-6 lg:gap-8'>
        <div className='hidden items-center space-x-2 sm:flex'>
          <p className='text-sm font-medium whitespace-nowrap'>{t('pages.payments.rowsPerPage')}</p>
          <Select
            value={`${pageSize}`}
            onValueChange={(value) => void setParams({ perPage: Number(value), page: 1 })}
          >
            <SelectTrigger className='h-8 w-[4.5rem] [&[data-size]]:h-8'>
              <SelectValue placeholder={pageSize} />
            </SelectTrigger>
            <SelectContent side='top'>
              <SelectGroup>
                {[10, 25, 50].map((size) => (
                  <SelectItem key={size} value={`${size}`}>
                    {size}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
        <div className='text-sm font-medium whitespace-nowrap'>
          {t('pages.payments.page', { page: filters.page })}
        </div>
        <div className='flex items-center space-x-1'>
          <Button
            aria-label={t('pages.payments.firstPage')}
            variant='outline'
            size='icon'
            className='hidden size-8 lg:flex'
            disabled={filters.page <= 1 || isFetching}
            onClick={() => void setParams({ page: 1 })}
          >
            <Icons.chevronsLeft />
          </Button>
          <Button
            aria-label={t('pages.payments.previousPage')}
            variant='outline'
            size='icon'
            className='size-8'
            disabled={filters.page <= 1 || isFetching}
            onClick={() => void setParams({ page: filters.page - 1 })}
          >
            <Icons.chevronLeft />
          </Button>
          <Button
            aria-label={t('pages.payments.nextPage')}
            variant='outline'
            size='icon'
            className='size-8'
            disabled={!data?.has_more || isFetching}
            onClick={() => void setParams({ page: filters.page + 1 })}
          >
            <Icons.chevronRight />
          </Button>
        </div>
      </div>
    </div>
  );
}
