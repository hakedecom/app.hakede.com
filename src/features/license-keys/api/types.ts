export interface LicenseKey {
  id: string;
  key: string;
  business_id: string;
  brand_id: string;
  customer_id: string;
  product_id: string;
  product_type: string;
  status: 'active' | 'disabled' | 'expired';
  source: 'auto' | 'import' | 'manual';
  activations_limit: number | null;
  instances_count: number;
  expires_at: string | null;
  created_at: string;
  payment_id: string | null;
  subscription_id: string | null;
}

export interface LicenseKeyInstance {
  id: string;
  business_id: string;
  license_key_id: string;
  name: string;
  created_at: string;
  status: 'active' | 'deactivated';
}

export interface LicenseFilters {
  page: number;
  limit: number;
  status?: string;
  productId?: string;
  customerId?: string;
  createdAtFrom?: string;
  createdAtTo?: string;
  before?: string;
}

export interface LicensePage<T> {
  items: T[];
  total: number;
  next_cursor: string | null;
}

export interface LicenseCustomer {
  id: string;
  name: string;
  email: string;
  phoneNumber: string | null;
}

export interface CreateLicenseInput {
  key: string;
  product_id: string;
  customer_id: string;
  activations_limit: number | null;
  expires_at: string | null;
}
