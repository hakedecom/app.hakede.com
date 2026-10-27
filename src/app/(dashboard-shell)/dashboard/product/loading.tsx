import { Skeleton } from '@/components/ui/skeleton';
import { LoadingBrandMark } from '@/components/ui/loading-brand-mark';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';

function ProductTableSkeleton() {
  const columns = [220, 220, 220, 150, 220, 140];

  return (
    <div className='overflow-hidden rounded-lg border'>
      <Table className='w-full table-fixed'>
        <TableHeader className='bg-muted'>
          <TableRow>
            {columns.map((width, index) => (
              <TableHead key={index} style={{ width }}>
                <Skeleton className='h-4 w-3/5' />
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: 4 }, (_, rowIndex) => (
            <TableRow key={rowIndex}>
              {columns.map((width, cellIndex) => (
                <TableCell key={cellIndex} style={{ width }}>
                  <Skeleton className={cellIndex === 5 ? 'ml-auto h-7 w-24' : 'h-4 w-3/4'} />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export default function Loading() {
  return (
    <>
      <div className='flex flex-1 flex-col gap-5 px-4 pt-2 pb-4 md:px-6 md:pt-4'>
        <Skeleton className='h-9 w-32' />

        <div className='flex items-center justify-between gap-4'>
          <Skeleton className='h-9 w-40' />
          <div className='flex gap-2'>
            <Skeleton className='h-9 w-24' />
            <Skeleton className='h-9 w-28' />
          </div>
        </div>

        <div className='grid gap-4 md:grid-cols-3'>
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className='h-[122px] rounded-xl border p-6'>
              <Skeleton className='h-4 w-28' />
              <Skeleton className='mt-3 h-9 w-8' />
            </div>
          ))}
        </div>

        <ProductTableSkeleton />

        <div className='flex items-center justify-between gap-4'>
          <Skeleton className='h-4 w-28' />
          <div className='flex items-center gap-3'>
            <Skeleton className='h-8 w-28' />
            <Skeleton className='h-8 w-20' />
            <Skeleton className='h-8 w-36' />
            <div className='flex gap-1'>
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className='size-8' />
              ))}
            </div>
          </div>
        </div>

        <div className='flex justify-end'>
          <Skeleton className='h-9 w-52' />
        </div>
      </div>
      <LoadingBrandMark />
    </>
  );
}
