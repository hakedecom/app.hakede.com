import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { getQueryClient } from '@/lib/query-client';
import { searchParamsCache } from '@/lib/searchparams';
import { productsQueryOptions } from '../api/queries';
import { getProductsServer } from '../api/server-service';
import { ProductTable } from './product-tables';

interface ProductListingPageProps {
  view?: 'active' | 'archived';
}

export default function ProductListingPage({ view = 'active' }: ProductListingPageProps) {
  const page = searchParamsCache.get('page');
  const search = searchParamsCache.get('name');
  const pageLimit = searchParamsCache.get('perPage');
  const categories = searchParamsCache.get('category');
  const sort = searchParamsCache.get('sort');

  const filters = {
    page,
    limit: pageLimit,
    ...(search && { search }),
    ...(categories && { categories }),
    ...(view === 'archived' && { view }),
    ...(sort && { sort })
  };

  const queryClient = getQueryClient();

  void queryClient.prefetchQuery({
    ...productsQueryOptions(filters),
    queryFn: () => getProductsServer(filters)
  });

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ProductTable view={view} />
    </HydrationBoundary>
  );
}
