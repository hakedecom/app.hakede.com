import { queryOptions } from '@tanstack/react-query';
import { getPayments } from './service';
import type { PaymentFilters } from './types';

export const paymentKeys = {
  all: ['payments'] as const,
  list: (filters: PaymentFilters) => [...paymentKeys.all, 'list', filters] as const
};

export const paymentsQueryOptions = (filters: PaymentFilters) =>
  queryOptions({
    queryKey: paymentKeys.list(filters),
    queryFn: () => getPayments(filters)
  });
