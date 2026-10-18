'use client';

import { DataTable } from '@/components/ui/table/data-table';
import { useDataTable } from '@/hooks/use-data-table';
import { useSuspenseQuery } from '@tanstack/react-query';
import { parseAsInteger, parseAsString, useQueryStates } from 'nuqs';
import { productsQueryOptions } from '../../api/queries';
import { getColumns } from './columns';
import { Card, CardContent } from '@/components/ui/card';
import { useI18n } from '@/i18n/provider';
import { DataTableViewOptions } from '@/components/ui/table/data-table-view-options';
import { Button, buttonVariants } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { useEffect, useState } from 'react';
import { useOrganization } from '@clerk/nextjs';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { normalizePageSize } from '@/lib/pagination';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';

interface BrandFilterOption {
  id: string;
  name: string;
  primary?: boolean;
}

interface ProductTableProps {
  view?: 'active' | 'archived';
}

function ProductTableSkeleton() {
  return (
    <div className='overflow-hidden rounded-lg border'>
      <Table className='w-full table-fixed'>
        <TableHeader className='bg-muted'>
          <TableRow>
            {[140, 180, 180, 110, 160, 90].map((width, index) => (
              <TableHead key={index}>
                <Skeleton className='h-4' style={{ width }} />
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: 5 }, (_, rowIndex) => (
            <TableRow key={rowIndex}>
              {[160, 170, 190, 100, 150, 70].map((width, cellIndex) => (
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

export function ProductTable({ view = 'active' }: ProductTableProps) {
  const { locale, t } = useI18n();
  const { organization } = useOrganization();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [brands, setBrands] = useState<BrandFilterOption[]>([]);
  const columns = getColumns(t, locale, view === 'archived');
  const [params, setParams] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    perPage: parseAsInteger.withDefault(10),
    name: parseAsString,
    category: parseAsString,
    productType: parseAsString,
    brandId: parseAsString
  });

  const [draftType, setDraftType] = useState(params.productType ?? '');
  const [draftBrand, setDraftBrand] = useState(params.brandId ?? '');

  useEffect(() => {
    setDraftType(params.productType ?? '');
    setDraftBrand(params.brandId ?? '');
  }, [params.brandId, params.productType]);

  useEffect(() => {
    void fetch('/api/business/brands')
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { items?: BrandFilterOption[] } | null) => {
        setBrands([
          {
            id: '__primary_business__',
            name: organization?.name ?? t('pages.products.primaryBusiness'),
            primary: true
          },
          ...(data?.items ?? []).filter((brand) => !brand.primary)
        ]);
      })
      .catch(() => {
        setBrands([
          {
            id: '__primary_business__',
            name: organization?.name ?? t('pages.products.primaryBusiness'),
            primary: true
          }
        ]);
      });
  }, [organization?.name, t]);

  const filterSignature = JSON.stringify({
    perPage: params.perPage,
    name: params.name,
    category: params.category,
    productType: params.productType,
    brandId: params.brandId,
    view
  });
  const [pageCursors, setPageCursors] = useState<Record<string, string>>({});
  const [totals, setTotals] = useState<
    Record<string, { total: number; active: number; archived: number }>
  >({});
  const filters = {
    page: params.page,
    limit: normalizePageSize(params.perPage),
    ...(params.name && { search: params.name }),
    ...(params.category && { categories: params.category }),
    ...(params.productType && {
      productType: params.productType as 'one_time' | 'subscription' | 'usage'
    }),
    ...(params.brandId && { brandId: params.brandId }),
    ...(view === 'archived' && { view }),
    ...(params.page > 1 && pageCursors[`${filterSignature}:${params.page}`]
      ? { before: pageCursors[`${filterSignature}:${params.page}`] }
      : {})
  };

  const { data, isFetching } = useSuspenseQuery(productsQueryOptions(filters));
  const cachedTotals = totals[filterSignature];
  const effectiveTotal = data.total >= 0 ? data.total : (cachedTotals?.total ?? 0);
  const effectiveActive = data.active_total >= 0 ? data.active_total : (cachedTotals?.active ?? 0);
  const effectiveArchived =
    data.archived_total >= 0 ? data.archived_total : (cachedTotals?.archived ?? 0);

  useEffect(() => {
    if (!data.next_cursor) return;
    const key = `${filterSignature}:${params.page + 1}`;
    setPageCursors((current) =>
      current[key] === data.next_cursor ? current : { ...current, [key]: data.next_cursor! }
    );
  }, [data.next_cursor, filterSignature, params.page]);
  useEffect(() => {
    if (data.total < 0 || data.active_total < 0 || data.archived_total < 0) return;
    setTotals((current) => ({
      ...current,
      [filterSignature]: {
        total: data.total,
        active: data.active_total,
        archived: data.archived_total
      }
    }));
  }, [data.active_total, data.archived_total, data.total, filterSignature]);

  const pageCount = Math.ceil(effectiveTotal / normalizePageSize(params.perPage));

  const { table } = useDataTable({
    data: data.items,
    columns,
    pageCount,
    manualSorting: false,
    urlSorting: false,
    shallow: true,
    debounceMs: 500,
    initialState: {
      columnPinning: { right: ['actions'] },
      columnVisibility: { actions: data.items.length > 0 }
    }
  });

  useEffect(() => {
    table.setColumnVisibility((current) => ({
      ...current,
      actions: data.items.length > 0
    }));
  }, [data.items.length, table]);

  const showingArchived = view === 'archived';
  const activeTotal = effectiveActive;
  const archivedTotal = effectiveArchived;
  return (
    <div className='space-y-5'>
      {!showingArchived && (
        <div className='flex items-center justify-between gap-3'>
          <DataTableViewOptions
            table={table}
            label={t('pages.products.editColumns')}
            searchPlaceholder={t('pages.products.searchColumns')}
            emptyMessage={t('pages.products.noColumns')}
          />
          <div className='flex items-center gap-2'>
            <Popover open={filtersOpen} onOpenChange={setFiltersOpen}>
              <PopoverTrigger
                render={
                  <Button variant='outline'>
                    <Icons.adjustments className='mr-2' />
                    {t('pages.products.filters')}
                  </Button>
                }
              />
              <PopoverContent align='end' className='w-64 p-4'>
                <div className='text-sm font-medium text-muted-foreground'>
                  {t('pages.products.filterBy')}
                </div>
                <div className='h-px bg-border' />
                <div className='space-y-2'>
                  <div className='text-sm text-muted-foreground'>{t('pages.products.type')}</div>
                  <RadioGroup value={draftType} onValueChange={setDraftType} className='gap-2'>
                    <label className='flex cursor-pointer items-center gap-2 text-sm'>
                      <RadioGroupItem value='one_time' />
                      <span>{t('pages.products.oneTime')}</span>
                    </label>
                    <label className='flex cursor-pointer items-center gap-2 text-sm'>
                      <RadioGroupItem value='subscription' />
                      <span>{t('pages.products.recurring')}</span>
                    </label>
                  </RadioGroup>
                </div>
                <div className='space-y-2'>
                  <div className='text-sm text-muted-foreground'>{t('pages.products.brand')}</div>
                  <RadioGroup
                    value={draftBrand}
                    onValueChange={setDraftBrand}
                    className='max-h-40 gap-2 overflow-y-auto'
                  >
                    {brands.map((brand) => (
                      <label
                        key={brand.id}
                        className='flex cursor-pointer items-start gap-2 text-sm'
                      >
                        <RadioGroupItem value={brand.id} className='mt-0.5' />
                        <span className='leading-5'>{brand.name}</span>
                      </label>
                    ))}
                  </RadioGroup>
                </div>
                <div className='flex gap-3 pt-1'>
                  <Button
                    variant='secondary'
                    className='flex-1'
                    onClick={() => {
                      setDraftType('');
                      setDraftBrand('');
                      void setParams({
                        productType: null,
                        brandId: null,
                        page: 1
                      });
                      setFiltersOpen(false);
                    }}
                  >
                    {t('pages.products.clear')}
                  </Button>
                  <Button
                    className='flex-1'
                    onClick={() => {
                      void setParams({
                        productType: draftType || null,
                        brandId: draftBrand || null,
                        page: 1
                      });
                      setFiltersOpen(false);
                    }}
                  >
                    {t('pages.products.apply')}
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
            <Link
              href='/dashboard/product/create'
              className={cn(buttonVariants(), 'text-xs md:text-sm')}
            >
              <Icons.add className='mr-2 h-4 w-4' />
              {t('pages.products.addNew')}
            </Link>
          </div>
        </div>
      )}
      {!showingArchived && (
        <div className='grid gap-4 md:grid-cols-3'>
          {[
            [t('pages.products.allProducts'), activeTotal + archivedTotal],
            [t('pages.products.activeProducts'), activeTotal],
            [t('pages.products.archivedProducts'), archivedTotal]
          ].map(([label, value]) => (
            <Card key={label as string} className='h-[122px]'>
              <CardContent className='flex h-full flex-col justify-center px-6 py-4'>
                <div className='text-muted-foreground text-sm'>{label}</div>
                <div className='mt-1 text-3xl font-semibold'>{value}</div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      {isFetching ? (
        <ProductTableSkeleton />
      ) : (
        <DataTable
          table={table}
          fitContent
          tableClassName='w-full min-w-0 table-fixed'
          emptyMessage={t('pages.products.noResults')}
          paginationLabels={{
            rowsPerPage: t('pages.products.rowsPerPage'),
            page: t('pages.products.page'),
            total: (count) => t('pages.products.total', { count }),
            selected: (count) => t('pages.products.selected', { count })
          }}
        />
      )}
      {!showingArchived && (
        <div className='flex justify-end'>
          <Link
            href='/dashboard/product/archive'
            className={cn(buttonVariants({ variant: 'outline' }))}
          >
            {t('pages.products.viewArchived')}
          </Link>
        </div>
      )}
    </div>
  );
}
