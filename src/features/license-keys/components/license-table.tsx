'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSuspenseQuery } from '@tanstack/react-query';
import { parseAsInteger, parseAsString, useQueryStates } from 'nuqs';
import type { ColumnDef, Table } from '@tanstack/react-table';
import { DataTable } from '@/components/ui/table/data-table';
import { DataTableViewOptions } from '@/components/ui/table/data-table-view-options';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Icons } from '@/components/icons';
import { useDataTable } from '@/hooks/use-data-table';
import { normalizePageSize } from '@/lib/pagination';
import { useI18n } from '@/i18n/provider';
import { licensesQueryOptions } from '../api/queries';
import type { LicenseKey } from '../api/types';
import { LicenseCreateSheet } from './license-create-sheet';

function getColumns(t: (key: string) => string, locale: string): ColumnDef<LicenseKey>[] {
  return [
    {
      accessorKey: 'status',
      header: t('pages.licenseKeysPage.status'),
      cell: ({ row }) => (
        <span
          className={
            row.original.status === 'active'
              ? 'rounded border border-green-200 bg-green-50 px-2 py-0.5 text-xs text-green-700 dark:border-green-900 dark:bg-green-950 dark:text-green-300'
              : 'rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs text-amber-700 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300'
          }
        >
          {t(`pages.licenseKeysPage.${row.original.status}`)}
        </span>
      )
    },
    {
      accessorKey: 'product_id',
      header: t('pages.licenseKeysPage.productId'),
      cell: ({ row }) => (
        <Link
          className='font-mono text-xs hover:underline'
          href={`/dashboard/product/${row.original.product_id}`}
        >
          {row.original.product_id}
        </Link>
      )
    },
    {
      accessorKey: 'product_type',
      header: t('pages.licenseKeysPage.productType'),
      cell: ({ row }) => (
        <span className='rounded border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs text-blue-700 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-300'>
          {['one_time', 'subscription', 'usage'].includes(row.original.product_type)
            ? t(
                `pages.licenseKeysPage.${row.original.product_type === 'one_time' ? 'oneTime' : row.original.product_type}`
              )
            : row.original.product_type}
        </span>
      )
    },
    {
      accessorKey: 'id',
      header: t('pages.licenseKeysPage.licenseId'),
      cell: ({ row }) => (
        <Link
          className='font-mono text-xs hover:underline'
          href={`/dashboard/sales/license-keys/${row.original.id}`}
        >
          {row.original.id}
        </Link>
      )
    },
    {
      accessorKey: 'customer_id',
      header: t('pages.licenseKeysPage.customerId'),
      cell: ({ row }) => <span className='font-mono text-xs'>{row.original.customer_id}</span>
    },
    {
      accessorKey: 'expires_at',
      header: t('pages.licenseKeysPage.expiry'),
      cell: ({ row }) =>
        row.original.expires_at
          ? new Date(row.original.expires_at).toLocaleDateString(locale)
          : t('pages.licenseKeysPage.neverExpires')
    }
  ];
}

function LicenseToolbar({ table, onCreate }: { table: Table<LicenseKey>; onCreate: () => void }) {
  const { t } = useI18n();
  const [params, setParams] = useQueryStates(
    {
      page: parseAsInteger.withDefault(1),
      status: parseAsString,
      createdAtFrom: parseAsString,
      createdAtTo: parseAsString
    },
    { shallow: true }
  );
  return (
    <div className='flex flex-wrap items-center justify-between gap-2'>
      <DataTableViewOptions
        table={table}
        label={t('pages.licenseKeysPage.editColumns')}
        searchPlaceholder={t('pages.licenseKeysPage.searchColumns')}
        emptyMessage={t('pages.licenseKeysPage.noColumns')}
      />
      <div className='flex flex-wrap gap-2'>
        <Popover>
          <PopoverTrigger
            render={
              <Button variant='outline' size='sm'>
                <Icons.adjustments /> {t('pages.licenseKeysPage.filters')}
              </Button>
            }
          />
          <PopoverContent align='end' className='space-y-3'>
            <p className='text-sm font-medium'>{t('pages.licenseKeysPage.status')}</p>
            <Select
              value={params.status ?? 'all'}
              onValueChange={(value) =>
                void setParams({ status: value === 'all' ? null : value, page: 1 })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='all'>{t('pages.licenseKeysPage.allStatuses')}</SelectItem>
                <SelectItem value='active'>{t('pages.licenseKeysPage.active')}</SelectItem>
                <SelectItem value='disabled'>{t('pages.licenseKeysPage.disabled')}</SelectItem>
                <SelectItem value='expired'>{t('pages.licenseKeysPage.expired')}</SelectItem>
              </SelectContent>
            </Select>
          </PopoverContent>
        </Popover>
        <Popover>
          <PopoverTrigger
            render={
              <Button variant='outline' size='sm'>
                <Icons.calendar /> {t('pages.licenseKeysPage.selectDateRange')}
              </Button>
            }
          />
          <PopoverContent align='end' className='w-72 space-y-3'>
            <p className='text-sm font-medium'>{t('pages.licenseKeysPage.createdDate')}</p>
            <div className='grid grid-cols-2 gap-2'>
              <Input
                type='date'
                aria-label={t('pages.licenseKeysPage.createdFrom')}
                value={params.createdAtFrom?.slice(0, 10) ?? ''}
                onChange={(event) =>
                  void setParams({
                    createdAtFrom: event.target.value ? `${event.target.value}T00:00:00Z` : null,
                    page: 1
                  })
                }
              />
              <Input
                type='date'
                aria-label={t('pages.licenseKeysPage.createdTo')}
                value={params.createdAtTo?.slice(0, 10) ?? ''}
                onChange={(event) =>
                  void setParams({
                    createdAtTo: event.target.value ? `${event.target.value}T23:59:59Z` : null,
                    page: 1
                  })
                }
              />
            </div>
            <Button
              size='sm'
              variant='outline'
              onClick={() => void setParams({ createdAtFrom: null, createdAtTo: null, page: 1 })}
            >
              {t('pages.licenseKeysPage.reset')}
            </Button>
          </PopoverContent>
        </Popover>
        <Button size='sm' onClick={onCreate}>
          {t('pages.licenseKeysPage.newKey')}
        </Button>
      </div>
    </div>
  );
}

export function LicenseTable() {
  const { t, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const [params] = useQueryStates(
    {
      page: parseAsInteger.withDefault(1),
      perPage: parseAsInteger.withDefault(10),
      status: parseAsString,
      createdAtFrom: parseAsString,
      createdAtTo: parseAsString
    },
    { shallow: true }
  );
  const [pageCursors, setPageCursors] = useState<Record<string, string>>({});
  const [totals, setTotals] = useState<Record<string, number>>({});
  const filterSignature = JSON.stringify({
    perPage: params.perPage,
    status: params.status,
    createdAtFrom: params.createdAtFrom,
    createdAtTo: params.createdAtTo
  });
  const filters = {
    page: params.page,
    limit: normalizePageSize(params.perPage),
    ...(params.status && { status: params.status }),
    ...(params.createdAtFrom && { createdAtFrom: params.createdAtFrom }),
    ...(params.createdAtTo && { createdAtTo: params.createdAtTo }),
    ...(params.page > 1 && pageCursors[`${filterSignature}:${params.page}`]
      ? { before: pageCursors[`${filterSignature}:${params.page}`] }
      : {})
  };
  const { data } = useSuspenseQuery(licensesQueryOptions(filters));
  const total = data.total >= 0 ? data.total : (totals[filterSignature] ?? 0);
  useEffect(() => {
    if (!data.next_cursor) return;
    const key = `${filterSignature}:${params.page + 1}`;
    setPageCursors((current) =>
      current[key] === data.next_cursor ? current : { ...current, [key]: data.next_cursor! }
    );
  }, [data.next_cursor, filterSignature, params.page]);
  useEffect(() => {
    if (data.total < 0) return;
    setTotals((current) =>
      current[filterSignature] === data.total
        ? current
        : { ...current, [filterSignature]: data.total }
    );
  }, [data.total, filterSignature]);
  const { table } = useDataTable({
    data: data.items,
    columns: getColumns(t, locale === 'tr' ? 'tr-TR' : 'en-US'),
    pageCount: Math.max(1, Math.ceil(total / filters.limit)),
    shallow: true
  });
  if (total === 0 && !params.status && !params.createdAtFrom && !params.createdAtTo) {
    return (
      <>
        <div className='flex min-h-[55vh] flex-col items-center justify-center gap-2 text-center'>
          <div className='bg-muted mb-3 rounded-full p-4'>
            <Icons.key className='size-5' />
          </div>
          <p className='font-medium'>{t('pages.licenseKeysPage.noKeys')}</p>
          <p className='text-muted-foreground text-sm'>
            {t('pages.licenseKeysPage.noKeysDescription')}
          </p>
          <Button variant='secondary' size='sm' className='mt-3' onClick={() => setOpen(true)}>
            {t('pages.licenseKeysPage.newKey')}
          </Button>
        </div>
        <LicenseCreateSheet open={open} onOpenChange={setOpen} />
      </>
    );
  }
  return (
    <>
      <DataTable
        table={table}
        fitContent
        emptyMessage={t('pages.licenseKeysPage.noKeysFound')}
        paginationLabels={{
          rowsPerPage: t('pages.licenseKeysPage.rowsPerPage'),
          page: t('pages.licenseKeysPage.page'),
          total: (count) => t('pages.licenseKeysPage.totalRows', { count }),
          selected: (count) => t('pages.licenseKeysPage.selectedRows', { count })
        }}
      >
        <LicenseToolbar table={table} onCreate={() => setOpen(true)} />
      </DataTable>
      <LicenseCreateSheet open={open} onOpenChange={setOpen} />
    </>
  );
}
