import Link from 'next/link';
import type { SearchParams } from 'nuqs/server';
import PageContainer from '@/components/layout/page-container';
import { buttonVariants } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import ProductListingPage from '@/features/products/components/product-listing';
import { getServerI18n } from '@/i18n/server';
import { searchParamsCache } from '@/lib/searchparams';
import { cn } from '@/lib/utils';

type PageProps = {
  searchParams: Promise<SearchParams>;
};

export default async function ArchivedProductsPage({ searchParams }: PageProps) {
  const [params, { t }] = await Promise.all([searchParams, getServerI18n()]);
  searchParamsCache.parse(params);

  return (
    <PageContainer pageTitle={t('pages.products.archiveCategory')}>
      <div className='mb-4'>
        <Link
          href='/dashboard/product'
          className={cn(buttonVariants({ variant: 'ghost' }), '-ml-2 gap-2')}
        >
          <Icons.chevronLeft className='h-4 w-4' />
          {t('pages.products.backToProducts')}
        </Link>
      </div>
      <ProductListingPage view='archived' />
    </PageContainer>
  );
}
