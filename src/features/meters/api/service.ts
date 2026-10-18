import type {
  MeterCustomersResponse,
  MeterEventsResponse,
  MeterMutationPayload,
  MetersResponse,
  MeterUsageResponse
} from './types';

export async function getMeters(
  view: 'active' | 'archived' = 'active',
  options: { before?: string; search?: string; ids?: string[] } = {}
): Promise<MetersResponse> {
  const params = new URLSearchParams({ view, limit: '50' });
  if (options.before) params.set('before', options.before);
  if (options.search) params.set('search', options.search);
  if (options.ids?.length) params.set('ids', options.ids.slice(0, 50).join(','));
  const response = await fetch(`/api/meters?${params}`, { cache: 'no-store' });
  if (!response.ok) throw new Error(`Could not load meters (HTTP ${response.status})`);
  return response.json() as Promise<MetersResponse>;
}

export async function getMeterEvents(id: string): Promise<MeterEventsResponse> {
  const response = await fetch(`/api/meters/${encodeURIComponent(id)}/events`, {
    cache: 'no-store'
  });
  if (!response.ok) throw new Error(`Could not load meter events (HTTP ${response.status})`);
  return response.json() as Promise<MeterEventsResponse>;
}

export async function getMeterCustomers(id: string): Promise<MeterCustomersResponse> {
  const response = await fetch(`/api/meters/${encodeURIComponent(id)}/customers`, {
    cache: 'no-store'
  });
  if (!response.ok) throw new Error(`Could not load meter customers (HTTP ${response.status})`);
  return response.json() as Promise<MeterCustomersResponse>;
}

export async function getMeterUsage(
  id: string,
  range: { from: string; to: string }
): Promise<MeterUsageResponse> {
  const query = new URLSearchParams(range);
  const response = await fetch(`/api/meters/${encodeURIComponent(id)}/usage?${query}`, {
    cache: 'no-store'
  });
  if (!response.ok) throw new Error(`Could not load meter usage (HTTP ${response.status})`);
  return response.json() as Promise<MeterUsageResponse>;
}

export async function updateMeter(id: string, payload: MeterMutationPayload) {
  const response = await fetch('/api/meters', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, id })
  });
  if (!response.ok) throw new Error(`Could not update meter (HTTP ${response.status})`);
  return response.json();
}

export async function archiveMeter(id: string) {
  const response = await fetch(`/api/meters/${encodeURIComponent(id)}/archive`, { method: 'POST' });
  if (!response.ok) throw new Error(`Could not archive meter (HTTP ${response.status})`);
}

export async function unarchiveMeter(id: string) {
  const response = await fetch(`/api/meters/${encodeURIComponent(id)}/unarchive`, {
    method: 'POST'
  });
  if (!response.ok) throw new Error(`Could not restore meter (HTTP ${response.status})`);
}

export async function createMeter(payload: MeterMutationPayload) {
  const response = await fetch('/api/meters', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!response.ok) throw new Error(`Could not create meter (HTTP ${response.status})`);
  return response.json();
}
