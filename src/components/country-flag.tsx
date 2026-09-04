import Image from 'next/image';

function getCountryFlagUrl(code: string): string {
  return `https://flagcdn.com/${code.toLowerCase()}.svg`;
}

export function CountryFlag({ code }: { code: string }) {
  return (
    <Image
      src={getCountryFlagUrl(code)}
      alt=''
      width={21}
      height={14}
      className='h-[14px] w-[21px] shrink-0'
      draggable={false}
    />
  );
}
