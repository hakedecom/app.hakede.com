import type {
  DiscountFilters,
  DiscountMutationPayload,
  DiscountsResponse,
  Discount
} from './types';

export async function getDiscounts(filters: DiscountFilters): Promise<DiscountsResponse> {
  const params = new URLSearchParams();
  if (filters.page) params.set('page', String(filters.page));
  if (filters.limit) params.set('limit', String(filters.limit));
  if (filters.search) params.set('search', filters.search);
  if (filters.status) params.set('status', filters.status);
  const response = await fetch(`/api/discounts?${params.toString()}`, { cache: 'no-store' });
  if (!response.ok) throw new Error(`Could not load discounts (HTTP ${response.status})`);
  return response.json() as Promise<DiscountsResponse>;
}

export async function getDiscountById(id: string): Promise<Discount> {
  const response = await fetch(`/api/discounts/${encodeURIComponent(id)}`, { cache: 'no-store' });
  if (!response.ok) throw new Error(`Could not load discount (HTTP ${response.status})`);
  return response.json() as Promise<Discount>;
}

export async function createDiscount(data: DiscountMutationPayload): Promise<Discount> {
  const response = await fetch('/api/discounts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (response.status === 409) throw new Error('discount_code_in_use');
  if (!response.ok) throw new Error(`Could not create discount (HTTP ${response.status})`);
  return response.json() as Promise<Discount>;
}

export async function updateDiscount(id: string, data: DiscountMutationPayload): Promise<Discount> {
  const response = await fetch(`/api/discounts/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (response.status === 409) throw new Error('discount_code_in_use');
  if (!response.ok) throw new Error(`Could not update discount (HTTP ${response.status})`);
  return response.json() as Promise<Discount>;
}
