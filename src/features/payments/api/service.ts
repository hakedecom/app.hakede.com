import type { PaymentDetail, PaymentFilters, PaymentsResponse } from './types';

export async function getPayments(filters: PaymentFilters): Promise<PaymentsResponse> {
  const params = new URLSearchParams({
    page: String(filters.page),
    page_size: String(filters.pageSize)
  });
  if (filters.status) params.set('status', filters.status);
  if (filters.currency) params.set('currency', filters.currency);
  if (filters.from) params.set('from', filters.from);
  if (filters.to) params.set('to', filters.to);
  const response = await fetch(`/api/payments?${params.toString()}`, { cache: 'no-store' });
  if (!response.ok) throw new Error(`Could not load payments (HTTP ${response.status})`);
  return (await response.json()) as PaymentsResponse;
}

export async function getPayment(id: string): Promise<PaymentDetail> {
  const response = await fetch(`/api/payments/${encodeURIComponent(id)}`, { cache: 'no-store' });
  if (!response.ok) throw new Error(`Could not load payment (HTTP ${response.status})`);
  return (await response.json()) as PaymentDetail;
}

export async function initiatePaymentRefund(id: string): Promise<void> {
  const response = await fetch(`/api/payments/${encodeURIComponent(id)}`, {
    method: 'POST',
    cache: 'no-store'
  });
  if (!response.ok) throw new Error(`Could not initiate refund (HTTP ${response.status})`);
}
