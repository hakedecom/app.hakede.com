import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { getQueryClient } from '@/lib/query-client';
import { searchParamsCache } from '@/lib/searchparams';
import { productsQueryOptions } from '../api/queries';
import { getProductsServer } from '../api/server-service';
import type { ProductsResponse } from '../api/types';
import { ProductTable } from './product-tables';
import { normalizePageSize } from '@/lib/pagination';

interface ProductListingPageProps {
  view?: 'active' | 'archived';
}

const emptyProductsResponse: ProductsResponse = {
  items: [],
  total: 0,
  active_total: 0,
  archived_total: 0,
  next_cursor: null
};

function isExpectedUnauthorized(error: unknown) {
  return (
    error instanceof Error &&
    (/HTTP (401|403)\b/.test(error.message) ||
      /Unauthorized/.test(error.message) ||
      /failed with (401|403)\b/i.test(error.message))
  );
}

export default async function ProductListingPage({ view = 'active' }: ProductListingPageProps) {
  const page = searchParamsCache.get('page');
  const search = searchParamsCache.get('name');
  const pageLimit = normalizePageSize(searchParamsCache.get('perPage'));
  const categories = searchParamsCache.get('category');

  const filters = {
    page,
    limit: pageLimit,
    ...(search && { search }),
    ...(categories && { categories }),
    ...(view === 'archived' && { view })
  };

  const queryClient = getQueryClient();

  const query = productsQueryOptions(filters);
  try {
    // Await the prefetch so a rejected request is not dehydrated as a pending
    // query and reported by React Query during hydration.
    await queryClient.prefetchQuery({
      ...query,
      queryFn: () => getProductsServer(filters)
    });
  } catch (error) {
    if (!isExpectedUnauthorized(error)) throw error;

    // The dashboard layout normally redirects before this case. A short auth
    // token race (for example immediately after sign-out) should still render
    // a stable empty table instead of producing an unhandled hydration error.
    queryClient.setQueryData(query.queryKey, emptyProductsResponse);
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ProductTable view={view} />
    </HydrationBoundary>
  );
}
