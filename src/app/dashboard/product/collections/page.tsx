import PageContainer from '@/components/layout/page-container';
import CollectionsPage from '@/features/collections/components/collections-page';
import { getServerI18n } from '@/i18n/server';

export default async function Page() {
  const { t } = await getServerI18n();
  return (
    <PageContainer pageTitle={t('pages.collections.title')}>
      <CollectionsPage />
    </PageContainer>
  );
}
