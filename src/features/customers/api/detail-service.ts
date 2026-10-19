import 'server-only';

import { internalApiRequest } from '@/lib/internal-api';
import type { CustomerResponse } from './types';

export async function getCustomerServer(id: string): Promise<CustomerResponse | null> {
  const response = await internalApiRequest(`/customers/${encodeURIComponent(id)}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Could not load customer (HTTP ${response.status})`);
  return (await response.json()) as CustomerResponse;
}
