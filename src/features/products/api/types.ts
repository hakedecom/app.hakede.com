export interface Product {
  id: string;
  name: string;
  description: string | null;
  product_type: 'one_time' | 'subscription' | 'usage';
  status: 'draft' | 'active' | 'archived';
  tax_category: string;
  brand_id: string | null;
  brand_name: string | null;
  price: number;
  currency: string;
  discount_percent: number;
  tax_inclusive?: boolean;
  purchasing_power_parity?: boolean;
  card_optional?: boolean;
  pay_what_you_want?: boolean;
  suggested_amount?: number;
  payment_frequency_count?: number;
  payment_frequency_interval?: 'Day' | 'Week' | 'Month' | 'Year';
  subscription_period_count?: number;
  subscription_period_interval?: 'Day' | 'Week' | 'Month' | 'Year';
  trial_period_days?: number;
  trial_amount?: number;
  pricing_mode?: 'by_country' | 'by_currency';
  country_prices?: Array<{ country: string; currency: string; amount: number }>;
  currency_prices?: Array<{ currency: string; amount: number }>;
  addon_ids?: string[];
  meter_ids?: string[];
  meter_configs?: Array<{
    meter_id: string;
    free_threshold: number;
    bill_in_credits: boolean;
    credit_id?: string;
    price_per_unit: number;
    units_per_credit: number;
  }>;
  credit_entitlements?: ProductCreditEntitlement[];
  org_id?: string;
  organization_id?: string;
  image_url?: string;
  image_name?: string;
  image_data?: string;
  image_content_type?: string;
  metadata?: Record<string, string>;
  created_at: string;
  updated_at: string;
}

export type ProductFilters = {
  page?: number;
  limit?: number;
  categories?: string;
  search?: string;
  productType?: 'one_time' | 'subscription' | 'usage';
  status?: 'draft' | 'active' | 'archived';
  brandId?: string;
  view?: 'active' | 'archived';
  before?: string;
};

export type ProductsResponse = {
  items: Product[];
  total: number;
  active_total: number;
  archived_total: number;
  next_cursor: string | null;
};

export type ProductByIdResponse = Product;

export type ProductMutationPayload = {
  name: string;
  brand_id?: string;
  tax_category: string;
  description?: string;
  price: {
    type: 'one_time' | 'recurring' | 'usage';
    currency: string;
    amount: number;
    discount_percent?: number;
    tax_inclusive?: boolean;
    purchasing_power_parity?: boolean;
    card_optional?: boolean;
    payment_frequency_count?: number;
    payment_frequency_interval?: 'Day' | 'Week' | 'Month' | 'Year';
    subscription_period_count?: number;
    subscription_period_interval?: 'Day' | 'Week' | 'Month' | 'Year';
    trial_period_days?: number;
    trial_amount?: number;
    suggested_amount?: number;
    pay_what_you_want?: boolean;
    pricing_mode?: 'by_country' | 'by_currency';
  };
  metadata?: Record<string, string>;
  addon_ids?: string[];
  meter_ids?: string[];
  meter_configs?: Array<{
    meter_id: string;
    free_threshold: number;
    bill_in_credits: boolean;
    credit_id?: string;
    price_per_unit: number;
    units_per_credit: number;
  }>;
  credit_entitlements?: ProductCreditEntitlement[];
  country_prices?: Array<{ country: string; currency: string; amount: number }>;
  currency_prices?: Array<{ currency: string; amount: number }>;
  image_data?: string;
  image_content_type?: string;
  remove_image?: boolean;
};

export type ProductCreditEntitlement = {
  credit_entitlement_id: string;
  credit_name?: string;
  unit_name?: string;
  type?: 'custom' | 'fiat';
  credits_amount: number;
  currency?: string | null;
  expires_after_days?: number | null;
  rollover_enabled?: boolean;
  max_rollover_count?: number | null;
  overage_enabled?: boolean;
  overage_behavior?: string | null;
  proration_behavior?: string | null;
  low_balance_threshold_percent?: number | null;
  trial_credits_expire_after_trial?: boolean;
  metadata?: Record<string, string>;
  overage_limit?: number | null;
  price_per_unit?: number | null;
  rollover_percentage?: number | null;
  rollover_timeframe_count?: number | null;
  rollover_timeframe_interval?: string | null;
  trial_credits?: number | null;
};
