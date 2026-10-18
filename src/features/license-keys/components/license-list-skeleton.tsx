import { Skeleton } from '@/components/ui/skeleton';

export function LicenseListSkeleton() {
  return (
    <div className='space-y-4'>
      <div className='flex justify-between gap-2'>
        <Skeleton className='h-9 w-32' />
        <div className='flex gap-2'>
          <Skeleton className='h-9 w-24' />
          <Skeleton className='h-9 w-40' />
          <Skeleton className='h-9 w-32' />
        </div>
      </div>
      <Skeleton className='h-12 w-full rounded-lg' />
      {Array.from({ length: 5 }, (_, index) => (
        <Skeleton key={index} className='h-12 w-full rounded-lg' />
      ))}
      <div className='flex justify-between'>
        <Skeleton className='h-8 w-32' />
        <Skeleton className='h-8 w-28' />
      </div>
    </div>
  );
}
