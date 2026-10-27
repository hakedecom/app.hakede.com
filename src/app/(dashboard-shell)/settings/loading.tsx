import { Skeleton } from '@/components/ui/skeleton';

export default function Loading() {
  return (
    <div className='mx-auto flex min-w-0 w-full max-w-[1150px] flex-1 flex-col gap-6 overflow-hidden px-4 py-6 md:px-6 md:py-8'>
      <div className='space-y-2'>
        <Skeleton className='h-7 w-44' />
        <Skeleton className='h-4 w-80 max-w-full' />
      </div>
      <div className='grid gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(320px,0.7fr)]'>
        <div className='space-y-6 rounded-xl border p-5'>
          <Skeleton className='h-5 w-40' />
          <Skeleton className='h-4 w-72 max-w-full' />
          <div className='space-y-3 border-b pb-5'>
            <Skeleton className='h-4 w-32' />
            <Skeleton className='h-4 w-full max-w-xl' />
            <Skeleton className='h-10 w-full max-w-xs' />
          </div>
          <div className='space-y-3'>
            <Skeleton className='h-4 w-32' />
            <Skeleton className='h-4 w-full max-w-xl' />
            <Skeleton className='h-10 w-full max-w-xs' />
          </div>
        </div>
        <div className='space-y-5 rounded-xl border p-5'>
          <Skeleton className='h-5 w-44' />
          <Skeleton className='h-24 w-full' />
          <Skeleton className='mx-auto h-20 w-56' />
          <Skeleton className='mx-auto h-9 w-40' />
        </div>
      </div>
    </div>
  );
}
