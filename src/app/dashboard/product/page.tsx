import PageContainer from '@/components/layout/page-container';
import { Icons } from '@/components/icons';
import { buttonVariants } from '@/components/ui/button';
import { productInfoContent } from '@/config/infoconfig';
import ProductListingPage from '@/features/products/components/product-listing';
import { getServerI18n } from '@/i18n/server';
import { searchParamsCache } from '@/lib/searchparams';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import type { Metadata } from 'next';
import type { SearchParams } from 'nuqs/server';

export async function generateMetadata(): Promise<Metadata> {
  return { title: 'Hakede' };
}

type PageProps = {
  searchParams: Promise<SearchParams>;
};

export default async function Page(props: PageProps) {
  const [searchParams, { t }] = await Promise.all([props.searchParams, getServerI18n()]);
  searchParamsCache.parse(searchParams);

  return (
    <PageContainer
      pageTitle={t('pages.products.title')}
      pageDescription={t('pages.products.description')}
      infoContent={productInfoContent}
      pageHeaderAction={
        <Link href='/dashboard/product/new' className={cn(buttonVariants(), 'text-xs md:text-sm')}>
          <Icons.add className='mr-2 h-4 w-4' /> {t('pages.products.addNew')}
        </Link>
      }
    >
      <ProductListingPage />
    </PageContainer>
  );
}
