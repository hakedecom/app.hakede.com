import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { getQueryClient } from '@/lib/query-client';
import { internalApiRequest } from '@/lib/internal-api';
import { licenseInstancesQueryOptions, licenseQueryOptions } from '../api/queries';
import type { LicenseKey, LicenseKeyInstance, LicensePage } from '../api/types';
import { LicenseDetail } from './license-detail';

interface LicenseDetailListingProps {
  id: string;
  page: number;
  limit: number;
}

export default async function LicenseDetailListing({ id, page, limit }: LicenseDetailListingProps) {
  const queryClient = getQueryClient();
  void queryClient.prefetchQuery({
    ...licenseQueryOptions(id),
    queryFn: async () => {
      const response = await internalApiRequest(`/license_keys/${encodeURIComponent(id)}`);
      if (!response.ok) throw new Error('Could not load license key');
      return (await response.json()) as LicenseKey;
    }
  });
  void queryClient.prefetchQuery({
    ...licenseInstancesQueryOptions(id, page, limit),
    queryFn: async () => {
      const params = new URLSearchParams({
        license_key_id: id,
        page: String(page),
        limit: String(limit)
      });
      const response = await internalApiRequest(`/license_key_instances?${params}`);
      if (!response.ok) throw new Error('Could not load license instances');
      return (await response.json()) as LicensePage<LicenseKeyInstance>;
    }
  });
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <LicenseDetail id={id} />
    </HydrationBoundary>
  );
}
