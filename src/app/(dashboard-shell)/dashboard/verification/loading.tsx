import { Skeleton } from '@/components/ui/skeleton';
import { LoadingBrandMark } from '@/components/ui/loading-brand-mark';

function VerificationStepSkeleton() {
  return (
    <div className='flex min-h-[108px] items-center justify-between gap-4 rounded-xl border p-3.5'>
      <div className='flex min-w-0 items-start gap-3'>
        <Skeleton className='size-9 shrink-0 rounded-full' />
        <div className='min-w-0 space-y-2'>
          <div className='flex items-center gap-2'>
            <Skeleton className='h-4 w-32' />
            <Skeleton className='h-4 w-4 rounded-full' />
            <Skeleton className='h-5 w-20 rounded-md' />
          </div>
          <Skeleton className='h-4 w-[min(42rem,70vw)] max-w-full' />
        </div>
      </div>
      <Skeleton className='h-8 w-20 shrink-0 rounded-lg' />
    </div>
  );
}

export default function Loading() {
  return (
    <>
      <div className='flex flex-1 flex-col gap-5 px-4 pt-2 pb-4 md:px-6 md:pt-4'>
        <div className='space-y-2'>
          <Skeleton className='h-9 w-44' />
          <Skeleton className='h-4 w-96 max-w-full' />
        </div>

        <div className='flex min-h-14 items-center justify-between gap-4 rounded-xl border px-4 py-3'>
          <div className='flex items-center gap-3'>
            <Skeleton className='size-4 rounded-full' />
            <Skeleton className='h-4 w-96 max-w-[60vw]' />
          </div>
          <Skeleton className='h-8 w-36 shrink-0 rounded-lg' />
        </div>

        <div className='flex min-h-[126px] items-center gap-4 rounded-xl border p-5'>
          <Skeleton className='size-12 shrink-0 rounded-full' />
          <div className='space-y-2'>
            <Skeleton className='h-5 w-48' />
            <Skeleton className='h-4 w-[min(34rem,70vw)] max-w-full' />
          </div>
        </div>

        <div className='space-y-4'>
          {Array.from({ length: 4 }, (_, index) => (
            <VerificationStepSkeleton key={index} />
          ))}
        </div>
      </div>
      <LoadingBrandMark />
    </>
  );
}
