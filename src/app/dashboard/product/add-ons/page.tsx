import PageContainer from '@/components/layout/page-container';
import { getServerI18n } from '@/i18n/server';
import { AddonListing } from '@/features/products/components/addon-listing';

export default async function AddOnsPage() {
  const { t } = await getServerI18n();

  return (
    <PageContainer pageTitle={t('pages.addOns.title')}>
      <AddonListing />
    </PageContainer>
  );
}
