import PageContainer from '@/components/layout/page-container';
import CollectionsPage from '@/features/collections/components/collections-page';

export default function Page() {
  return (
    <PageContainer>
      <CollectionsPage view='active' />
    </PageContainer>
  );
}
