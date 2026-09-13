import Image from 'next/image';
import { cn } from '@/lib/utils';

function getCountryFlagUrl(code: string): string {
  return `https://flagcdn.com/${code.toLowerCase()}.svg`;
}

export function CountryFlag({ code, className }: { code: string; className?: string }) {
  return (
    <Image
      src={getCountryFlagUrl(code)}
      alt=''
      width={21}
      height={14}
      loading='lazy'
      className={cn('h-[14px] w-[21px] shrink-0', className)}
      draggable={false}
    />
  );
}
