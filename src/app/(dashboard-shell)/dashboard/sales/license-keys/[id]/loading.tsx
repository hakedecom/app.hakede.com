import PageContainer from '@/components/layout/page-container';
import { LicenseDetailSkeleton } from '@/features/license-keys/components/license-detail-skeleton';
import { getServerI18n } from '@/i18n/server';

export default async function Loading() {
  const { t } = await getServerI18n();
  return (
    <PageContainer pageTitle={t('pages.licenseKeysPage.detailsTitle')}>
      <LicenseDetailSkeleton />
    </PageContainer>
  );
}
