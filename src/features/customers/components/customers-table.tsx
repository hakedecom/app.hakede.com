'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useSuspenseQuery } from '@tanstack/react-query';
import { parseAsInteger, parseAsString, useQueryStates } from 'nuqs';
import type { ColumnDef, Table } from '@tanstack/react-table';
import { DataTable } from '@/components/ui/table/data-table';
import { DataTableViewOptions } from '@/components/ui/table/data-table-view-options';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Icons } from '@/components/icons';
import { useI18n } from '@/i18n/provider';
import { normalizePageSize } from '@/lib/pagination';
import { useDataTable } from '@/hooks/use-data-table';
import { customersQueryOptions } from '../api/queries';
import type { Customer } from '../api/types';

function getColumns(t: (key: string) => string, locale: string): ColumnDef<Customer>[] {
  return [
    {
      accessorKey: 'name',
      header: t('pages.customers.customerName'),
      cell: ({ row }) => (
        <Link className='font-medium hover:underline' href={`/sales/customers/${row.original.id}`}>
          {row.original.name ?? '—'}
        </Link>
      )
    },
    {
      accessorKey: 'id',
      header: t('pages.customers.customerId'),
      cell: ({ row }) => (
        <Link
          className='font-mono text-xs hover:underline'
          href={`/sales/customers/${row.original.id}`}
        >
          {row.original.id}
        </Link>
      )
    },
    {
      accessorKey: 'email',
      header: t('pages.customers.email'),
      cell: ({ row }) => row.original.email ?? '—'
    },
    {
      accessorKey: 'phoneNumber',
      header: t('pages.customers.phoneNumber'),
      cell: ({ row }) => row.original.phoneNumber ?? '—'
    },
    {
      accessorKey: 'createdAt',
      header: t('pages.customers.createdAt'),
      cell: ({ row }) =>
        new Date(row.original.createdAt).toLocaleString(locale === 'tr' ? 'tr-TR' : 'en-GB', {
          dateStyle: 'medium',
          timeStyle: 'short'
        })
    },
    {
      id: 'invite',
      header: t('pages.customers.invite'),
      enableHiding: false,
      cell: () => (
        <Button variant='outline' size='sm'>
          {t('pages.customers.shareInvite')}
        </Button>
      )
    }
  ];
}

function CustomerToolbar({ table }: { table: Table<Customer> }) {
  const { t } = useI18n();
  const [params, setParams] = useQueryStates({
    name: parseAsString,
    email: parseAsString,
    createdAtFrom: parseAsString,
    createdAtTo: parseAsString
  });
  return (
    <div className='flex flex-wrap items-center justify-end gap-2 p-1'>
      <Button disabled variant='outline' size='sm'>
        <Icons.fileTypePdf />
        {t('pages.customers.buildReport')}
      </Button>
      <DataTableViewOptions table={table} label={t('pages.customers.editColumns')} />
      <Popover>
        <PopoverTrigger
          render={
            <Button variant='outline' size='sm'>
              <Icons.adjustments />
              {t('pages.customers.filters')}
            </Button>
          }
        />
        <PopoverContent align='end' className='w-64 space-y-3'>
          <p className='text-sm font-medium'>{t('pages.customers.filterBy')}</p>
          <label className='grid gap-1 text-xs'>
            {t('pages.customers.name')}
            <Input
              value={params.name ?? ''}
              placeholder={t('pages.customers.searchByName')}
              onChange={(e) => setParams({ name: e.target.value || null })}
            />
          </label>
          <label className='grid gap-1 text-xs'>
            {t('pages.customers.emailAddress')}
            <Input
              value={params.email ?? ''}
              placeholder={t('pages.customers.searchByEmail')}
              onChange={(e) => setParams({ email: e.target.value || null })}
            />
          </label>
          <Button
            size='sm'
            variant='outline'
            onClick={() => setParams({ name: null, email: null })}
          >
            {t('pages.customers.clear')}
          </Button>
        </PopoverContent>
      </Popover>
      <Popover>
        <PopoverTrigger
          render={
            <Button variant='outline' size='sm'>
              <Icons.calendar />
              {t('pages.customers.selectDateRange')}
            </Button>
          }
        />
        <PopoverContent align='end' className='w-72 space-y-3'>
          <p className='text-sm font-medium'>{t('pages.customers.createdAt')}</p>
          <div className='grid grid-cols-2 gap-2'>
            <Input
              type='date'
              value={params.createdAtFrom?.slice(0, 10) ?? ''}
              onChange={(e) =>
                setParams({ createdAtFrom: e.target.value ? `${e.target.value}T00:00:00Z` : null })
              }
            />
            <Input
              type='date'
              value={params.createdAtTo?.slice(0, 10) ?? ''}
              onChange={(e) =>
                setParams({ createdAtTo: e.target.value ? `${e.target.value}T23:59:59Z` : null })
              }
            />
          </div>
          <Button
            size='sm'
            variant='outline'
            onClick={() => setParams({ createdAtFrom: null, createdAtTo: null })}
          >
            {t('pages.customers.reset')}
          </Button>
        </PopoverContent>
      </Popover>
    </div>
  );
}

export function CustomersTable() {
  const { locale, t } = useI18n();
  const [params] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    perPage: parseAsInteger.withDefault(10),
    name: parseAsString,
    email: parseAsString,
    createdAtFrom: parseAsString,
    createdAtTo: parseAsString
  });
  const [pageCursors, setPageCursors] = useState<Record<string, string>>({});
  const [totals, setTotals] = useState<Record<string, number>>({});
  const filterSignature = JSON.stringify({
    perPage: params.perPage,
    name: params.name,
    email: params.email,
    createdAtFrom: params.createdAtFrom,
    createdAtTo: params.createdAtTo
  });
  const filters = {
    page: params.page,
    limit: normalizePageSize(params.perPage),
    ...(params.name && { name: params.name }),
    ...(params.email && { email: params.email }),
    ...(params.createdAtFrom && { createdAtFrom: params.createdAtFrom }),
    ...(params.createdAtTo && { createdAtTo: params.createdAtTo }),
    ...(params.page > 1 && pageCursors[`${filterSignature}:${params.page}`]
      ? { before: pageCursors[`${filterSignature}:${params.page}`] }
      : {})
  };
  const { data } = useSuspenseQuery(customersQueryOptions(filters));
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
  const visibleItems = data.items.filter((customer) => {
    const nameMatches =
      !params.name ||
      (customer.name ?? '').toLocaleLowerCase().includes(params.name.toLocaleLowerCase());
    const emailMatches =
      !params.email ||
      (customer.email ?? '').toLocaleLowerCase().includes(params.email.toLocaleLowerCase());
    return nameMatches && emailMatches;
  });
  const columns = getColumns(t, locale);
  const { table } = useDataTable({
    data: visibleItems,
    columns,
    pageCount: Math.max(1, Math.ceil(total / normalizePageSize(params.perPage))),
    shallow: true
  });
  return (
    <DataTable
      table={table}
      fitContent
      emptyMessage={t('pages.customers.noResults')}
      paginationLabels={{
        rowsPerPage: t('pages.customers.rowsPerPage'),
        page: t('pages.customers.page'),
        total: (count) => t('pages.customers.total', { count }),
        selected: (count) => t('pages.customers.selected', { count })
      }}
    >
      <CustomerToolbar table={table} />
    </DataTable>
  );
}

export function CustomersTableSkeleton() {
  return (
    <div className='flex flex-1 animate-pulse flex-col gap-4'>
      <div className='bg-muted h-10 w-full rounded' />
      <div className='bg-muted h-96 w-full rounded-lg' />
      <div className='bg-muted h-10 w-full rounded' />
    </div>
  );
}
