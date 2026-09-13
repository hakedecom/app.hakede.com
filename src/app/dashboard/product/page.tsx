import PageContainer from '@/components/layout/page-container';
import { getProductInfoContent } from '@/config/infoconfig';
import ProductListingPage from '@/features/products/components/product-listing';
import { getServerI18n } from '@/i18n/server';
import { searchParamsCache } from '@/lib/searchparams';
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
      infoContent={getProductInfoContent(t)}
    >
      <ProductListingPage />
    </PageContainer>
  );
}
