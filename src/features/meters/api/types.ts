export const METER_AGGREGATION_TYPES = ['count', 'sum', 'max', 'last'] as const;
export type MeterAggregationType = (typeof METER_AGGREGATION_TYPES)[number];

export const METER_OPERATORS = [
  'equals',
  'not_equals',
  'greater_than',
  'greater_than_or_equals',
  'less_than',
  'less_than_or_equals',
  'contains',
  'does_not_contain'
] as const;
export type MeterOperator = (typeof METER_OPERATORS)[number];

export type MeterCondition = {
  key: string;
  operator: MeterOperator;
  value: string | number | boolean;
  value_type: 'string' | 'number' | 'boolean';
};

export type MeterFilterGroup = {
  conjunction: 'and' | 'or';
  clauses: MeterCondition[];
};

export type MeterFilter = {
  conjunction: 'and' | 'or';
  groups: MeterFilterGroup[];
};

export type Meter = {
  id: string;
  name: string;
  description: string;
  event_name: string;
  measurement_unit: string;
  aggregation: {
    type: MeterAggregationType;
    key?: string;
  };
  filter?: MeterFilter;
  filter_enabled?: boolean;
  status: 'active' | 'archived';
  created_at: string;
  updated_at: string;
};

export type MetersResponse = {
  items: Meter[];
  total: number;
  next_cursor: string | null;
};

export type MeterEvent = {
  eventId: string;
  eventName: string;
  customerId: string;
  timestamp: string;
  ingestedAt: string;
};

export type MeterEventsResponse = {
  items: MeterEvent[];
  total: number;
};

export type MeterCustomer = {
  customer_email: string;
  customer_id: string;
  subscription_id: string;
  free_threshold: number;
  currency: string;
  price_per_unit: string;
  last_submitted_event_timestamp: string | null;
  total_price: string;
  consumed_units: string;
  chargeable_units: string;
};

export type MeterCustomersResponse = {
  items: MeterCustomer[];
  total: number;
};

export type MeterUsagePoint = {
  date: string;
  quantity: number;
};

export type MeterUsageResponse = {
  items: MeterUsagePoint[];
  total: number;
  allTime: number;
};

export type MeterMutationPayload = {
  id?: string;
  name: string;
  description?: string;
  event_name: string;
  measurement_unit: string;
  aggregation_type: MeterAggregationType;
  aggregation_key?: string;
  filter_enabled: boolean;
  filter: MeterFilter;
};
