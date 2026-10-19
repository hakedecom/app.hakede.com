import PageContainer from '@/components/layout/page-container';
import DiscountListing from '@/features/discounts/components/discount-listing';
import type { Metadata } from 'next';
import type { SearchParams } from 'nuqs/server';
import { getServerI18n } from '@/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();
  return { title: t('pages.discounts.title') };
}

type PageProps = { searchParams: Promise<SearchParams> };

export default async function Page({ searchParams }: PageProps) {
  await searchParams;
  const { t } = await getServerI18n();
  return (
    <PageContainer
      pageTitle={t('pages.discounts.title')}
      pageDescription={t('pages.discounts.description')}
    >
      <DiscountListing />
    </PageContainer>
  );
}
