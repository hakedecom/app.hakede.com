'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { parseAsInteger, parseAsString, useQueryStates } from 'nuqs';
import type { ColumnDef, Table } from '@tanstack/react-table';
import { DataTable } from '@/components/ui/table/data-table';
import { DataTableViewOptions } from '@/components/ui/table/data-table-view-options';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Icons } from '@/components/icons';
import { useI18n } from '@/i18n/provider';
import { normalizePageSize } from '@/lib/pagination';
import { useDataTable } from '@/hooks/use-data-table';
import { toast } from 'sonner';
import { customersQueryOptions } from '../api/queries';
import type { Customer } from '../api/types';

function CopyCustomerIdCell({ id }: { id: string }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timeout = window.setTimeout(() => setCopied(false), 1400);
    return () => window.clearTimeout(timeout);
  }, [copied]);

  async function copyId() {
    try {
      await navigator.clipboard.writeText(id);
      setCopied(true);
    } catch {
      toast.error(t('common.copyFailed'));
    }
  }

  return (
    <TooltipProvider delay={0}>
      <Tooltip open={copied}>
        <TooltipTrigger
          render={
            <div className='group flex min-w-0 items-center gap-2'>
              <span className='truncate font-mono text-xs'>{id}</span>
              <button
                type='button'
                aria-label={
                  copied
                    ? t('common.copied')
                    : t('common.copyValue', { label: t('pages.customers.customerId') })
                }
                className={`shrink-0 rounded p-0.5 transition-opacity focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring ${copied ? 'text-emerald-500 opacity-100' : 'text-foreground opacity-0 group-hover:opacity-100'}`}
                onClick={() => void copyId()}
              >
                {copied ? (
                  <Icons.check className='size-3.5' />
                ) : (
                  <Icons.copy className='size-3.5' />
                )}
              </button>
            </div>
          }
        />
        <TooltipContent side='top' sideOffset={6}>
          {t('common.copied')}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

function getColumns(t: (key: string) => string, locale: string): ColumnDef<Customer>[] {
  return [
    {
      accessorKey: 'name',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title={t('pages.customers.customerName')} />
      ),
      cell: ({ row }) => <span className='font-medium'>{row.original.name ?? '—'}</span>
    },
    {
      accessorKey: 'id',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title={t('pages.customers.customerId')} />
      ),
      cell: ({ row }) => <CopyCustomerIdCell id={row.original.id} />
    },
    {
      accessorKey: 'email',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title={t('pages.customers.email')} />
      ),
      cell: ({ row }) => row.original.email ?? '—'
    },
    {
      accessorKey: 'phoneNumber',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title={t('pages.customers.phoneNumber')} />
      ),
      cell: ({ row }) => row.original.phoneNumber ?? '—'
    },
    {
      accessorKey: 'createdAt',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title={t('pages.customers.createdAt')} />
      ),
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

function CustomerToolbar({
  table,
  onApplyFilters,
  onClearFilters
}: {
  table: Table<Customer>;
  onApplyFilters: (name: string, email: string) => void;
  onClearFilters: () => void;
}) {
  const { t } = useI18n();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [params, setParams] = useQueryStates({
    name: parseAsString,
    email: parseAsString,
    createdAtFrom: parseAsString,
    createdAtTo: parseAsString
  });
  const [nameDraft, setNameDraft] = useState(params.name ?? '');
  const [emailDraft, setEmailDraft] = useState(params.email ?? '');
  return (
    <div className='flex flex-wrap items-center justify-between gap-3 p-1'>
      <div className='flex flex-wrap items-center gap-2'>
        <Button disabled variant='outline' size='sm'>
          <Icons.fileTypePdf />
          {t('pages.customers.buildReport')}
        </Button>
        <DataTableViewOptions table={table} label={t('pages.customers.editColumns')} />
      </div>
      <div className='flex flex-wrap items-center gap-2'>
        <Popover open={filtersOpen} onOpenChange={setFiltersOpen}>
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
                value={nameDraft}
                placeholder={t('pages.customers.searchByName')}
                onChange={(e) => setNameDraft(e.target.value)}
              />
            </label>
            <label className='grid gap-1 text-xs'>
              {t('pages.customers.emailAddress')}
              <Input
                value={emailDraft}
                placeholder={t('pages.customers.searchByEmail')}
                onChange={(e) => setEmailDraft(e.target.value)}
              />
            </label>
            <div className='flex items-center justify-between gap-2 border-t pt-3'>
              <Button
                size='sm'
                variant='outline'
                onClick={() => {
                  setNameDraft('');
                  setEmailDraft('');
                  onClearFilters();
                }}
              >
                {t('pages.customers.clear')}
              </Button>
              <Button size='sm' onClick={() => onApplyFilters(nameDraft, emailDraft)}>
                {t('pages.customers.applyFilters')}
              </Button>
            </div>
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
                  setParams({
                    createdAtFrom: e.target.value ? `${e.target.value}T00:00:00Z` : null
                  })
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
    </div>
  );
}

export function CustomersTable() {
  const { locale, t } = useI18n();
  const [params, setParams] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    perPage: parseAsInteger.withDefault(10),
    name: parseAsString,
    email: parseAsString,
    createdAtFrom: parseAsString,
    createdAtTo: parseAsString
  });
  const [pageCursors, setPageCursors] = useState<Record<string, string>>({});
  const [totals, setTotals] = useState<Record<string, number>>({});
  const [filterLoading, setFilterLoading] = useState(false);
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
  const { data = { items: [], total: 0, next_cursor: null }, isFetching } = useQuery(
    customersQueryOptions(filters)
  );
  useEffect(() => {
    if (filterLoading && !isFetching) setFilterLoading(false);
  }, [filterLoading, isFetching]);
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
  const visibleItems = data.items;
  const columns = getColumns(t, locale);
  const { table } = useDataTable({
    data: visibleItems,
    columns,
    pageCount: Math.max(1, Math.ceil(total / normalizePageSize(params.perPage))),
    shallow: true
  });
  if (isFetching || filterLoading) return <CustomersTableSkeleton />;
  return (
    <DataTable
      table={table}
      fitContent
      getRowHref={(row) => `/customers/${row.original.id}`}
      getRowAriaLabel={(row) => row.original.name ?? row.original.id}
      emptyMessage={t('pages.customers.noResults')}
      paginationLabels={{
        rowsPerPage: t('pages.customers.rowsPerPage'),
        page: t('pages.customers.page'),
        total: (count) => t('pages.customers.total', { count }),
        selected: (count) => t('pages.customers.selected', { count })
      }}
    >
      <CustomerToolbar
        table={table}
        onApplyFilters={(name, email) => {
          setFilterLoading(true);
          void setParams(
            { name: name.trim() || null, email: email.trim() || null },
            { shallow: true }
          );
        }}
        onClearFilters={() => {
          setFilterLoading(true);
          void setParams({ name: null, email: null }, { shallow: true });
        }}
      />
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
