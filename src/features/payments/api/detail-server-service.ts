import 'server-only';

import { internalApiRequest } from '@/lib/internal-api';
import type { PaymentDetail } from './types';

export async function getPaymentServer(id: string): Promise<PaymentDetail | null> {
  const response = await internalApiRequest(`/payments/${encodeURIComponent(id)}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Could not load payment (HTTP ${response.status})`);
  return (await response.json()) as PaymentDetail;
}
