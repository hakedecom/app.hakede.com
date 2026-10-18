import { queryOptions } from '@tanstack/react-query';
import { getLicenseCustomers, getLicenseInstances, getLicenseKey, getLicenseKeys } from './service';
import type { LicenseFilters } from './types';

export const licenseKeys = {
  all: ['license-keys'] as const,
  list: (filters: LicenseFilters) => [...licenseKeys.all, 'list', filters] as const,
  detail: (id: string) => [...licenseKeys.all, 'detail', id] as const,
  instances: (id: string, page: number, limit: number, before?: string) =>
    [...licenseKeys.all, 'instances', id, page, limit, before] as const,
  customers: (search: string) => [...licenseKeys.all, 'customers', search] as const
};

export const licensesQueryOptions = (filters: LicenseFilters) =>
  queryOptions({ queryKey: licenseKeys.list(filters), queryFn: () => getLicenseKeys(filters) });

export const licenseQueryOptions = (id: string) =>
  queryOptions({ queryKey: licenseKeys.detail(id), queryFn: () => getLicenseKey(id) });

export const licenseInstancesQueryOptions = (
  id: string,
  page: number,
  limit: number,
  before?: string
) =>
  queryOptions({
    queryKey: licenseKeys.instances(id, page, limit, before),
    queryFn: () => getLicenseInstances(id, page, limit, before)
  });

export const licenseCustomersQueryOptions = (search: string) =>
  queryOptions({
    queryKey: licenseKeys.customers(search),
    queryFn: () => getLicenseCustomers(search)
  });
