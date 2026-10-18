'use client';

import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { DataTable } from '@/components/ui/table/data-table';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import { DataTableViewOptions } from '@/components/ui/table/data-table-view-options';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { useDataTable } from '@/hooks/use-data-table';
import { Icons } from '@/components/icons';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useI18n } from '@/i18n/provider';
import { toast } from 'sonner';
import { CreateAddonSheet } from './product-form';
import type { Addon } from './product-form';

type AddonRecord = Addon & {
  description?: string;
  tax_category?: string;
  created_at?: string;
  status?: string;
  linked_products?: number;
};

type AddonsResponse = { items: AddonRecord[]; next_cursor: string | null };

function AddonTableSkeleton() {
  return (
    <div className='overflow-hidden rounded-lg border'>
      <Table className='w-full table-fixed'>
        <TableHeader className='bg-muted'>
          <TableRow>
            {[140, 220, 180, 120, 160, 90].map((width, index) => (
              <TableHead key={index}>
                <Skeleton className='h-4' style={{ width }} />
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: 5 }, (_, rowIndex) => (
            <TableRow key={rowIndex}>
              {[160, 240, 190, 110, 150, 70].map((width, cellIndex) => (
                <TableCell key={cellIndex}>
                  <Skeleton className='h-4' style={{ width }} />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function CopyAddonIdCell({ id }: { id: string }) {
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
    <div className='group relative flex min-w-0 items-center gap-2'>
      <span className='truncate font-mono text-xs text-muted-foreground'>{id}</span>
      <TooltipProvider delay={0}>
        <Tooltip open={copied}>
          <TooltipTrigger
            render={
              <button
                type='button'
                aria-label={t('common.copyValue', { label: t('pages.addOns.id') })}
                className={`shrink-0 rounded p-0.5 transition-opacity focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring ${copied ? 'text-emerald-500 opacity-100' : 'text-muted-foreground opacity-0 group-hover:opacity-100'}`}
                onClick={() => void copyId()}
              >
                {copied ? (
                  <Icons.check className='size-3.5' />
                ) : (
                  <Icons.copy className='size-3.5' />
                )}
              </button>
            }
          />
          <TooltipContent side='top' sideOffset={8}>
            {t('common.copied')}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
}

async function getAddons(before: string): Promise<AddonsResponse> {
  const params = new URLSearchParams({ limit: '50' });
  if (before) params.set('before', before);
  const response = await fetch(`/api/addons?${params}`, { cache: 'no-store' });
  if (!response.ok) throw new Error('Could not load add-ons');
  return response.json() as Promise<AddonsResponse>;
}

export function AddonListing() {
  const { t, locale } = useI18n();
  const queryClient = useQueryClient();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingAddon, setEditingAddon] = useState<AddonRecord | null>(null);
  const [pendingDuplicate, setPendingDuplicate] = useState<string | null>(null);
  const { data, isLoading, isError, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: ['addons'],
      queryFn: ({ pageParam }) => getAddons(pageParam),
      initialPageParam: '',
      getNextPageParam: (page) => page.next_cursor ?? undefined,
      staleTime: 30_000
    });
  const addons = data?.pages.flatMap((page) => page.items) ?? [];

  const openCreateSheet = () => {
    setEditingAddon(null);
    setSheetOpen(true);
  };

  const openEditSheet = (addon: AddonRecord) => {
    setEditingAddon(addon);
    setSheetOpen(true);
  };

  const duplicateAddon = async (addon: AddonRecord) => {
    setPendingDuplicate(addon.id);
    try {
      const response = await fetch('/api/addons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `${addon.name.slice(0, 10).trim()} Copy`.slice(0, 15),
          description: (addon.description || `${addon.name} copy`).slice(0, 100),
          price: Math.max(1, Math.round(addon.price)),
          currency: addon.currency,
          tax_category: addon.tax_category ?? 'digital_products'
        })
      });
      if (!response.ok) throw new Error('Could not duplicate add-on');
      const duplicated = (await response.json()) as AddonRecord;
      await queryClient.invalidateQueries({ queryKey: ['addons'] });
      setEditingAddon(duplicated);
      setSheetOpen(true);
    } catch {
      toast.error(t('pages.addOns.duplicateError'));
    } finally {
      setPendingDuplicate(null);
    }
  };

  const copyAddonId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      toast.success(t('common.copied'));
    } catch {
      toast.error(t('common.copyFailed'));
    }
  };

  const columns = useMemo<ColumnDef<AddonRecord>[]>(
    () => [
      {
        id: 'name',
        accessorKey: 'name',
        size: 220,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('pages.addOns.name')} />
        ),
        cell: ({ row }) => <div>{row.original.name}</div>,
        meta: { label: t('pages.addOns.name') }
      },
      {
        id: 'id',
        accessorKey: 'id',
        size: 320,
        enableSorting: false,
        header: t('pages.addOns.id'),
        cell: ({ row }) => <CopyAddonIdCell id={row.original.id} />,
        meta: { label: t('pages.addOns.id') }
      },
      {
        id: 'created_at',
        accessorKey: 'created_at',
        size: 220,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={t('pages.addOns.createdOn')} />
        ),
        cell: ({ row }) =>
          row.original.created_at
            ? new Date(row.original.created_at).toLocaleString(
                locale === 'tr' ? 'tr-TR' : 'en-GB',
                { timeZone: 'UTC' }
              )
            : '—',
        meta: { label: t('pages.addOns.createdOn') }
      },
      {
        id: 'price',
        accessorKey: 'price',
        size: 150,
        enableSorting: false,
        header: t('pages.addOns.price'),
        cell: ({ row }) => `${row.original.currency} ${(row.original.price / 100).toFixed(2)}`,
        meta: { label: t('pages.addOns.price') }
      },
      {
        id: 'tax_category',
        accessorKey: 'tax_category',
        size: 220,
        enableSorting: false,
        header: t('pages.addOns.taxCategory'),
        cell: ({ row }) =>
          t(`pages.products.taxOptions.${row.original.tax_category ?? 'digital_products'}`),
        meta: { label: t('pages.addOns.taxCategory') }
      },
      {
        id: 'actions',
        size: 120,
        minSize: 120,
        maxSize: 120,
        header: t('pages.addOns.actions'),
        cell: ({ row }) => {
          const addon = row.original;
          return (
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant='outline'
                    size='icon-sm'
                    aria-label={t('common.openMenu')}
                    className='border-border/70 bg-transparent text-muted-foreground shadow-none hover:border-primary/30 hover:bg-primary/10 hover:text-primary'
                  />
                }
              >
                <Icons.ellipsis className='h-4 w-4' />
              </DropdownMenuTrigger>
              <DropdownMenuContent align='end' className='w-52 min-w-52'>
                <DropdownMenuItem onClick={() => openEditSheet(addon)}>
                  <Icons.edit className='mr-2 h-4 w-4' />
                  {t('pages.addOns.edit')}
                </DropdownMenuItem>
                <DropdownMenuItem
                  disabled={pendingDuplicate === addon.id}
                  onClick={() => void duplicateAddon(addon)}
                >
                  <Icons.copy className='mr-2 h-4 w-4' />
                  {t('pages.addOns.duplicate')}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => void copyAddonId(addon.id)}>
                  <Icons.copy className='mr-2 h-4 w-4' />
                  {t('pages.addOns.copyAddonId')}
                </DropdownMenuItem>
                <DropdownMenuItem disabled>
                  <Icons.arrowRight className='mr-2 h-4 w-4' />
                  {t('pages.addOns.copyToLive')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          );
        }
      }
    ],
    [copyAddonId, duplicateAddon, locale, openEditSheet, pendingDuplicate, t]
  );

  const { table } = useDataTable({
    data: addons,
    columns,
    pageCount: Math.max(1, Math.ceil(addons.length / 10)),
    manualPagination: false,
    manualSorting: false,
    urlSorting: false,
    initialState: {
      columnPinning: { right: ['actions'] }
    }
  });

  const activeCount = addons.filter((addon) => addon.status === 'active').length;
  const linkedCount = addons.reduce((total, addon) => total + (addon.linked_products ?? 0), 0);

  return (
    <div className='space-y-5'>
      <div className='flex items-center justify-between gap-3'>
        <DataTableViewOptions
          table={table}
          label={t('pages.addOns.editColumns')}
          searchPlaceholder={t('pages.products.searchColumns')}
          emptyMessage={t('pages.products.noColumns')}
        />
        <Button onClick={openCreateSheet}>
          <Icons.add className='mr-2 h-4 w-4' />
          {t('pages.addOns.addAddOn')}
        </Button>
      </div>

      <div className='grid gap-4 md:grid-cols-3'>
        {[
          [t('pages.addOns.allAddOns'), `${addons.length}${hasNextPage ? '+' : ''}`],
          [t('pages.addOns.activeAddOns'), `${activeCount}${hasNextPage ? '+' : ''}`],
          [t('pages.addOns.linkedToProducts'), `${linkedCount}${hasNextPage ? '+' : ''}`]
        ].map(([label, value]) => (
          <Card key={label as string} className='h-[122px]'>
            <CardContent className='flex h-full flex-col justify-center px-6 py-4'>
              <div className='text-muted-foreground text-sm'>{label}</div>
              <div className='mt-1 text-3xl font-semibold'>{value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {isLoading ? (
        <AddonTableSkeleton />
      ) : (
        <DataTable
          table={table}
          fitContent
          tableClassName='w-full min-w-0 table-fixed'
          rowsPerPagePosition='left'
          emptyMessage={isError ? t('pages.addOns.loadError') : t('pages.addOns.empty')}
          paginationLabels={{
            rowsPerPage: t('pages.addOns.rowsPerPage'),
            page: t('pages.addOns.page'),
            total: (count) => t('pages.addOns.rows', { count }),
            selected: (count) => t('pages.addOns.selected', { count })
          }}
        />
      )}

      {hasNextPage && (
        <div className='flex justify-center'>
          <Button
            variant='outline'
            disabled={isFetchingNextPage}
            onClick={() => void fetchNextPage()}
          >
            {t('common.loadMore')}
          </Button>
        </div>
      )}

      <CreateAddonSheet
        open={sheetOpen}
        initialData={editingAddon}
        onOpenChange={(open) => {
          setSheetOpen(open);
          if (!open) setEditingAddon(null);
        }}
        onCreated={() => {
          void queryClient.invalidateQueries({ queryKey: ['addons'] });
        }}
        onUpdated={() => {
          void queryClient.invalidateQueries({ queryKey: ['addons'] });
          toast.success(t('pages.addOns.updateSuccess'));
        }}
      />
    </div>
  );
}
