import { Skeleton } from '@/components/ui/skeleton';
import { LoadingBrandMark } from '@/components/ui/loading-brand-mark';

export default function Loading() {
  return (
    <>
      <main className='flex flex-1 flex-col gap-5 px-4 pt-2 pb-4 md:px-6 md:pt-4'>
        <div className='space-y-2'>
          <Skeleton className='h-9 w-44' />
          <Skeleton className='h-4 w-96 max-w-full' />
        </div>
        <div className='grid gap-4 md:grid-cols-3'>
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className='h-[122px] rounded-xl border p-6'>
              <Skeleton className='h-4 w-28' />
              <Skeleton className='mt-3 h-9 w-10' />
            </div>
          ))}
        </div>
        <div className='space-y-4'>
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className='h-24 rounded-xl border p-5'>
              <Skeleton className='h-4 w-48' />
              <Skeleton className='mt-3 h-4 w-3/4' />
            </div>
          ))}
        </div>
      </main>
      <LoadingBrandMark />
    </>
  );
}
