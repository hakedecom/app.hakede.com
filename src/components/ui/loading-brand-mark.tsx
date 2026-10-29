import Image from 'next/image';
import { cn } from '@/lib/utils';

export function LoadingBrandMark({
  mode = 'skeleton',
  className
}: {
  mode?: 'fullscreen' | 'skeleton';
  className?: string;
}) {
  if (mode !== 'fullscreen') return null;

  return (
    <Image
      src='/brand/favicon-mark-navy.svg'
      alt=''
      width={512}
      height={512}
      aria-hidden='true'
      className={cn(
        'pointer-events-none fixed right-5 bottom-5 z-40 size-[512px] opacity-35 dark:brightness-0 dark:invert',
        className
      )}
    />
  );
}
