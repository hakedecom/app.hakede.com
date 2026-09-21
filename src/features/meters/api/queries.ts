import { queryOptions } from '@tanstack/react-query';
import { getMeters } from './service';

export const meterKeys = {
  all: ['meters'] as const,
  list: (view: 'active' | 'archived') => ['meters', view] as const
};

export const metersQueryOptions = (view: 'active' | 'archived' = 'active') =>
  queryOptions({
    queryKey: meterKeys.list(view),
    queryFn: () => getMeters(view)
  });
