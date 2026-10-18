import PageContainer from '@/components/layout/page-container';
import CollectionCreatePage from '@/features/collections/components/collection-create-page';
import { getServerI18n } from '@/i18n/server';

export default async function Page() {
  const { t } = await getServerI18n();
  return (
    <PageContainer>
      <CollectionCreatePage title={t('pages.collections.newTitle')} />
    </PageContainer>
  );
}
