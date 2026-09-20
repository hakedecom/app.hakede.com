'use client';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import type { Product } from '../../api/types';
import type { Column, ColumnDef } from '@tanstack/react-table';
import { Icons } from '@/components/icons';
import { CellAction } from './cell-action';

export function getColumns(
  t: (key: string) => string,
  locale: 'tr' | 'en',
  archived = false
): ColumnDef<Product>[] {
  return [
    {
      id: 'name',
      accessorKey: 'name',
      size: 220,
      header: ({ column }: { column: Column<Product, unknown> }) => (
        <DataTableColumnHeader column={column} title={t('pages.products.productName')} />
      ),
      cell: ({ cell }) => <div>{cell.getValue<Product['name']>()}</div>,
      meta: {
        label: t('pages.products.productName'),
        placeholder: t('pages.products.search'),
        variant: 'text',
        icon: Icons.text
      },
      enableColumnFilter: true
    },
    {
      id: 'category',
      accessorKey: 'tax_category',
      size: 220,
      enableSorting: false,
      header: ({ column }: { column: Column<Product, unknown> }) => (
        <DataTableColumnHeader column={column} title={t('pages.products.taxCategory')} />
      ),
      cell: ({ cell }) => {
        const value = String(cell.getValue());
        return <div>{t(`pages.products.taxOptions.${value}`) || value}</div>;
      },
      enableColumnFilter: true,
      meta: {
        label: t('pages.products.taxCategory'),
        variant: 'multiSelect',
        options: []
      }
    },
    {
      accessorKey: 'created_at',
      size: 220,
      header: ({ column }: { column: Column<Product, unknown> }) => (
        <DataTableColumnHeader column={column} title={t('pages.products.createdOn')} />
      ),
      cell: ({ cell }) =>
        new Date(cell.getValue<string>()).toLocaleString(locale === 'tr' ? 'tr-TR' : 'en-GB', {
          timeZone: 'UTC'
        }),
      meta: { label: t('pages.products.createdOn') }
    },
    {
      accessorKey: 'price',
      size: 150,
      header: t('pages.products.price'),
      cell: ({ cell, row }) =>
        `${row.original.currency} ${Number(cell.getValue<number>()).toFixed(2)}`,
      meta: { label: t('pages.products.price') }
    },
    {
      accessorKey: 'product_type',
      size: 220,
      header: t('pages.products.pricingType'),
      cell: ({ cell }) => {
        const labels: Record<string, string> = {
          one_time: t('pages.products.oneTime'),
          subscription: t('pages.products.subscription'),
          usage: t('pages.products.usage'),
          usage_based: t('pages.products.usage')
        };
        const value = String(cell.getValue());
        return <span className='rounded border px-2 py-1 text-xs'>{labels[value] ?? value}</span>;
      },
      meta: { label: t('pages.products.pricingType') }
    },

    {
      id: 'actions',
      size: archived ? 160 : 140,
      minSize: archived ? 160 : 140,
      maxSize: archived ? 160 : 140,
      header: t('common.actions'),
      cell: ({ row }) => <CellAction data={row.original} />
    }
  ];
}
