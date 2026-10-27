import APIKeysPageSkeleton from '@/features/developer/components/api-keys-page-skeleton';
import { LoadingBrandMark } from '@/components/ui/loading-brand-mark';

export default function Loading() {
  return (
    <>
      <APIKeysPageSkeleton />
      <LoadingBrandMark />
    </>
  );
}
