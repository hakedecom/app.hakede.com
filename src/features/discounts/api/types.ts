export type DiscountType = 'percentage' | 'flat';
export type DiscountStatus = 'active' | 'disabled' | 'archived' | 'expired';
export type CustomerEligibility = 'any' | 'first_time' | 'existing' | 'specific';

export interface DiscountCurrencyOption {
  currency: string;
  minimum_subtotal?: number;
  amount?: number;
  max_amount_possible?: number | null;
  is_default?: boolean;
}

export interface Discount {
  id: string;
  public_id?: string;
  name: string;
  code: string;
  discount_type: DiscountType;
  amount_bps: number;
  currency?: string | null;
  status: DiscountStatus;
  starts_at?: string | null;
  ends_at?: string | null;
  subscription_cycles?: number | null;
  usage_limit?: number | null;
  per_customer_usage_limit?: number | null;
  times_used: number;
  customer_eligibility: CustomerEligibility;
  preserve_on_plan_change: boolean;
  product_ids?: string[];
  customer_ids?: string[];
  currency_options?: DiscountCurrencyOption[];
  metadata?: Record<string, string>;
  created_at: string;
}

export interface DiscountFilters {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
}

export interface DiscountsResponse {
  items: Discount[];
  total: number;
  active_total: number;
  expired_total: number;
  redeemed_total: number;
}

export interface DiscountMutationPayload {
  name: string;
  code: string;
  discount_type: DiscountType;
  amount_bps: number;
  currency?: string;
  currency_options?: DiscountCurrencyOption[];
  product_ids?: string[];
  customer_ids?: string[];
  customer_eligibility: CustomerEligibility;
  starts_at?: string;
  ends_at?: string;
  subscription_cycles?: number;
  usage_limit?: number;
  per_customer_usage_limit?: number;
  minimum_order_value?: DiscountCurrencyOption[];
  preserve_on_plan_change: boolean;
  metadata: Record<string, string>;
}
