export interface Customer {
  id: string;
  name: string | null;
  email: string | null;
  phoneNumber: string | null;
  createdAt: string;
}

export interface CustomerFilters {
  page: number;
  limit: number;
  name?: string;
  email?: string;
  createdAtFrom?: string;
  createdAtTo?: string;
  before?: string;
}

export interface CustomersResponse {
  items: Customer[];
  total: number;
  next_cursor: string | null;
}

export type CustomerResponse = Customer;
