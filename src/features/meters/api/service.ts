import type { MeterMutationPayload, MetersResponse } from './types';

export async function getMeters(view: 'active' | 'archived' = 'active'): Promise<MetersResponse> {
  const response = await fetch(`/api/meters?view=${view}`, { cache: 'no-store' });
  if (!response.ok) throw new Error(`Could not load meters (HTTP ${response.status})`);
  return response.json() as Promise<MetersResponse>;
}

export async function updateMeter(id: string, payload: MeterMutationPayload) {
  const response = await fetch(`/api/meters/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!response.ok) throw new Error(`Could not update meter (HTTP ${response.status})`);
  return response.json();
}

export async function archiveMeter(id: string) {
  const response = await fetch(`/api/meters/${encodeURIComponent(id)}/archive`, { method: 'POST' });
  if (!response.ok) throw new Error(`Could not archive meter (HTTP ${response.status})`);
}

export async function restoreMeter(id: string) {
  const response = await fetch(`/api/meters/${encodeURIComponent(id)}/restore`, { method: 'POST' });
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
