import { Skeleton } from '@/components/ui/skeleton';
import { LoadingBrandMark } from '@/components/ui/loading-brand-mark';

export default function Loading() {
  return (
    <>
      <div className='flex flex-1 flex-col gap-5 px-4 pt-2 pb-4 md:px-6 md:pt-4'>
        <div className='flex items-start justify-between gap-4'>
          <div className='space-y-2'>
            <Skeleton className='h-7 w-44' />
            <Skeleton className='h-4 w-72' />
          </div>
          <Skeleton className='h-9 w-36' />
        </div>
        <div className='grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(300px,0.8fr)]'>
          <div className='space-y-5'>
            <div className='rounded-xl border p-5'>
              <Skeleton className='h-5 w-36' />
              <Skeleton className='mt-2 h-4 w-72' />
              <div className='mt-6 space-y-5'>
                <Skeleton className='h-10 w-full' />
                <Skeleton className='h-10 w-full' />
                <Skeleton className='h-28 w-full' />
              </div>
            </div>
            <div className='rounded-xl border p-5'>
              <Skeleton className='h-5 w-24' />
              <Skeleton className='mt-2 h-4 w-96 max-w-full' />
              <Skeleton className='mt-5 h-10 w-full' />
              <Skeleton className='mt-3 h-16 w-full' />
            </div>
          </div>
          <div className='rounded-xl border p-5'>
            <Skeleton className='h-5 w-24' />
            <Skeleton className='mt-2 h-4 w-full' />
            <Skeleton className='mt-5 h-72 w-full' />
          </div>
        </div>
      </div>
      <LoadingBrandMark />
    </>
  );
}
