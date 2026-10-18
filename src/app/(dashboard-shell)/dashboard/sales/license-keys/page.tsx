import PageContainer from '@/components/layout/page-container';
import LicenseListing from '@/features/license-keys/components/license-listing';
import { Suspense } from 'react';
import { LicenseListSkeleton } from '@/features/license-keys/components/license-list-skeleton';
import { normalizePageSize } from '@/lib/pagination';
import { getServerI18n } from '@/i18n/server';

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function Page({ searchParams }: PageProps) {
  const { t } = await getServerI18n();
  const params = await searchParams;
  const value = (key: string) => (typeof params[key] === 'string' ? params[key] : undefined);
  const page = Number(value('page'));
  const perPage = Number(value('perPage'));
  const filters = {
    page: Number.isInteger(page) && page > 0 ? page : 1,
    limit: normalizePageSize(Number.isInteger(perPage) && perPage > 0 ? perPage : 10),
    ...(value('status') && { status: value('status') }),
    ...(value('createdAtFrom') && { createdAtFrom: value('createdAtFrom') }),
    ...(value('createdAtTo') && { createdAtTo: value('createdAtTo') })
  };
  return (
    <PageContainer pageTitle={t('pages.licenseKeysPage.title')}>
      <Suspense fallback={<LicenseListSkeleton />}>
        <LicenseListing filters={filters} />
      </Suspense>
    </PageContainer>
  );
}
