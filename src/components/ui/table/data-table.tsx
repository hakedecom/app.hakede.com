'use client';

import { useRouter } from 'next/navigation';
import { type Row, type Table as TanstackTable, flexRender } from '@tanstack/react-table';
import type * as React from 'react';

import { DataTablePagination } from '@/components/ui/table/data-table-pagination';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { getCommonPinningStyles } from '@/lib/data-table';
import { cn } from '@/lib/utils';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';

interface DataTableProps<TData> extends React.ComponentProps<'div'> {
  table: TanstackTable<TData>;
  actionBar?: React.ReactNode;
  emptyMessage?: string;
  fitContent?: boolean;
  tableClassName?: string;
  pageSizeOptions?: number[];
  rowsPerPagePosition?: 'left' | 'right';
  getRowHref?: (row: Row<TData>) => string;
  getRowAriaLabel?: (row: Row<TData>) => string;
  paginationLabels?: {
    rowsPerPage: string;
    page: string;
    total: (count: number) => string;
    selected: (count: number) => string;
  };
}

function isInteractiveTarget(target: EventTarget | null, row: HTMLElement) {
  if (!(target instanceof Element)) return false;

  const interactiveElement = target.closest(
    'a, button, input, select, textarea, [role="button"], [role="link"], [data-row-click-ignore]'
  );

  return interactiveElement !== null && interactiveElement !== row;
}

export function DataTable<TData>({
  table,
  actionBar,
  emptyMessage = 'No results.',
  fitContent = false,
  tableClassName,
  pageSizeOptions,
  rowsPerPagePosition,
  getRowHref,
  getRowAriaLabel,
  paginationLabels,
  children
}: DataTableProps<TData>) {
  const router = useRouter();

  const openRow = (row: Row<TData>) => {
    const href = getRowHref?.(row);
    if (href) router.push(href);
  };

  return (
    <div className={cn('flex flex-col space-y-4', !fitContent && 'flex-1')}>
      {children}
      <div className={cn('relative flex', !fitContent && 'flex-1')}>
        <div
          className={cn(
            'flex overflow-hidden rounded-lg border',
            fitContent ? 'relative w-full' : 'absolute inset-0'
          )}
        >
          <ScrollArea className='h-full w-full'>
            <Table className={cn('w-max min-w-full table-auto', tableClassName)}>
              <TableHeader className='bg-muted sticky top-0 z-10'>
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <TableHead
                        key={header.id}
                        colSpan={header.colSpan}
                        style={{
                          ...getCommonPinningStyles({ column: header.column }),
                          ...(header.column.id === 'actions' && {
                            background: 'var(--muted)',
                            color: 'var(--foreground)'
                          })
                        }}
                      >
                        {header.isPlaceholder
                          ? null
                          : flexRender(header.column.columnDef.header, header.getContext())}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows?.length ? (
                  table.getRowModel().rows.map((row) => (
                    <TableRow
                      key={row.id}
                      data-state={row.getIsSelected() && 'selected'}
                      role={getRowHref ? 'link' : undefined}
                      tabIndex={getRowHref ? 0 : undefined}
                      aria-label={getRowAriaLabel?.(row)}
                      className={cn(
                        'data-table-row',
                        getRowHref &&
                          'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset'
                      )}
                      onClick={(event) => {
                        if (!getRowHref || isInteractiveTarget(event.target, event.currentTarget)) {
                          return;
                        }
                        openRow(row);
                      }}
                      onKeyDown={(event) => {
                        if (!getRowHref || event.target !== event.currentTarget) return;
                        if (event.key !== 'Enter' && event.key !== ' ') return;
                        event.preventDefault();
                        openRow(row);
                      }}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell
                          key={cell.id}
                          style={{
                            ...getCommonPinningStyles({ column: cell.column })
                          }}
                        >
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={table.getVisibleLeafColumns().length}
                      className='h-24 text-center'
                    >
                      {emptyMessage}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
            <ScrollBar orientation='horizontal' />
          </ScrollArea>
        </div>
      </div>
      <div className='flex flex-col gap-2.5'>
        <DataTablePagination
          table={table}
          labels={paginationLabels}
          pageSizeOptions={pageSizeOptions}
          rowsPerPagePosition={rowsPerPagePosition}
        />
        {actionBar && table.getFilteredSelectedRowModel().rows.length > 0 && actionBar}
      </div>
    </div>
  );
}
