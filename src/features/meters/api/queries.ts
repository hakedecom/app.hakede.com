import { queryOptions } from '@tanstack/react-query';
import { getMeterCustomers, getMeterEvents, getMeterUsage, getMeters } from './service';

export const meterKeys = {
  all: ['meters'] as const,
  list: (view: 'active' | 'archived') => ['meters', view] as const,
  events: (meterId: string) => ['meters', meterId, 'events'] as const,
  customers: (meterId: string) => ['meters', meterId, 'customers'] as const,
  usage: (meterId: string, from: string, to: string) =>
    ['meters', meterId, 'usage', from, to] as const
};

export const metersQueryOptions = (view: 'active' | 'archived' = 'active') =>
  queryOptions({
    queryKey: meterKeys.list(view),
    queryFn: () => getMeters(view)
  });

export const meterEventsQueryOptions = (meterId: string) =>
  queryOptions({
    queryKey: meterKeys.events(meterId),
    queryFn: () => getMeterEvents(meterId),
    enabled: Boolean(meterId)
  });

export const meterCustomersQueryOptions = (meterId: string) =>
  queryOptions({
    queryKey: meterKeys.customers(meterId),
    queryFn: () => getMeterCustomers(meterId),
    enabled: Boolean(meterId)
  });

export const meterUsageQueryOptions = (meterId: string, range: { from: string; to: string }) =>
  queryOptions({
    queryKey: meterKeys.usage(meterId, range.from, range.to),
    queryFn: () => getMeterUsage(meterId, range),
    enabled: Boolean(meterId && range.from && range.to)
  });
