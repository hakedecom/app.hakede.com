import type { Table } from '@tanstack/react-table';
import { Icons } from '@/components/icons';

import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { PAGE_SIZE_OPTIONS } from '@/lib/pagination';

interface DataTablePaginationProps<TData> extends React.ComponentProps<'div'> {
  table: Table<TData>;
  pageSizeOptions?: number[];
  rowsPerPagePosition?: 'left' | 'right';
  labels?: {
    rowsPerPage: string;
    page: string;
    total: (count: number) => string;
    selected: (count: number) => string;
  };
}

export function DataTablePagination<TData>({
  table,
  pageSizeOptions = [...PAGE_SIZE_OPTIONS],
  rowsPerPagePosition = 'right',
  labels = {
    rowsPerPage: 'Rows per page',
    page: 'Page',
    total: (count) => `${count} row(s) total.`,
    selected: (count) => `${count} row(s) selected.`
  },
  className,
  ...props
}: DataTablePaginationProps<TData>) {
  return (
    <div
      className={cn(
        'flex w-full flex-wrap items-center justify-between gap-2 overflow-auto p-1 sm:gap-8',
        className
      )}
      {...props}
    >
      <div className='flex items-center gap-2 sm:gap-6 lg:gap-8'>
        {rowsPerPagePosition === 'left' && (
          <div className='hidden items-center space-x-2 sm:flex'>
            <p className='text-sm font-medium whitespace-nowrap'>{labels.rowsPerPage}</p>
            <Select
              value={`${table.getState().pagination.pageSize}`}
              onValueChange={(value) => {
                table.setPageSize(Number(value));
              }}
            >
              <SelectTrigger className='h-8 w-[4.5rem] [&[data-size]]:h-8'>
                <SelectValue placeholder={table.getState().pagination.pageSize} />
              </SelectTrigger>
              <SelectContent side='top'>
                <SelectGroup>
                  {pageSizeOptions.map((pageSize) => (
                    <SelectItem key={pageSize} value={`${pageSize}`}>
                      {pageSize}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        )}
        <div className='text-muted-foreground text-sm whitespace-nowrap'>
          {table.getFilteredSelectedRowModel().rows.length > 0 ? (
            <>
              {table.getFilteredSelectedRowModel().rows.length} of{' '}
              {labels.selected(table.getFilteredRowModel().rows.length)}
            </>
          ) : (
            <>{labels.total(table.getFilteredRowModel().rows.length)}</>
          )}
        </div>
      </div>
      <div className='flex items-center gap-2 sm:gap-6 lg:gap-8'>
        {rowsPerPagePosition === 'right' && (
          <div className='hidden items-center space-x-2 sm:flex'>
            <p className='text-sm font-medium whitespace-nowrap'>{labels.rowsPerPage}</p>
            <Select
              value={`${table.getState().pagination.pageSize}`}
              onValueChange={(value) => {
                table.setPageSize(Number(value));
              }}
            >
              <SelectTrigger className='h-8 w-[4.5rem] [&[data-size]]:h-8'>
                <SelectValue placeholder={table.getState().pagination.pageSize} />
              </SelectTrigger>
              <SelectContent side='top'>
                <SelectGroup>
                  {pageSizeOptions.map((pageSize) => (
                    <SelectItem key={pageSize} value={`${pageSize}`}>
                      {pageSize}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        )}
        <div className='flex items-center justify-center text-sm font-medium whitespace-nowrap'>
          {labels.page} {table.getState().pagination.pageIndex + 1} / {table.getPageCount()}
        </div>
        <div className='flex items-center space-x-1'>
          <Button
            aria-label='Go to first page'
            variant='outline'
            size='icon'
            className='hidden size-8 lg:flex'
            onClick={() => table.setPageIndex(0)}
            disabled={!table.getCanPreviousPage()}
          >
            <Icons.chevronsLeft />
          </Button>
          <Button
            aria-label='Go to previous page'
            variant='outline'
            size='icon'
            className='size-8'
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            <Icons.chevronLeft />
          </Button>
          <Button
            aria-label='Go to next page'
            variant='outline'
            size='icon'
            className='size-8'
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            <Icons.chevronRight />
          </Button>
          <Button
            aria-label='Go to last page'
            variant='outline'
            size='icon'
            className='hidden size-8 lg:flex'
            onClick={() => table.setPageIndex(table.getPageCount() - 1)}
            disabled={!table.getCanNextPage()}
          >
            <Icons.chevronsRight />
          </Button>
        </div>
      </div>
    </div>
  );
}
