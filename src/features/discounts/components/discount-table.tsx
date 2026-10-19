'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useSuspenseQuery } from '@tanstack/react-query';
import { parseAsInteger, parseAsString, useQueryStates } from 'nuqs';
import { discountsQueryOptions } from '../api/queries';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useI18n } from '@/i18n/provider';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Badge } from '@/components/ui/badge';
import { Icons } from '@/components/icons';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';

function formatDate(value: string | null | undefined, fallback: string) {
  return value ? new Date(value).toLocaleDateString() : fallback;
}

export function DiscountTable() {
  const { t } = useI18n();
  const [params, setParams] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    perPage: parseAsInteger.withDefault(10),
    search: parseAsString,
    status: parseAsString
  });
  const [visibleCodeId, setVisibleCodeId] = useState(true);
  const { data } = useSuspenseQuery(
    discountsQueryOptions({
      page: params.page,
      limit: params.perPage,
      search: params.search ?? undefined,
      status: params.status ?? undefined
    })
  );
  const pageCount = Math.max(1, Math.ceil(data.total / params.perPage));

  return (
    <div className='space-y-5'>
      <div className='grid gap-4 md:grid-cols-3'>
        {[
          [t('pages.discounts.active'), data.active_total],
          [t('pages.discounts.expired'), data.expired_total],
          [t('pages.discounts.redeemed'), data.redeemed_total]
        ].map(([label, value]) => (
          <div key={String(label)} className='rounded-xl border bg-card p-6 shadow-sm'>
            <div className='text-sm text-muted-foreground'>{label}</div>
            <div className='mt-3 text-3xl font-semibold tracking-tight'>{value}</div>
          </div>
        ))}
      </div>
      <div className='flex items-center justify-between gap-3'>
        <Popover>
          <PopoverTrigger
            render={
              <Button variant='outline'>
                <Icons.settings className='mr-2 size-4' />
                {t('pages.discounts.editColumns')}
              </Button>
            }
          />
          <PopoverContent align='start' className='w-56'>
            <label className='flex items-center gap-2 text-sm'>
              <input
                type='checkbox'
                aria-label={t('pages.discounts.showCodeId')}
                checked={visibleCodeId}
                onChange={(event) => setVisibleCodeId(event.target.checked)}
              />
              {t('pages.discounts.discountCodeId')}
            </label>
          </PopoverContent>
        </Popover>
        <div className='flex gap-2'>
          <Popover>
            <PopoverTrigger
              render={
                <Button variant='outline'>
                  <Icons.adjustments className='mr-2 size-4' />
                  {t('pages.discounts.filters')}
                </Button>
              }
            />
            <PopoverContent align='end' className='w-56 space-y-3'>
              <label className='grid gap-1 text-sm font-medium'>
                {t('pages.discounts.status')}
                <select
                  className='h-9 rounded-md border bg-background px-2 font-normal'
                  value={params.status ?? ''}
                  onChange={(event) =>
                    void setParams({ status: event.target.value || null, page: 1 })
                  }
                >
                  <option value=''>{t('pages.discounts.allStatuses')}</option>
                  <option value='active'>{t('pages.discounts.activeStatus')}</option>
                  <option value='expired'>{t('pages.discounts.expiredStatus')}</option>
                </select>
              </label>
              <Button
                variant='ghost'
                size='sm'
                onClick={() => void setParams({ status: null, page: 1 })}
              >
                {t('pages.discounts.clearFilters')}
              </Button>
            </PopoverContent>
          </Popover>
          <Link href='/dashboard/sales/discounts/new' className={cn(buttonVariants(), 'gap-2')}>
            <Icons.add className='mr-2 size-4' />
            {t('pages.discounts.newCode')}
          </Link>
        </div>
      </div>
      <div className='overflow-x-auto rounded-lg border'>
        <Table className='min-w-[1050px]'>
          <TableHeader className='bg-muted/60'>
            <TableRow>
              {[
                t('pages.discounts.name'),
                t('pages.discounts.code'),
                t('pages.discounts.status'),
                t('pages.discounts.value'),
                t('pages.discounts.uses'),
                t('pages.discounts.subscriptionCycles'),
                t('pages.discounts.expiresAt'),
                ...(visibleCodeId ? [t('pages.discounts.discountCodeId')] : []),
                t('pages.discounts.actions')
              ].map((label) => (
                <TableHead key={label}>{label}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={visibleCodeId ? 9 : 8}
                  className='h-28 text-center text-muted-foreground'
                >
                  {t('pages.discounts.noResults')}
                </TableCell>
              </TableRow>
            ) : (
              data.items.map((discount) => (
                <TableRow key={discount.id}>
                  <TableCell className='font-medium'>{discount.name}</TableCell>
                  <TableCell className='max-w-36 truncate font-medium'>{discount.code}</TableCell>
                  <TableCell>
                    <Badge variant='outline' className='border-emerald-300 text-emerald-700'>
                      {discount.status === 'expired'
                        ? t('pages.discounts.expiredStatus')
                        : t('pages.discounts.activeStatus')}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className='font-medium'>
                      {discount.discount_type === 'percentage'
                        ? `${discount.amount_bps / 100}%`
                        : `${(discount.amount_bps / 100).toFixed(2)} ${discount.currency ?? ''}`}
                    </div>
                    <div className='text-xs text-muted-foreground capitalize'>
                      {discount.discount_type === 'percentage'
                        ? t('pages.discounts.percentage')
                        : t('pages.discounts.flat')}
                    </div>
                  </TableCell>
                  <TableCell>{discount.times_used}</TableCell>
                  <TableCell>{discount.subscription_cycles ?? '–'}</TableCell>
                  <TableCell>
                    {formatDate(discount.ends_at, t('pages.discounts.notAvailable'))}
                  </TableCell>
                  {visibleCodeId && (
                    <TableCell className='max-w-56 truncate text-xs text-muted-foreground'>
                      {discount.public_id ?? discount.id}
                    </TableCell>
                  )}
                  <TableCell>
                    <Link
                      href={`/dashboard/sales/discounts/${discount.id}`}
                      className={buttonVariants({ variant: 'ghost', size: 'icon' })}
                      aria-label={t('pages.discounts.editAria')}
                    >
                      <Icons.edit className='size-4' />
                    </Link>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <div className='flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground'>
        <label className='flex items-center gap-2'>
          {t('pages.discounts.rowsPerPage')}{' '}
          <select
            className='h-8 rounded-md border bg-background px-2'
            value={params.perPage}
            onChange={(event) => void setParams({ perPage: Number(event.target.value), page: 1 })}
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
        </label>
        <div className='flex items-center gap-2'>
          {t('pages.discounts.viewing')}{' '}
          {data.total === 0 ? 0 : (params.page - 1) * params.perPage + 1} -{' '}
          {Math.min(params.page * params.perPage, data.total)} {t('pages.discounts.of')}{' '}
          {data.total}
          <Button
            variant='outline'
            size='icon'
            disabled={params.page <= 1}
            onClick={() => void setParams({ page: params.page - 1 })}
          >
            <Icons.chevronLeft className='size-4' />
          </Button>
          <Button
            variant='outline'
            size='icon'
            disabled={params.page >= pageCount}
            onClick={() => void setParams({ page: params.page + 1 })}
          >
            <Icons.chevronRight className='size-4' />
          </Button>
        </div>
      </div>
    </div>
  );
}

export function DiscountTableSkeleton() {
  return (
    <div className='space-y-4'>
      <div className='flex justify-between'>
        <Skeleton className='h-9 w-28' />
        <Skeleton className='h-9 w-56' />
      </div>
      <div className='overflow-hidden rounded-lg border'>
        <Table>
          <TableHeader>
            <TableRow>
              {Array.from({ length: 9 }, (_, index) => (
                <TableHead key={index}>
                  <Skeleton className='h-4 w-20' />
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: 5 }, (_, row) => (
              <TableRow key={row}>
                {Array.from({ length: 9 }, (_, cell) => (
                  <TableCell key={cell}>
                    <Skeleton className='h-4 w-20' />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
