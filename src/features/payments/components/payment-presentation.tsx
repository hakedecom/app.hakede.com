'use client';

import { useI18n } from '@/i18n/provider';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card';
import { cn } from '@/lib/utils';
import Link from 'next/link';

const PAYMENT_STATUS_TRANSLATION_KEYS: Record<string, string> = {
  succeeded: 'pages.payments.statuses.succeeded',
  failed: 'pages.payments.statuses.failed',
  cancelled: 'pages.payments.statuses.cancelled',
  processing: 'pages.payments.statuses.processing',
  requires_customer_action: 'pages.payments.statuses.requiresCustomerAction',
  requires_merchant_action: 'pages.payments.statuses.requiresMerchantAction',
  requires_payment_method: 'pages.payments.statuses.requiresPaymentMethod',
  requires_confirmation: 'pages.payments.statuses.requiresConfirmation',
  requires_capture: 'pages.payments.statuses.requiresCapture',
  partially_captured: 'pages.payments.statuses.partiallyCaptured',
  partially_captured_and_capturable: 'pages.payments.statuses.partiallyCapturedAndCapturable'
};

const PAYMENT_STATUS_DESCRIPTION_KEYS: Record<string, string> = {
  succeeded: 'pages.payments.statusDescriptions.succeeded',
  failed: 'pages.payments.statusDescriptions.failed',
  cancelled: 'pages.payments.statusDescriptions.cancelled',
  processing: 'pages.payments.statusDescriptions.processing',
  requires_customer_action: 'pages.payments.statusDescriptions.requiresCustomerAction',
  requires_merchant_action: 'pages.payments.statusDescriptions.requiresMerchantAction',
  requires_payment_method: 'pages.payments.statusDescriptions.requiresPaymentMethod',
  requires_confirmation: 'pages.payments.statusDescriptions.requiresConfirmation',
  requires_capture: 'pages.payments.statusDescriptions.requiresCapture',
  partially_captured: 'pages.payments.statusDescriptions.partiallyCaptured',
  partially_captured_and_capturable:
    'pages.payments.statusDescriptions.partiallyCapturedAndCapturable'
};

export function formatPaymentStatus(status: string, t: (key: string) => string) {
  const normalizedStatus = status.toLowerCase();
  const translationKey = PAYMENT_STATUS_TRANSLATION_KEYS[normalizedStatus];
  return translationKey ? t(translationKey) : status.replaceAll('_', ' ');
}

function formatPaymentStatusDescription(status: string, t: (key: string) => string) {
  const translationKey = PAYMENT_STATUS_DESCRIPTION_KEYS[status.toLowerCase()];
  return translationKey ? t(translationKey) : t('pages.payments.statusDescriptionFallback');
}

export function formatPaymentMoney(amount: number, currency: string, locale: string) {
  try {
    const formatter = new Intl.NumberFormat(locale === 'tr' ? 'tr-TR' : 'en-US', {
      style: 'currency',
      currency
    });
    const digits = formatter.resolvedOptions().maximumFractionDigits ?? 2;
    return formatter.format(amount / 10 ** digits);
  } catch {
    return `${amount} ${currency}`;
  }
}

export function formatPaymentDate(value: string, locale: string) {
  return new Date(value).toLocaleString(locale === 'tr' ? 'tr-TR' : 'en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short'
  });
}

export function PaymentStatusBadge({ status, href }: { status: string; href?: string }) {
  const { t } = useI18n();
  const tone =
    status === 'succeeded'
      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
      : status === 'failed' || status === 'cancelled'
        ? 'border-destructive/30 bg-destructive/10 text-destructive'
        : 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400';
  const label = formatPaymentStatus(status, t);
  const badge = (
    <span className={cn('inline-flex rounded-md border px-2 py-0.5 text-xs font-medium', tone)}>
      {label}
    </span>
  );
  const triggerClassName =
    'inline-flex cursor-help rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';

  return (
    <HoverCard delay={200} closeDelay={200}>
      <HoverCardTrigger
        render={
          href ? (
            <Link
              href={href}
              className={triggerClassName}
              aria-label={t('pages.payments.openPaymentStatusDetails', { status: label })}
              onClick={(event) => event.stopPropagation()}
              onKeyDown={(event) => event.stopPropagation()}
            />
          ) : (
            <button
              type='button'
              className={triggerClassName}
              aria-label={t('pages.payments.paymentStatusDescription', { status: label })}
            />
          )
        }
      >
        {badge}
      </HoverCardTrigger>
      <HoverCardContent side='top' align='start' sideOffset={8} className='w-72 space-y-2 p-3'>
        <p className='text-sm leading-5'>{formatPaymentStatusDescription(status, t)}</p>
        {href ? (
          <Link
            href={href}
            className='inline-flex rounded-sm text-sm font-medium text-primary underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => event.stopPropagation()}
          >
            {t('pages.payments.viewTransactionDetails')}
          </Link>
        ) : null}
      </HoverCardContent>
    </HoverCard>
  );
}
