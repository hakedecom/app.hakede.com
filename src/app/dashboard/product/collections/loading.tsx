import { Skeleton } from '@/components/ui/skeleton';

const columns = ['w-32', 'w-28', 'w-24', 'w-28', 'w-24'];

export default function Loading() {
  return (
    <div className='flex flex-1 flex-col gap-5 px-4 pt-2 pb-4 md:px-6 md:pt-4'>
      <Skeleton className='h-9 w-40' />

      <div className='flex items-center justify-between gap-4'>
        <Skeleton className='h-9 w-28' />
        <Skeleton className='h-9 w-36' />
      </div>

      <div className='grid gap-4 md:grid-cols-3'>
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className='rounded-xl border px-5 py-5'>
            <Skeleton className='h-4 w-32' />
            <Skeleton className='mt-3 h-8 w-8' />
          </div>
        ))}
      </div>

      <div className='overflow-hidden rounded-lg border'>
        <div className='grid grid-cols-[1.1fr_1.5fr_1.2fr_1fr_1fr] gap-4 bg-muted/50 px-4 py-3'>
          {columns.map((width, index) => (
            <Skeleton key={index} className={`h-4 ${width}`} />
          ))}
        </div>
        {Array.from({ length: 5 }, (_, rowIndex) => (
          <div
            key={rowIndex}
            className='grid grid-cols-[1.1fr_1.5fr_1.2fr_1fr_1fr] gap-4 border-t px-4 py-4'
          >
            {columns.map((width, cellIndex) => (
              <Skeleton
                key={`${rowIndex}-${cellIndex}`}
                className={`h-4 ${cellIndex === 0 ? 'w-3/4' : width}`}
              />
            ))}
          </div>
        ))}
      </div>

      <div className='flex items-center justify-between gap-4'>
        <Skeleton className='h-4 w-24' />
        <div className='flex items-center gap-2'>
          <Skeleton className='h-8 w-24' />
          <Skeleton className='size-8' />
          <Skeleton className='size-8' />
        </div>
      </div>
    </div>
  );
}
