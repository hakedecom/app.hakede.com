import { Skeleton } from '@/components/ui/skeleton';

const columns = ['w-3/4', 'w-24', 'w-24', 'w-20', 'ml-auto size-8'];

function APIKeysTableSkeleton() {
  return (
    <div className='overflow-x-auto rounded-lg border'>
      <table className='w-full min-w-[720px] text-sm'>
        <thead className='bg-muted'>
          <tr>
            {columns.map((width, index) => (
              <th key={index} className='p-3 text-left'>
                <Skeleton className={`h-4 ${width}`} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: 6 }, (_, rowIndex) => (
            <tr className='border-t' key={rowIndex}>
              {columns.map((width, columnIndex) => (
                <td className='p-3' key={columnIndex}>
                  <Skeleton className={`h-5 ${width}`} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function APIKeysPageSkeleton() {
  return (
    <div
      className='flex flex-1 flex-col px-4 pt-2 pb-4 md:px-6 md:pt-4'
      role='status'
      aria-label='Loading API keys'
    >
      <div className='mx-auto w-full max-w-[1280px]'>
        <div className='mb-4 space-y-2'>
          <Skeleton className='h-9 w-48' />
          <Skeleton className='h-4 w-[min(36rem,80vw)] max-w-full' />
        </div>

        <div className='flex justify-between gap-2'>
          <div className='flex gap-2'>
            <Skeleton className='h-9 w-32' />
            <Skeleton className='h-9 w-32' />
          </div>
          <Skeleton className='h-9 w-28' />
        </div>

        <div className='mt-4'>
          <APIKeysTableSkeleton />
        </div>
      </div>
    </div>
  );
}
