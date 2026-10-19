import { queryOptions } from '@tanstack/react-query';
import { getDiscountById, getDiscounts } from './service';
import type { DiscountFilters } from './types';

export const discountKeys = {
  all: ['discounts'] as const,
  list: (filters: DiscountFilters) => [...discountKeys.all, 'list', filters] as const,
  detail: (id: string) => [...discountKeys.all, 'detail', id] as const
};

export const discountsQueryOptions = (filters: DiscountFilters) =>
  queryOptions({ queryKey: discountKeys.list(filters), queryFn: () => getDiscounts(filters) });

export const discountByIdOptions = (id: string) =>
  queryOptions({ queryKey: discountKeys.detail(id), queryFn: () => getDiscountById(id) });
