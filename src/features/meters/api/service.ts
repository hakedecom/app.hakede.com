import type { MeterMutationPayload, MetersResponse } from './types';

export async function getMeters(): Promise<MetersResponse> {
  const response = await fetch('/api/meters', { cache: 'no-store' });
  if (!response.ok) throw new Error(`Could not load meters (HTTP ${response.status})`);
  return response.json() as Promise<MetersResponse>;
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
