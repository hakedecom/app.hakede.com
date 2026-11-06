import type { PaymentsResponse } from '@/features/payments/api/types';

export async function getCustomerPayments(
  customerId: string,
  page: number,
  pageSize: number,
  status?: string
): Promise<PaymentsResponse> {
  const query = new URLSearchParams({ page: String(page), page_size: String(pageSize) });
  if (status) query.set('status', status);
  const response = await fetch(
    `/api/customers/${encodeURIComponent(customerId)}/payments?${query.toString()}`,
    { cache: 'no-store' }
  );
  if (!response.ok) throw new Error(`Could not load customer payments (HTTP ${response.status})`);
  return (await response.json()) as PaymentsResponse;
}
