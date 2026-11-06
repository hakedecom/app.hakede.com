export interface Payment {
  id: string;
  created_at: string;
  currency: string;
  total_amount: number;
  customer_email: string;
  customer_name: string;
  payment_method: string;
  payment_method_type: string;
  payment_provider: string;
  card_network: string;
  card_last_four: string;
  status: string;
  refund_status: string;
  dispute_status: string;
  subscription_id: string;
  is_subscription: boolean;
  brand_id: string;
  invoice_id: string;
  invoice_url: string;
  digital_products_delivered: boolean;
  has_license_key: boolean;
}

export interface PaymentsResponse {
  items: Payment[];
  page: number;
  page_size: number;
  has_more: boolean;
  brand_linked: boolean;
}

export interface PaymentFilters {
  page: number;
  pageSize: number;
  status?: string;
  currency?: string;
  from?: string;
  to?: string;
}

export interface PaymentLineItem {
  id: string;
  name: string;
  description: string;
  amount: number;
  tax: number;
  refundable_amount: number;
}

export interface PaymentDetail {
  id: string;
  created_at: string;
  updated_at: string;
  currency: string;
  total_amount: number;
  settlement_amount: number;
  settlement_currency: string;
  settlement_tax: number;
  tax: number;
  status: string;
  refund_status: string;
  payment_method: string;
  payment_method_type: string;
  card_network: string;
  card_last_four: string;
  card_type: string;
  card_issuing_country: string;
  customer_id: string;
  customer_name: string;
  customer_email: string;
  subscription_id: string;
  is_subscription: boolean;
  business_id: string;
  brand_id: string;
  invoice_url: string;
  error_code: string;
  error_message: string;
  line_items: PaymentLineItem[];
}
