import { queryOptions } from '@tanstack/react-query';
import { getMeters } from './service';

export const meterKeys = { all: ['meters'] as const };

export const metersQueryOptions = () =>
  queryOptions({
    queryKey: meterKeys.all,
    queryFn: getMeters
  });
