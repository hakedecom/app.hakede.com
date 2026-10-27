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
        <Skeleton className='h-10 w-64 max-w-full' />
        <div className='space-y-3'>
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className='space-y-2 rounded-xl border p-4'>
              <Skeleton className='h-5 w-56' />
              <Skeleton className='h-4 w-full' />
              <Skeleton className='h-4 w-32' />
            </div>
          ))}
        </div>
      </main>
      <LoadingBrandMark />
    </>
  );
}
