import { internalApiRequest } from '@/lib/internal-api';
import type { Discount, DiscountFilters, DiscountsResponse } from './types';

export async function getDiscountsServer(filters: DiscountFilters): Promise<DiscountsResponse> {
  const params = new URLSearchParams();
  if (filters.page) params.set('page', String(filters.page));
  if (filters.limit) params.set('limit', String(filters.limit));
  if (filters.search) params.set('search', filters.search);
  if (filters.status) params.set('status', filters.status);
  const response = await internalApiRequest(`/discounts?${params.toString()}`);
  if (!response.ok) throw new Error(`Could not load discounts (HTTP ${response.status})`);
  return response.json() as Promise<DiscountsResponse>;
}

export async function getDiscountByIdServer(id: string): Promise<Discount> {
  const response = await internalApiRequest(`/discounts/${encodeURIComponent(id)}`);
  if (!response.ok) throw new Error(`Could not load discount (HTTP ${response.status})`);
  return response.json() as Promise<Discount>;
}
