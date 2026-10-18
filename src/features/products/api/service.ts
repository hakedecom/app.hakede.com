// ============================================================
// Product Service — Data Access Layer
// ============================================================
// This is the ONLY file you modify when connecting to your backend.
// Queries (queries.ts) and components import from here — they never change.
//
// Pick your pattern and replace the function bodies below:
//
// 1. Server Actions + ORM (Prisma / Drizzle / Supabase)
//    → Add 'use server' at the top of this file
//    → Call your ORM directly in each function
//
// 2. Route Handlers + ORM
//    → import { apiClient } from '@/lib/api-client'
//    → return apiClient<ProductsResponse>('/products?...')
//    → Replace mock calls in route handlers (src/app/api/products/) with ORM
//
// 3. BFF — Route Handlers proxy to external backend (Laravel, Go, etc.)
//    → import { apiClient } from '@/lib/api-client'
//    → return apiClient<ProductsResponse>('/products?...')
//    → Route handlers proxy requests to your external backend service
//
// 4. Direct external API (frontend-only, no Next.js backend)
//    → const res = await fetch('https://your-api.com/products?...')
//    → return res.json()
//
// Current: Mock (in-memory fake data for demo/prototyping)
// ============================================================

import type {
  ProductFilters,
  ProductsResponse,
  ProductByIdResponse,
  ProductMutationPayload
} from './types';
import { normalizePageSize } from '@/lib/pagination';

export async function getProducts(filters: ProductFilters): Promise<ProductsResponse> {
  const params = new URLSearchParams();
  if (filters.page) params.set('page', String(filters.page));
  if (filters.limit) params.set('limit', String(normalizePageSize(filters.limit)));
  if (filters.search) params.set('search', filters.search);
  if (filters.categories) params.set('tax_category', filters.categories);
  if (filters.productType) params.set('product_type', filters.productType);
  if (filters.status) params.set('status', filters.status);
  if (filters.brandId) params.set('brand_id', filters.brandId);
  if (filters.view) params.set('view', filters.view);
  if (filters.before) params.set('before', filters.before);
  const response = await fetch(`/api/products?${params.toString()}`, { cache: 'no-store' });
  if (!response.ok) throw new Error(`Could not load products (HTTP ${response.status})`);
  return response.json() as Promise<ProductsResponse>;
}

export async function getProductById(id: string): Promise<ProductByIdResponse> {
  const response = await fetch(`/api/products/${encodeURIComponent(id)}`, {
    cache: 'no-store'
  });
  if (!response.ok) throw new Error(`Could not load product (HTTP ${response.status})`);
  return response.json() as Promise<ProductByIdResponse>;
}

export async function createProduct(data: ProductMutationPayload) {
  const response = await fetch('/api/products', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!response.ok) throw new Error(`Could not create product (HTTP ${response.status})`);
  return response.json();
}

export async function updateProduct(id: string, data: ProductMutationPayload) {
  const response = await fetch(`/api/products/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!response.ok) throw new Error(`Could not update product (HTTP ${response.status})`);
  return response.json();
}

export async function archiveProduct(id: string) {
  const response = await fetch(`/api/products/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!response.ok) throw new Error(`Could not archive product (HTTP ${response.status})`);
  return response.json();
}

export async function restoreProduct(id: string) {
  const response = await fetch(`/api/products/${encodeURIComponent(id)}/restore`, {
    method: 'POST'
  });
  if (!response.ok) throw new Error(`Could not restore product (HTTP ${response.status})`);
  return response.json();
}
