import { Skeleton } from '@/components/ui/skeleton';

export function LicenseDetailSkeleton() {
  return (
    <div className='space-y-5'>
      <div className='flex justify-between'>
        <Skeleton className='h-5 w-28' />
        <Skeleton className='h-9 w-28' />
      </div>
      <div className='bg-muted/60 grid gap-6 rounded-lg p-5 sm:grid-cols-2 xl:grid-cols-4'>
        {Array.from({ length: 10 }, (_, index) => (
          <div key={index} className='space-y-2'>
            <Skeleton className='h-4 w-20' />
            <Skeleton className='h-5 w-32 max-w-full' />
          </div>
        ))}
      </div>
      <Skeleton className='h-9 w-32' />
      <Skeleton className='h-12 w-full rounded-lg' />
      <Skeleton className='h-20 w-full rounded-lg' />
      <Skeleton className='h-9 w-32' />
    </div>
  );
}
