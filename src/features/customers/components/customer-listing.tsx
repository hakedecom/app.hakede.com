import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { getQueryClient } from '@/lib/query-client';
import { customerKeys } from '../api/queries';
import { getCustomersServer } from '../api/server-service';
import { CustomersTable } from './customers-table';

export default async function CustomerListingPage() {
  const filters = { page: 1, limit: 10 };
  const queryClient = getQueryClient();
  await queryClient.prefetchQuery({
    queryKey: customerKeys.list(filters),
    queryFn: () => getCustomersServer(filters)
  });
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <CustomersTable />
    </HydrationBoundary>
  );
}
