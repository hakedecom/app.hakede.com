import { internalApiRequest } from '@/lib/internal-api';
import type { ProductFilters, ProductsResponse } from './types';

export async function getProductsServer(filters: ProductFilters): Promise<ProductsResponse> {
  const params = new URLSearchParams();
  if (filters.page) params.set('page', String(filters.page));
  if (filters.limit) params.set('limit', String(filters.limit));
  if (filters.search) params.set('search', filters.search);
  if (filters.categories) params.set('tax_category', filters.categories);
  if (filters.productType) params.set('product_type', filters.productType);
  if (filters.brandId) params.set('brand_id', filters.brandId);

  const response = await internalApiRequest(`/products?${params.toString()}`);
  if (!response.ok) {
    throw new Error(`Could not load products (HTTP ${response.status})`);
  }

  return response.json() as Promise<ProductsResponse>;
}
