'use client';

import Link from 'next/link';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { useI18n } from '@/i18n/provider';
import { cn } from '@/lib/utils';
import type { PaymentDetail } from '../api/types';
import { getPaymentFailureDetails } from './payment-failure-presentation';
import { PaymentMethodMark } from './payment-method-mark';
import {
  formatPaymentDate,
  formatPaymentMoney,
  formatPaymentStatus,
  PaymentStatusBadge
} from './payment-presentation';

function displayCountry(country: string, locale: string, fallback: string) {
  if (!country) return fallback;
  try {
    return (
      new Intl.DisplayNames([locale === 'tr' ? 'tr-TR' : 'en-GB'], { type: 'region' }).of(
        country
      ) ?? country
    );
  } catch {
    return country;
  }
}

function DetailField({
  label,
  value,
  copyValue,
  onCopy
}: {
  label: string;
  value: string;
  copyValue?: string;
  onCopy: (value: string) => void;
}) {
  return (
    <div className='min-w-0 space-y-1'>
      <p className='text-xs text-muted-foreground'>{label}</p>
      <div className='flex min-w-0 items-center gap-1'>
        <p className='min-w-0 truncate text-sm font-medium' title={value}>
          {value}
        </p>
        {copyValue && (
          <button
            type='button'
            className='shrink-0 rounded p-1 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
            aria-label={`${label}: ${copyValue}`}
            onClick={() => onCopy(copyValue)}
          >
            <Icons.copy className='size-3.5' />
          </button>
        )}
      </div>
    </div>
  );
}

function SideSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className='border-t px-5 py-5 first:border-t-0'>
      <h2 className='mb-5 text-sm font-semibold'>{title}</h2>
      {children}
    </section>
  );
}

type ActivityTone = 'success' | 'warning' | 'error' | 'neutral';

function ActivityItem({
  title,
  description,
  timestamp,
  tone
}: {
  title: string;
  description: string;
  timestamp: string;
  tone: ActivityTone;
}) {
  const Icon =
    tone === 'success'
      ? Icons.circleCheck
      : tone === 'warning'
        ? Icons.clock
        : tone === 'error'
          ? Icons.circleX
          : Icons.creditCard;
  const iconClass =
    tone === 'success'
      ? 'text-emerald-600 dark:text-emerald-400'
      : tone === 'warning'
        ? 'text-amber-600 dark:text-amber-400'
        : tone === 'error'
          ? 'text-destructive'
          : 'text-primary';

  return (
    <li className='relative pl-8 last:pb-0'>
      <span
        className={cn(
          'absolute -left-2 top-0.5 grid size-4 place-items-center rounded-full bg-background ring-1 ring-border',
          iconClass
        )}
      >
        <Icon className='size-3' aria-hidden='true' />
      </span>
      <div className='flex flex-wrap items-start justify-between gap-x-5 gap-y-1'>
        <div>
          <p className='text-sm font-medium'>{title}</p>
          <p className='mt-1 text-sm text-muted-foreground'>{description}</p>
        </div>
        <time className='shrink-0 text-xs text-muted-foreground'>{timestamp}</time>
      </div>
    </li>
  );
}

export function PaymentDetailView({ payment, backTo }: { payment: PaymentDetail; backTo: string }) {
  const { locale, t } = useI18n();
  const status = payment.status.toLowerCase();
  const isFailed = status === 'failed';
  const isSucceeded = status === 'succeeded';
  const requiresCustomerAction = status === 'requires_customer_action';
  const isSubscription = payment.is_subscription;
  const isCardPayment = Boolean(
    payment.card_network || payment.card_last_four || payment.card_type
  );
  const notAvailable = t('pages.payments.notAvailable');
  const invoiceURL = payment.invoice_url.startsWith('https://') ? payment.invoice_url : '';
  const statusTimestamp = payment.updated_at || payment.created_at;
  const failureDetails = getPaymentFailureDetails(payment.error_code, t);
  const hasAuthenticationFailure = /authentication|authenticate/i.test(
    `${payment.error_code} ${payment.error_message}`
  );

  const activity = [
    ...(isSucceeded
      ? [
          {
            title: t('pages.payments.paymentSucceeded'),
            description: t('pages.payments.paymentSucceededDescription'),
            timestamp: statusTimestamp,
            tone: 'success' as const
          }
        ]
      : []),
    ...(isFailed
      ? [
          {
            title: t('pages.payments.paymentFailed'),
            description:
              failureDetails?.description ||
              payment.error_message ||
              t('pages.payments.paymentFailedDescription'),
            timestamp: statusTimestamp,
            tone: 'error' as const
          },
          ...(hasAuthenticationFailure
            ? [
                {
                  title: t('pages.payments.waitingForAuthentication'),
                  description: t('pages.payments.waitingForAuthenticationDescription'),
                  timestamp: payment.created_at,
                  tone: 'warning' as const
                }
              ]
            : [])
        ]
      : []),
    ...(requiresCustomerAction
      ? [
          {
            title: t('pages.payments.waitingForAuthentication'),
            description: t('pages.payments.waitingForAuthenticationDescription'),
            timestamp: statusTimestamp,
            tone: 'warning' as const
          }
        ]
      : []),
    ...(!isSucceeded && !isFailed && !requiresCustomerAction
      ? [
          {
            title: t('pages.payments.statusUpdated'),
            description: formatPaymentStatus(payment.status, t),
            timestamp: statusTimestamp,
            tone: 'neutral' as const
          }
        ]
      : []),
    ...(!requiresCustomerAction
      ? [
          {
            title: t('pages.payments.initiated'),
            description: t('pages.payments.initiatedDescription'),
            timestamp: payment.created_at,
            tone: 'neutral' as const
          }
        ]
      : [])
  ];

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(t('pages.payments.copied'));
    } catch {
      toast.error(t('pages.payments.copyFailed'));
    }
  };

  return (
    <div className='mx-auto w-full max-w-7xl space-y-5'>
      <div className='space-y-2'>
        <Link
          href={backTo}
          className='inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
        >
          <Icons.chevronLeft className='size-4' />
          {t('pages.payments.backToPayments')}
        </Link>
        <h1 className='break-words text-xl font-semibold tracking-tight'>
          {t('pages.payments.transactionDetails')} <span className='text-muted-foreground'>-</span>{' '}
          <span className='font-mono text-[0.95em]'>{payment.id}</span>
        </h1>
      </div>

      <div className='grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]'>
        <div className='space-y-5'>
          <section
            className={cn(
              'overflow-hidden rounded-xl border bg-card',
              isFailed && 'border-destructive/45'
            )}
          >
            <div className='flex flex-wrap items-start justify-between gap-4 p-5'>
              <div>
                <div className='flex flex-wrap items-center gap-2'>
                  <p className='text-3xl font-semibold tracking-tight'>
                    {formatPaymentMoney(payment.total_amount, payment.currency, locale)}
                  </p>
                  <PaymentStatusBadge status={payment.status} />
                </div>
                <p className='mt-2 text-sm text-muted-foreground'>
                  {t('pages.payments.chargedTo')}{' '}
                  <span className='font-medium text-foreground'>
                    {payment.customer_name || payment.customer_email || notAvailable}
                  </span>
                </p>
              </div>
              {invoiceURL && (
                <a
                  href={invoiceURL}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='inline-flex h-9 items-center gap-1.5 rounded-lg border bg-background px-3 text-sm font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                >
                  <Icons.download className='size-4' />
                  {t('pages.payments.invoice')}
                </a>
              )}
            </div>
            {isFailed && (payment.error_code || payment.error_message) && (
              <div className='border-t border-destructive/20 bg-destructive/[0.04] px-5 py-4 text-sm'>
                {payment.error_code && (
                  <p>
                    <span className='font-medium'>{t('pages.payments.errorCode')}:</span>{' '}
                    <span className='font-mono text-xs'>{payment.error_code}</span>
                  </p>
                )}
                {failureDetails ? (
                  <p className={payment.error_code ? 'mt-2 leading-6' : 'leading-6'}>
                    <span className='font-medium'>{t('pages.payments.errorMessage')}:</span>{' '}
                    <span>
                      {failureDetails.description} {failureDetails.recommendedAction}
                    </span>
                  </p>
                ) : payment.error_message ? (
                  <p className={payment.error_code ? 'mt-2' : ''}>
                    <span className='font-medium'>{t('pages.payments.errorMessage')}:</span>{' '}
                    {payment.error_message}
                  </p>
                ) : null}
              </div>
            )}
          </section>

          <section className='rounded-xl border bg-card p-5'>
            <h2 className='text-sm font-semibold'>{t('pages.payments.activityLog')}</h2>
            <p className='mt-1 text-sm text-muted-foreground'>
              {t('pages.payments.activityLogDescription')}
            </p>
            <ol className='mt-6 space-y-5 border-l border-border pl-0'>
              {activity.map((event, index) => (
                <ActivityItem
                  key={`${event.title}-${event.timestamp}-${index}`}
                  title={event.title}
                  description={event.description}
                  timestamp={formatPaymentDate(event.timestamp, locale)}
                  tone={event.tone}
                />
              ))}
            </ol>
          </section>

          {isSucceeded && (
            <section className='rounded-xl border bg-card p-5'>
              <h2 className='text-sm font-semibold'>{t('pages.payments.paymentBreakdown')}</h2>
              <p className='mt-1 text-sm text-muted-foreground'>
                {t('pages.payments.paymentBreakdownDescription')}
              </p>
              <dl className='mt-5 divide-y text-sm'>
                <div className='flex items-center justify-between py-3'>
                  <dt>{t('pages.payments.amount')}</dt>
                  <dd className='font-medium'>
                    {formatPaymentMoney(payment.total_amount, payment.currency, locale)}
                  </dd>
                </div>
                <div className='flex items-center justify-between py-3'>
                  <dt>{t('pages.payments.tax')}</dt>
                  <dd>{formatPaymentMoney(payment.tax, payment.currency, locale)}</dd>
                </div>
                <div className='flex items-center justify-between py-3'>
                  <dt>{t('pages.payments.settlementAmount')}</dt>
                  <dd className='font-medium'>
                    {formatPaymentMoney(
                      payment.settlement_amount,
                      payment.settlement_currency || payment.currency,
                      locale
                    )}
                  </dd>
                </div>
              </dl>
            </section>
          )}
        </div>

        <aside>
          <div className='overflow-hidden rounded-xl border bg-card'>
            <SideSection title={t('pages.payments.paymentDetails')}>
              <div className='grid grid-cols-2 gap-x-5 gap-y-5'>
                <DetailField
                  label={t('pages.payments.paymentId')}
                  value={payment.id}
                  copyValue={payment.id}
                  onCopy={copy}
                />
                <DetailField
                  label={t('pages.payments.paymentDate')}
                  value={formatPaymentDate(payment.created_at, locale)}
                  onCopy={copy}
                />
                <DetailField
                  label={t('pages.payments.paymentMethod')}
                  value={payment.payment_method || notAvailable}
                  onCopy={copy}
                />
                <DetailField
                  label={t('pages.payments.paymentType')}
                  value={
                    isSubscription ? t('pages.payments.subscription') : t('pages.payments.oneTime')
                  }
                  onCopy={copy}
                />
                <DetailField
                  label={t('pages.payments.settlementAmount')}
                  value={formatPaymentMoney(
                    payment.settlement_amount,
                    payment.settlement_currency || payment.currency,
                    locale
                  )}
                  onCopy={copy}
                />
                <DetailField
                  label={t('pages.payments.settlementTax')}
                  value={formatPaymentMoney(
                    payment.settlement_tax,
                    payment.settlement_currency || payment.currency,
                    locale
                  )}
                  onCopy={copy}
                />
              </div>
              <div className='mt-5 border-t pt-4'>
                <p className='text-xs text-muted-foreground'>
                  {t('pages.payments.paymentMethodType')}
                </p>
                <div className='mt-2 flex items-center gap-2 text-sm font-medium'>
                  <PaymentMethodMark
                    network={payment.card_network}
                    method={payment.payment_method_type || payment.payment_method}
                  />
                  {payment.payment_method_type || payment.payment_method || notAvailable}
                </div>
              </div>
            </SideSection>

            {isCardPayment && (
              <SideSection title={t('pages.payments.cardInformation')}>
                <div className='grid grid-cols-2 gap-x-5 gap-y-5'>
                  <div className='min-w-0 space-y-1'>
                    <p className='text-xs text-muted-foreground'>
                      {t('pages.payments.cardNetwork')}
                    </p>
                    <div className='flex items-center gap-2 text-sm font-medium'>
                      <PaymentMethodMark network={payment.card_network} method='card' />
                      <span className='truncate'>{payment.card_network || notAvailable}</span>
                    </div>
                  </div>
                  <DetailField
                    label={t('pages.payments.cardLastFour')}
                    value={payment.card_last_four ? `•••• ${payment.card_last_four}` : notAvailable}
                    onCopy={copy}
                  />
                  <DetailField
                    label={t('pages.payments.cardType')}
                    value={payment.card_type || notAvailable}
                    onCopy={copy}
                  />
                  <DetailField
                    label={t('pages.payments.cardIssuingCountry')}
                    value={displayCountry(payment.card_issuing_country, locale, notAvailable)}
                    onCopy={copy}
                  />
                </div>
              </SideSection>
            )}

            <SideSection title={t('pages.payments.customerDetails')}>
              <div className='grid grid-cols-2 gap-x-5 gap-y-5'>
                <DetailField
                  label={t('pages.payments.customerId')}
                  value={payment.customer_id || notAvailable}
                  copyValue={payment.customer_id}
                  onCopy={copy}
                />
                <DetailField
                  label={t('pages.payments.customerName')}
                  value={payment.customer_name || notAvailable}
                  onCopy={copy}
                />
                <DetailField
                  label={t('pages.payments.customerEmail')}
                  value={payment.customer_email || notAvailable}
                  onCopy={copy}
                />
              </div>
            </SideSection>

            {payment.line_items.length > 0 && (
              <SideSection title={t('pages.payments.productCart')}>
                <div className='space-y-4'>
                  {payment.line_items.map((item) => (
                    <div
                      key={item.id}
                      className='grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2'
                    >
                      <div className='min-w-0'>
                        <p className='truncate text-sm font-medium'>{item.name || item.id}</p>
                        {item.description && (
                          <p className='mt-1 text-xs text-muted-foreground'>{item.description}</p>
                        )}
                      </div>
                      <p className='text-sm font-medium'>
                        {formatPaymentMoney(item.amount, payment.currency, locale)}
                      </p>
                      <p className='text-xs text-muted-foreground'>
                        {t('pages.payments.refundable')}:{' '}
                        {formatPaymentMoney(item.refundable_amount, payment.currency, locale)}
                      </p>
                    </div>
                  ))}
                </div>
              </SideSection>
            )}

            <SideSection title={t('pages.payments.transactionReferences')}>
              <div className='grid grid-cols-2 gap-x-5 gap-y-5'>
                <DetailField
                  label={t('pages.payments.businessId')}
                  value={payment.business_id || notAvailable}
                  copyValue={payment.business_id}
                  onCopy={copy}
                />
                <DetailField
                  label={t('pages.payments.brandId')}
                  value={payment.brand_id || notAvailable}
                  copyValue={payment.brand_id}
                  onCopy={copy}
                />
                {payment.subscription_id && (
                  <DetailField
                    label={t('pages.payments.subscriptionId')}
                    value={payment.subscription_id}
                    copyValue={payment.subscription_id}
                    onCopy={copy}
                  />
                )}
              </div>
            </SideSection>
          </div>
        </aside>
      </div>
    </div>
  );
}
