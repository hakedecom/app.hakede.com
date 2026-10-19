import type { CustomerFilters, CustomersResponse } from './types';
import { normalizePageSize } from '@/lib/pagination';

export async function getCustomers(filters: CustomerFilters): Promise<CustomersResponse> {
  const params = new URLSearchParams({
    page: String(filters.page),
    limit: String(normalizePageSize(filters.limit))
  });
  if (filters.name) params.set('name', filters.name);
  if (filters.email) params.set('email', filters.email);
  if (filters.createdAtFrom) params.set('created_at_gte', filters.createdAtFrom);
  if (filters.createdAtTo) params.set('created_at_lte', filters.createdAtTo);
  if (filters.before) params.set('before', filters.before);
  const path = `/api/customers?${params.toString()}`;
  const baseUrl =
    typeof window !== 'undefined'
      ? window.location.origin
      : (process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000');
  const response = await fetch(new URL(path, baseUrl), { cache: 'no-store' });
  if (!response.ok) throw new Error(`Could not load customers (HTTP ${response.status})`);
  return (await response.json()) as CustomersResponse;
}
