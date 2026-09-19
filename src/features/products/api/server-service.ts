import { internalApiRequest } from '@/lib/internal-api';
import type { ProductByIdResponse, ProductFilters, ProductsResponse } from './types';
import { normalizePageSize } from '@/lib/pagination';

export async function getProductsServer(filters: ProductFilters): Promise<ProductsResponse> {
  const params = new URLSearchParams();
  if (filters.page) params.set('page', String(filters.page));
  if (filters.limit) params.set('limit', String(normalizePageSize(filters.limit)));
  if (filters.search) params.set('search', filters.search);
  if (filters.categories) params.set('tax_category', filters.categories);
  if (filters.productType) params.set('product_type', filters.productType);
  if (filters.brandId) params.set('brand_id', filters.brandId);
  if (filters.view) params.set('view', filters.view);

  const response = await internalApiRequest(`/products?${params.toString()}`);
  if (!response.ok) {
    throw new Error(`Could not load products (HTTP ${response.status})`);
  }

  return response.json() as Promise<ProductsResponse>;
}

export async function getProductByIdServer(id: string): Promise<ProductByIdResponse> {
  const response = await internalApiRequest(`/products/${encodeURIComponent(id)}`);
  if (response.ok) {
    return response.json() as Promise<ProductByIdResponse>;
  }

  if (response.status === 404) {
    const listResponse = await internalApiRequest('/products?limit=1000');
    if (listResponse.ok) {
      const products = (await listResponse.json()) as ProductsResponse;
      const product = products.items.find((item) => item.id === id);
      if (product) return product;
    }
  }

  throw new Error(`Could not load product (HTTP ${response.status})`);
}

export async function getProductImageServer(
  id: string
): Promise<{ imageData: string; contentType: string } | null> {
  const response = await internalApiRequest(`/products/${encodeURIComponent(id)}/image`);
  if (!response.ok) return null;

  const contentType = response.headers.get('content-type') ?? 'image/png';
  const imageData = Buffer.from(await response.arrayBuffer()).toString('base64');
  return { imageData, contentType };
}
