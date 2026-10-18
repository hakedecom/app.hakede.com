import PageContainer from '@/components/layout/page-container';
import LicenseDetailListing from '@/features/license-keys/components/license-detail-listing';
import { LicenseDetailSkeleton } from '@/features/license-keys/components/license-detail-skeleton';
import { normalizePageSize } from '@/lib/pagination';
import { Suspense } from 'react';
import { getServerI18n } from '@/i18n/server';

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function Page({ params, searchParams }: PageProps) {
  const { t } = await getServerI18n();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const page = Number(query.page);
  const perPage = Number(query.perPage);
  return (
    <PageContainer pageTitle={t('pages.licenseKeysPage.detailsTitle')}>
      <Suspense fallback={<LicenseDetailSkeleton />}>
        <LicenseDetailListing
          id={id}
          page={Number.isInteger(page) && page > 0 ? page : 1}
          limit={normalizePageSize(Number.isInteger(perPage) && perPage > 0 ? perPage : 10)}
        />
      </Suspense>
    </PageContainer>
  );
}
