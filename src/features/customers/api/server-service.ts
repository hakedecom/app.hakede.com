import 'server-only';

import { internalApiRequest } from '@/lib/internal-api';
import type { CustomerFilters, CustomersResponse } from './types';

export async function getCustomersServer(filters: CustomerFilters): Promise<CustomersResponse> {
  const params = new URLSearchParams({ page: String(filters.page), limit: String(filters.limit) });
  if (filters.name) params.set('name', filters.name);
  if (filters.email) params.set('email', filters.email);
  if (filters.createdAtFrom) params.set('created_at_gte', filters.createdAtFrom);
  if (filters.createdAtTo) params.set('created_at_lte', filters.createdAtTo);
  if (filters.before) params.set('before', filters.before);
  const response = await internalApiRequest(`/customers?${params.toString()}`);
  if (!response.ok) throw new Error(`Could not load customers (HTTP ${response.status})`);
  return (await response.json()) as CustomersResponse;
}
