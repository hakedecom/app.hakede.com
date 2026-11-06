'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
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
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { PaymentMethodMark } from '@/features/payments/components/payment-method-mark';
import {
  formatPaymentDate,
  formatPaymentMoney,
  formatPaymentStatus,
  PaymentStatusBadge
} from '@/features/payments/components/payment-presentation';
import type { Payment } from '@/features/payments/api/types';
import { initiatePaymentRefund } from '@/features/payments/api/service';
import { PaymentShareDialog } from '@/features/payments/components/payment-share-dialog';
import { useI18n } from '@/i18n/provider';
import { getCustomerPayments } from '../api/payments-service';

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

const PAYMENT_COLUMNS = [
  ['amount', 'pages.payments.amount', 'w-32'],
  ['status', 'pages.payments.status', 'w-44'],
  ['paymentId', 'pages.payments.paymentId', 'min-w-64'],
  ['paymentMethod', 'pages.payments.paymentMethod', 'w-52'],
  ['pricingType', 'pages.payments.pricingType', 'w-36'],
  ['customerEmail', 'pages.payments.customerEmail', 'min-w-56'],
  ['date', 'pages.payments.date', 'w-40'],
  ['customerName', 'pages.payments.customerName', 'w-40'],
  ['subscriptionId', 'pages.payments.subscriptionId', 'min-w-64'],
  ['currency', 'pages.payments.currency', 'w-28'],
  ['brandId', 'pages.payments.brandId', 'min-w-64'],
  ['invoiceId', 'pages.payments.invoiceId', 'min-w-64'],
  ['digitalProductsDelivered', 'pages.payments.digitalProductsDelivered', 'w-52'],
  ['hasLicenseKey', 'pages.payments.hasLicenseKey', 'w-40'],
  ['customerEmailSecondary', 'pages.payments.customerEmail', 'min-w-56'],
  ['paymentMethodType', 'pages.payments.paymentMethodType', 'w-48'],
  ['paymentProvider', 'pages.payments.paymentProvider', 'w-44'],
  ['cardNetwork', 'pages.payments.cardNetwork', 'w-36'],
  ['cardLastFour', 'pages.payments.cardLastFour', 'w-40'],
  ['refundStatus', 'pages.payments.refundStatus', 'w-40'],
  ['disputeStatus', 'pages.payments.disputeStatus', 'w-40'],
  ['invoiceUrl', 'pages.payments.invoiceUrl', 'w-36'],
  ['refund', 'pages.payments.refund', 'w-40'],
  ['actions', 'pages.payments.actions', 'w-24']
] as const;

function paymentMethod(payment: Payment) {
  if (payment.card_last_four) {
    const network = payment.card_network || payment.payment_method_type || payment.payment_method;
    return `${network.replaceAll('_', ' ')} •••• ${payment.card_last_four}`;
  }
  return (payment.payment_method_type || payment.payment_method || '—').replaceAll('_', ' ');
}

function displayStatus(value: string) {
  return value ? value.replaceAll('_', ' ') : '—';
}

function isSafeInvoiceUrl(value: string) {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

function canInitiateRefund(payment: Payment) {
  return payment.status === 'succeeded' && !payment.refund_status;
}

export function CustomerPaymentsHistory({ customerId }: { customerId: string }) {
  const { locale, t } = useI18n();
  const pathname = usePathname();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(100);
  const [status, setStatus] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [refundPayment, setRefundPayment] = useState<Payment | null>(null);
  const [sharePayment, setSharePayment] = useState<Payment | null>(null);
  const [isInitiatingRefund, setIsInitiatingRefund] = useState(false);
  const { data, isFetching, isError, refetch } = useQuery({
    queryKey: ['customers', customerId, 'payments', page, pageSize, status],
    queryFn: () => getCustomerPayments(customerId, page, pageSize, status)
  });
  const payments = data?.items ?? [];
  const rangeStart = payments.length ? (page - 1) * pageSize + 1 : 0;
  const rangeEnd = payments.length ? rangeStart + payments.length - 1 : 0;
  const detailHref = (paymentId: string) =>
    `/dashboard/transactions/payments/${encodeURIComponent(paymentId)}?backTo=${encodeURIComponent(pathname)}`;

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

  if (!data || isError || payments.length === 0) return null;

  return (
    <section className='min-w-0 space-y-3 pt-1' aria-labelledby='customer-payments-title'>
      <div className='flex min-h-9 items-center justify-between gap-4'>
        <h2 id='customer-payments-title' className='text-base font-medium'>
          {t('pages.customers.paymentsHistory')}
        </h2>
        <Popover open={filterOpen} onOpenChange={setFilterOpen}>
          <PopoverTrigger
            render={
              <Button type='button' variant='secondary' size='sm'>
                <Icons.adjustments />
                {t('pages.payments.filters')}
              </Button>
            }
          />
          <PopoverContent align='end' className='w-64 p-3'>
            <p className='border-b pb-2 text-sm font-medium'>{t('pages.payments.status')}</p>
            <div className='mt-2 max-h-64 space-y-1 overflow-y-auto'>
              <button
                type='button'
                onClick={() => {
                  setStatus('');
                  setPage(1);
                  setFilterOpen(false);
                }}
                className='flex w-full items-center justify-between rounded-md px-2 py-2 text-left text-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
              >
                {t('pages.payments.allStatuses')}
                {!status ? <Icons.check className='size-4' /> : null}
              </button>
              {PAYMENT_STATUSES.map((item) => (
                <button
                  key={item}
                  type='button'
                  onClick={() => {
                    setStatus(item);
                    setPage(1);
                    setFilterOpen(false);
                  }}
                  className='flex w-full items-center justify-between rounded-md px-2 py-2 text-left text-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                >
                  {formatPaymentStatus(item, t)}
                  {status === item ? <Icons.check className='size-4' /> : null}
                </button>
              ))}
            </div>
          </PopoverContent>
        </Popover>
      </div>

      <div className='w-full min-w-0 overflow-hidden rounded-lg border bg-card shadow-xs'>
        <Table className='w-max min-w-full table-auto'>
          <TableHeader className='bg-muted/60 text-muted-foreground'>
            <TableRow className='hover:bg-transparent'>
              {PAYMENT_COLUMNS.map(([key, label, width]) => (
                <TableHead key={key} className={`${width} px-4 text-xs`}>
                  {t(label)}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {payments.map((payment) => (
              <TableRow key={payment.id}>
                <TableCell className='h-14 px-4 font-medium'>
                  {formatPaymentMoney(payment.total_amount, payment.currency, locale)}
                </TableCell>
                <TableCell className='px-4'>
                  <PaymentStatusBadge
                    status={payment.status}
                    href={payment.status === 'failed' ? detailHref(payment.id) : undefined}
                  />
                </TableCell>
                <TableCell className='px-4'>
                  <span className='whitespace-nowrap font-mono text-xs'>{payment.id}</span>
                </TableCell>
                <TableCell className='px-4'>
                  <span className='inline-flex items-center gap-2 capitalize'>
                    <PaymentMethodMark
                      network={payment.card_network}
                      method={payment.payment_method_type || payment.payment_method}
                    />
                    {paymentMethod(payment)}
                  </span>
                </TableCell>
                <TableCell className='px-4'>
                  <span className='inline-flex rounded-md border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-xs font-medium text-sky-700 dark:text-sky-400'>
                    {payment.is_subscription
                      ? t('pages.payments.subscription')
                      : t('pages.payments.oneTime')}
                  </span>
                </TableCell>
                <TableCell className='px-4'>
                  <span className='whitespace-nowrap'>{payment.customer_email || '—'}</span>
                </TableCell>
                <TableCell className='px-4 text-muted-foreground'>
                  {formatPaymentDate(payment.created_at, locale)}
                </TableCell>
                <TableCell className='px-4'>
                  <span className='whitespace-nowrap'>{payment.customer_name || '—'}</span>
                </TableCell>
                <TableCell className='px-4'>
                  <span className='whitespace-nowrap font-mono text-xs'>
                    {payment.subscription_id || '—'}
                  </span>
                </TableCell>
                <TableCell className='px-4'>{payment.currency || '—'}</TableCell>
                <TableCell className='px-4'>
                  <span className='whitespace-nowrap font-mono text-xs'>
                    {payment.brand_id || '—'}
                  </span>
                </TableCell>
                <TableCell className='px-4'>
                  <span className='whitespace-nowrap font-mono text-xs'>
                    {payment.invoice_id || '—'}
                  </span>
                </TableCell>
                <TableCell className='px-4'>
                  {payment.digital_products_delivered
                    ? t('pages.payments.yes')
                    : t('pages.payments.no')}
                </TableCell>
                <TableCell className='px-4'>
                  {payment.has_license_key ? t('pages.payments.yes') : t('pages.payments.no')}
                </TableCell>
                <TableCell className='px-4'>
                  <span className='whitespace-nowrap'>{payment.customer_email || '—'}</span>
                </TableCell>
                <TableCell className='px-4 capitalize'>
                  {displayStatus(payment.payment_method_type)}
                </TableCell>
                <TableCell className='px-4 capitalize'>
                  {displayStatus(payment.payment_provider)}
                </TableCell>
                <TableCell className='px-4 capitalize'>
                  {displayStatus(payment.card_network)}
                </TableCell>
                <TableCell className='px-4'>
                  {payment.card_last_four ? `•••• ${payment.card_last_four}` : '—'}
                </TableCell>
                <TableCell className='px-4 capitalize'>
                  {displayStatus(payment.refund_status)}
                </TableCell>
                <TableCell className='px-4 capitalize'>
                  {displayStatus(payment.dispute_status)}
                </TableCell>
                <TableCell className='px-4'>
                  {isSafeInvoiceUrl(payment.invoice_url) ? (
                    <a
                      href={payment.invoice_url}
                      target='_blank'
                      rel='noreferrer'
                      className='font-medium text-primary underline underline-offset-4'
                    >
                      {t('pages.payments.openInvoice')}
                    </a>
                  ) : (
                    '—'
                  )}
                </TableCell>
                <TableCell className='px-4'>
                  <span
                    title={
                      canInitiateRefund(payment) ? undefined : t('pages.payments.refundUnavailable')
                    }
                  >
                    <Button
                      type='button'
                      variant='secondary'
                      size='sm'
                      disabled={!canInitiateRefund(payment)}
                      onClick={() => setRefundPayment(payment)}
                    >
                      {t('pages.payments.initiateRefund')}
                    </Button>
                  </span>
                </TableCell>
                <TableCell className='px-4'>
                  <Button
                    type='button'
                    variant='ghost'
                    size='icon-sm'
                    aria-label={t('pages.payments.sharePayment')}
                    onClick={() => setSharePayment(payment)}
                  >
                    <Icons.share />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className='flex flex-wrap items-center justify-between gap-3 pt-1 text-sm'>
        <label className='flex items-center gap-2 text-muted-foreground'>
          {t('pages.payments.rowsPerPage')}
          <select
            value={pageSize}
            onChange={(event) => {
              setPageSize(Number(event.target.value));
              setPage(1);
            }}
            className='h-9 rounded-md border bg-background px-2 text-foreground'
          >
            {[10, 25, 50, 100].map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
        <div className='flex items-center gap-2'>
          <span className='mr-1 text-muted-foreground'>
            {t('pages.customers.viewingPayments', { from: rangeStart, to: rangeEnd })}
          </span>
          <button
            type='button'
            aria-label={t('pages.payments.previousPage')}
            disabled={page === 1 || isFetching}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            className='inline-flex size-9 items-center justify-center rounded-md border hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40'
          >
            <Icons.chevronLeft className='size-4' />
          </button>
          <button
            type='button'
            aria-label={t('pages.payments.nextPage')}
            disabled={!data?.has_more || isFetching}
            onClick={() => setPage((current) => current + 1)}
            className='inline-flex size-9 items-center justify-center rounded-md border hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40'
          >
            <Icons.chevronRight className='size-4' />
          </button>
        </div>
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
    </section>
  );
}
