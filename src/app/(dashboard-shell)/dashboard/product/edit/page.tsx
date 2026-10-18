import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { getQueryClient } from '@/lib/query-client';
import { productByIdOptions } from '@/features/products/api/queries';
import { getProductByIdServer } from '@/features/products/api/server-service';
import PageContainer from '@/components/layout/page-container';
import ProductViewPage from '@/features/products/components/product-view-page';

type PageProps = { searchParams: Promise<{ id?: string }> };

export default async function Page({ searchParams }: PageProps) {
  const { id } = await searchParams;
  if (!id) return null;

  const queryClient = getQueryClient();
  void queryClient.prefetchQuery({
    ...productByIdOptions(id),
    queryFn: () => getProductByIdServer(id)
  });

  return (
    <PageContainer>
      <div className='flex-1 space-y-4'>
        <HydrationBoundary state={dehydrate(queryClient)}>
          <ProductViewPage productId={id} />
        </HydrationBoundary>
      </div>
    </PageContainer>
  );
}
