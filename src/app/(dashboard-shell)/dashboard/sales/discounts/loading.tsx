import { DiscountTableSkeleton } from '@/features/discounts/components/discount-table';
import { Skeleton } from '@/components/ui/skeleton';
import { LoadingBrandMark } from '@/components/ui/loading-brand-mark';

export default function Loading() {
  return (
    <>
      <div className='flex flex-1 flex-col gap-5 px-4 pt-2 pb-4 md:px-6 md:pt-4'>
        <Skeleton className='h-8 w-32' />
        <div className='grid gap-4 md:grid-cols-3'>
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className='h-[122px] rounded-xl border p-6'>
              <Skeleton className='h-4 w-32' />
              <Skeleton className='mt-4 h-8 w-10' />
            </div>
          ))}
        </div>
        <DiscountTableSkeleton />
      </div>
      <LoadingBrandMark />
    </>
  );
}
