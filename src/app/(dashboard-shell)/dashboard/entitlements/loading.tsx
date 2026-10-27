import PageContainer from '@/components/layout/page-container';
import { LoadingBrandMark } from '@/components/ui/loading-brand-mark';
import { EntitlementsLoadingSkeleton } from '@/features/entitlements/components/entitlements-page';

export default function Loading() {
  return (
    <>
      <PageContainer>
        <EntitlementsLoadingSkeleton />
      </PageContainer>
      <LoadingBrandMark />
    </>
  );
}
