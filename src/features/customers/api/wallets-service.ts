export interface CustomerWallet {
  currency: string;
  balance: number;
}

export interface CustomerWalletEntry {
  id: string;
  created_at: string;
  currency: string;
  amount: number;
  is_credit: boolean;
  event_type: string;
  before_balance: number;
  after_balance: number;
  reason: string;
  reference_object_id: string;
}

export interface CustomerWalletsResponse {
  wallets: CustomerWallet[];
  total_balance_usd: number;
  items: CustomerWalletEntry[];
  page: number;
  page_size: number;
  has_more: boolean;
  customer_linked: boolean;
}

export async function getCustomerWallets(
  customerId: string,
  page: number,
  pageSize: number,
  currency: string
): Promise<CustomerWalletsResponse> {
  const query = new URLSearchParams({ page: String(page), page_size: String(pageSize) });
  if (currency) query.set('currency', currency);
  const response = await fetch(
    `/api/customers/${encodeURIComponent(customerId)}/wallets?${query.toString()}`,
    { cache: 'no-store' }
  );
  if (!response.ok) throw new Error(`Could not load customer wallets (HTTP ${response.status})`);
  return (await response.json()) as CustomerWalletsResponse;
}

export async function adjustCustomerWallet(
  customerId: string,
  input: {
    amount: number;
    currency: string;
    entry_type: 'credit' | 'debit';
    reason: string;
    idempotency_key: string;
  }
) {
  const response = await fetch(`/api/customers/${encodeURIComponent(customerId)}/wallets`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(input)
  });
  if (!response.ok) throw new Error(`Could not adjust customer wallet (HTTP ${response.status})`);
}
