'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { useI18n } from '@/i18n/provider';
import {
  adjustCustomerWallet,
  getCustomerWallets,
  type CustomerWalletEntry
} from '../api/wallets-service';

function currencyDigits(currency: string) {
  try {
    return (
      new Intl.NumberFormat('en-US', { style: 'currency', currency }).resolvedOptions()
        .maximumFractionDigits ?? 2
    );
  } catch {
    return 2;
  }
}

function money(amount: number, currency: string, locale: string) {
  const digits = currencyDigits(currency);
  return new Intl.NumberFormat(locale === 'tr' ? 'tr-TR' : 'en-US', {
    style: 'currency',
    currency
  }).format(amount / 10 ** digits);
}

function eventLabel(value: string) {
  return value.replaceAll('_', ' ');
}

export function CustomerWallets({ customerId }: { customerId: string }) {
  const { locale, t } = useI18n();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [currency, setCurrency] = useState('');
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [entryType, setEntryType] = useState<'credit' | 'debit'>('credit');
  const [adjustCurrency, setAdjustCurrency] = useState('USD');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { data, isFetching, isError, refetch } = useQuery({
    queryKey: ['customers', customerId, 'wallets', page, pageSize, currency],
    queryFn: () => getCustomerWallets(customerId, page, pageSize, currency)
  });
  const currencies = useMemo(
    () => [...new Set((data?.wallets ?? []).map((wallet) => wallet.currency))].toSorted(),
    [data?.wallets]
  );
  const items = data?.items ?? [];
  const rangeStart = items.length ? (page - 1) * pageSize + 1 : 0;
  const rangeEnd = items.length ? rangeStart + items.length - 1 : 0;

  async function submitAdjustment() {
    const numericAmount = Number(amount);
    const normalizedCurrency = adjustCurrency.trim().toUpperCase();
    if (
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0 ||
      !/^[A-Z]{3}$/.test(normalizedCurrency)
    ) {
      toast.error(t('pages.customers.walletInvalidAdjustment'));
      return;
    }
    setSubmitting(true);
    try {
      await adjustCustomerWallet(customerId, {
        amount: Math.round(numericAmount * 10 ** currencyDigits(normalizedCurrency)),
        currency: normalizedCurrency,
        entry_type: entryType,
        reason: reason.trim(),
        idempotency_key: crypto.randomUUID()
      });
      toast.success(t('pages.customers.walletAdjustmentApplied'));
      setAdjustOpen(false);
      setAmount('');
      setReason('');
      await refetch();
    } catch {
      toast.error(t('pages.customers.walletAdjustmentFailed'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className='min-w-0 space-y-5 pt-1'>
      <div className='flex min-h-28 items-center justify-center rounded-lg border bg-card'>
        <div className='text-center'>
          <p className='text-2xl font-semibold tabular-nums'>
            {money(data?.total_balance_usd ?? 0, 'USD', locale)}
          </p>
          <p className='text-xs text-muted-foreground'>{t('pages.customers.totalBalance')}</p>
        </div>
      </div>

      <div className='flex flex-wrap items-center justify-between gap-3'>
        <Popover open={currencyOpen} onOpenChange={setCurrencyOpen}>
          <PopoverTrigger
            render={
              <Button type='button' variant='secondary'>
                <Icons.adjustments />
                {currency || t('pages.customers.currencies')}
              </Button>
            }
          />
          <PopoverContent align='start' className='w-52 p-2'>
            <button
              type='button'
              className='flex w-full items-center justify-between rounded-md px-2 py-2 text-left text-sm hover:bg-muted'
              onClick={() => {
                setCurrency('');
                setPage(1);
                setCurrencyOpen(false);
              }}
            >
              {t('pages.customers.allCurrencies')}
              {!currency ? <Icons.check className='size-4' /> : null}
            </button>
            {currencies.map((item) => (
              <button
                key={item}
                type='button'
                className='flex w-full items-center justify-between rounded-md px-2 py-2 text-left text-sm hover:bg-muted'
                onClick={() => {
                  setCurrency(item);
                  setPage(1);
                  setCurrencyOpen(false);
                }}
              >
                {item}
                {currency === item ? <Icons.check className='size-4' /> : null}
              </button>
            ))}
          </PopoverContent>
        </Popover>
        <Button
          type='button'
          variant='secondary'
          disabled={!data?.customer_linked || isFetching}
          onClick={() => setAdjustOpen(true)}
        >
          <Icons.sales />
          {t('pages.customers.applyCreditDebit')}
        </Button>
      </div>

      <div className='overflow-hidden rounded-lg border bg-card'>
        <Table className='min-w-[1050px] table-fixed'>
          <TableHeader className='bg-muted/60 text-muted-foreground'>
            <TableRow className='hover:bg-transparent'>
              {[
                ['date', 'w-40'],
                ['entryId', 'w-48'],
                ['referenceId', 'w-48'],
                ['eventType', 'w-40'],
                ['amount', 'w-36'],
                ['beforeBalance', 'w-40'],
                ['afterBalance', 'w-40'],
                ['reason', 'w-52']
              ].map(([label, width]) => (
                <TableHead key={label} className={`${width} px-4 text-xs`}>
                  {t(`pages.customers.${label}`)}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isFetching && !data ? (
              <TableRow>
                <TableCell colSpan={8} className='h-16 text-center text-muted-foreground'>
                  {t('common.loading')}
                </TableCell>
              </TableRow>
            ) : isError ? (
              <TableRow>
                <TableCell colSpan={8} className='h-24 text-center'>
                  {t('pages.customers.walletsLoadError')}{' '}
                  <Button size='sm' variant='outline' onClick={() => void refetch()}>
                    {t('pages.payments.retry')}
                  </Button>
                </TableCell>
              </TableRow>
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className='h-16 text-center text-muted-foreground'>
                  {t('pages.customers.noWalletEntries')}
                </TableCell>
              </TableRow>
            ) : (
              items.map((entry: CustomerWalletEntry) => (
                <TableRow key={entry.id}>
                  <TableCell className='h-14 px-4 whitespace-nowrap'>
                    {new Date(entry.created_at).toLocaleString(locale === 'tr' ? 'tr-TR' : 'en-GB')}
                  </TableCell>
                  <TableCell className='px-4 font-mono text-xs'>{entry.id}</TableCell>
                  <TableCell className='px-4 font-mono text-xs'>
                    {entry.reference_object_id || '—'}
                  </TableCell>
                  <TableCell className='px-4 capitalize'>{eventLabel(entry.event_type)}</TableCell>
                  <TableCell className='px-4 font-medium'>
                    {entry.is_credit ? '+' : '-'}
                    {money(Math.abs(entry.amount), entry.currency, locale)}
                  </TableCell>
                  <TableCell className='px-4'>
                    {money(entry.before_balance, entry.currency, locale)}
                  </TableCell>
                  <TableCell className='px-4'>
                    {money(entry.after_balance, entry.currency, locale)}
                  </TableCell>
                  <TableCell className='px-4'>{entry.reason || '—'}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className='flex flex-wrap items-center justify-between gap-3 text-sm'>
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
              <option key={size}>{size}</option>
            ))}
          </select>
        </label>
        <div className='flex items-center gap-2'>
          <span className='mr-1 text-muted-foreground'>
            {t('pages.customers.viewingPayments', { from: rangeStart, to: rangeEnd })}
          </span>
          <Button
            type='button'
            variant='outline'
            size='icon'
            aria-label={t('pages.payments.previousPage')}
            disabled={page === 1 || isFetching}
            onClick={() => setPage((value) => Math.max(1, value - 1))}
          >
            <Icons.chevronLeft />
          </Button>
          <Button
            type='button'
            variant='outline'
            size='icon'
            aria-label={t('pages.payments.nextPage')}
            disabled={!data?.has_more || isFetching}
            onClick={() => setPage((value) => value + 1)}
          >
            <Icons.chevronRight />
          </Button>
        </div>
      </div>

      <Dialog open={adjustOpen} onOpenChange={setAdjustOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('pages.customers.applyCreditDebit')}</DialogTitle>
            <DialogDescription>
              {t('pages.customers.walletAdjustmentDescription')}
            </DialogDescription>
          </DialogHeader>
          <div className='space-y-4'>
            <label className='grid gap-2 text-sm font-medium'>
              {t('pages.customers.adjustmentType')}
              <select
                value={entryType}
                onChange={(event) => setEntryType(event.target.value as 'credit' | 'debit')}
                className='h-10 rounded-md border bg-background px-3 font-normal'
              >
                <option value='credit'>{t('pages.customers.creditWallet')}</option>
                <option value='debit'>{t('pages.customers.debitWallet')}</option>
              </select>
            </label>
            <div className='grid grid-cols-[1fr_6rem] gap-3'>
              <label className='grid gap-2 text-sm font-medium'>
                {t('pages.payments.amount')}
                <input
                  aria-label={t('pages.payments.amount')}
                  value={amount}
                  inputMode='decimal'
                  onChange={(event) => setAmount(event.target.value)}
                  className='h-10 rounded-md border bg-background px-3 font-normal'
                />
              </label>
              <label className='grid gap-2 text-sm font-medium'>
                {t('pages.payments.currency')}
                <input
                  aria-label={t('pages.payments.currency')}
                  value={adjustCurrency}
                  maxLength={3}
                  onChange={(event) => setAdjustCurrency(event.target.value.toUpperCase())}
                  className='h-10 rounded-md border bg-background px-3 font-normal uppercase'
                />
              </label>
            </div>
            <label className='grid gap-2 text-sm font-medium'>
              {t('pages.customers.reason')}
              <textarea
                aria-label={t('pages.customers.reason')}
                value={reason}
                maxLength={500}
                onChange={(event) => setReason(event.target.value)}
                className='min-h-20 resize-y rounded-md border bg-background px-3 py-2 font-normal'
              />
            </label>
          </div>
          <DialogFooter>
            <Button type='button' variant='outline' onClick={() => setAdjustOpen(false)}>
              {t('pages.payments.cancel')}
            </Button>
            <Button type='button' disabled={submitting} onClick={() => void submitAdjustment()}>
              {submitting
                ? t('pages.customers.applyingAdjustment')
                : t('pages.customers.applyAdjustment')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
