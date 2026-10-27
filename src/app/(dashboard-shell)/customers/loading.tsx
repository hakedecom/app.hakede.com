import { CustomersTableSkeleton } from '@/features/customers/components/customers-table';
import { LoadingBrandMark } from '@/components/ui/loading-brand-mark';

export default function Loading() {
  return (
    <>
      <CustomersTableSkeleton />
      <LoadingBrandMark />
    </>
  );
}
