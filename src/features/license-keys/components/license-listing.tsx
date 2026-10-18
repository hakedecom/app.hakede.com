import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { getQueryClient } from '@/lib/query-client';
import { internalApiRequest } from '@/lib/internal-api';
import { licenseKeys, licensesQueryOptions } from '../api/queries';
import type { LicenseKey, LicensePage } from '../api/types';
import type { LicenseFilters } from '../api/types';
import { licenseParams } from '../api/service';
import { LicenseTable } from './license-table';

export default async function LicenseListing({ filters }: { filters: LicenseFilters }) {
  const queryClient = getQueryClient();
  void queryClient.prefetchQuery({
    ...licensesQueryOptions(filters),
    queryKey: licenseKeys.list(filters),
    queryFn: async () => {
      const response = await internalApiRequest(`/license_keys?${licenseParams(filters)}`);
      if (!response.ok) throw new Error('Could not load license keys');
      return (await response.json()) as LicensePage<LicenseKey>;
    }
  });
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <LicenseTable />
    </HydrationBoundary>
  );
}
