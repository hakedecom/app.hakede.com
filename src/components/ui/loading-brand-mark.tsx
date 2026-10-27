import Image from 'next/image';

export function LoadingBrandMark({ mode = 'skeleton' }: { mode?: 'fullscreen' | 'skeleton' }) {
  if (mode !== 'fullscreen') return null;

  return (
    <Image
      src='/brand/favicon-mark-navy.svg'
      alt=''
      width={512}
      height={512}
      aria-hidden='true'
      className='pointer-events-none fixed right-5 bottom-5 z-40 size-[512px] opacity-35 dark:brightness-0 dark:invert'
    />
  );
}
