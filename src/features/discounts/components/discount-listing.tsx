import { Suspense } from 'react';
import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { getQueryClient } from '@/lib/query-client';
import { discountsQueryOptions } from '../api/queries';
import { getDiscountsServer } from '../api/server-service';
import { DiscountTable, DiscountTableSkeleton } from './discount-table';

export default function DiscountListing() {
  const queryClient = getQueryClient();
  void queryClient.prefetchQuery({
    ...discountsQueryOptions({ page: 1, limit: 10 }),
    queryFn: () => getDiscountsServer({ page: 1, limit: 10 })
  });
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <Suspense fallback={<DiscountTableSkeleton />}>
        <DiscountTable />
      </Suspense>
    </HydrationBoundary>
  );
}
