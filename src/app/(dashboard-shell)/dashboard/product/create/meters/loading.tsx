import { Skeleton } from '@/components/ui/skeleton';
import { LoadingBrandMark } from '@/components/ui/loading-brand-mark';

function FieldSkeleton() {
  return (
    <div className='space-y-2'>
      <Skeleton className='h-4 w-32' />
      <Skeleton className='h-3 w-64 max-w-full' />
      <Skeleton className='h-10 w-full' />
    </div>
  );
}

export default function Loading() {
  return (
    <>
      <div className='flex flex-1 flex-col gap-5 px-4 pt-2 pb-4 md:px-6 md:pt-4'>
        <div className='space-y-2'>
          <Skeleton className='h-9 w-40' />
          <Skeleton className='h-4 w-72 max-w-full' />
        </div>
        <div className='grid w-full gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]'>
          <div className='space-y-6 rounded-xl border p-6'>
            <Skeleton className='h-6 w-40' />
            <FieldSkeleton />
            <FieldSkeleton />
            <FieldSkeleton />
            <FieldSkeleton />
            <FieldSkeleton />
            <div className='border-t pt-5'>
              <Skeleton className='h-10 w-full' />
            </div>
            <div className='flex justify-end gap-2'>
              <Skeleton className='h-9 w-24' />
              <Skeleton className='h-9 w-32' />
            </div>
          </div>
          <div className='h-fit rounded-xl border p-6'>
            <Skeleton className='h-6 w-44' />
            <Skeleton className='mt-6 h-80 w-full' />
          </div>
        </div>
      </div>
      <LoadingBrandMark />
    </>
  );
}
