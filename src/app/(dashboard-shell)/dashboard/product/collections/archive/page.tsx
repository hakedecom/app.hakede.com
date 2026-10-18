import PageContainer from '@/components/layout/page-container';
import CollectionsPage from '@/features/collections/components/collections-page';

export default function ArchivedCollectionsPage() {
  return (
    <PageContainer>
      <CollectionsPage view='archived' />
    </PageContainer>
  );
}
