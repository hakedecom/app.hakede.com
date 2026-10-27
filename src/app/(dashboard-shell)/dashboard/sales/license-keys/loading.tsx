import PageContainer from '@/components/layout/page-container';
import { LoadingBrandMark } from '@/components/ui/loading-brand-mark';
import { LicenseListSkeleton } from '@/features/license-keys/components/license-list-skeleton';
import { getServerI18n } from '@/i18n/server';

export default async function Loading() {
  const { t } = await getServerI18n();
  return (
    <>
      <PageContainer pageTitle={t('pages.licenseKeysPage.title')}>
        <LicenseListSkeleton />
      </PageContainer>
      <LoadingBrandMark />
    </>
  );
}
