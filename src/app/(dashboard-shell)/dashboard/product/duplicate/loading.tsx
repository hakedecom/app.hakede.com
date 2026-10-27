import { Skeleton } from '@/components/ui/skeleton';
import { LoadingBrandMark } from '@/components/ui/loading-brand-mark';

function CardSkeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className='space-y-5 rounded-xl border p-6'>
      <div className='space-y-2'>
        <Skeleton className='h-6 w-44' />
        <Skeleton className='h-4 w-72 max-w-full' />
      </div>
      {Array.from({ length: lines }, (_, index) => (
        <div key={index} className='space-y-2'>
          <Skeleton className='h-4 w-28' />
          <Skeleton className='h-10 w-full' />
        </div>
      ))}
    </div>
  );
}

export default function Loading() {
  return (
    <>
      <div className='flex flex-1 flex-col gap-5 px-4 pt-2 pb-4 md:px-6 md:pt-4'>
        <div className='space-y-2'>
          <Skeleton className='h-9 w-48' />
          <Skeleton className='h-4 w-80 max-w-full' />
        </div>
        <div className='mx-auto grid w-full max-w-6xl gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]'>
          <div className='min-w-0 space-y-5'>
            <CardSkeleton />
            <CardSkeleton lines={2} />
            <CardSkeleton lines={4} />
            <CardSkeleton lines={2} />
            <div className='flex justify-end gap-2'>
              <Skeleton className='h-9 w-24' />
              <Skeleton className='h-9 w-32' />
            </div>
          </div>
          <div className='h-[28rem] rounded-xl border p-6'>
            <Skeleton className='h-6 w-32' />
            <Skeleton className='mt-6 h-56 w-full' />
            <Skeleton className='mt-6 h-4 w-2/3' />
            <Skeleton className='mt-3 h-4 w-1/2' />
          </div>
        </div>
      </div>
      <LoadingBrandMark />
    </>
  );
}
