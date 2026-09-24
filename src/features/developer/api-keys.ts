'use client';

export interface APIKey {
  id: string;
  name: string;
  environment: APIKeyEnvironment;
  writeEnabled: boolean;
  createdAt: string;
}
export type APIKeyEnvironment = 'live' | 'test';
export interface CreatedAPIKey {
  id: string;
  publicId: string;
  name: string;
  environment: APIKeyEnvironment;
  secret: string;
  writeEnabled: boolean;
}

export async function getAPIKeys(environment: APIKeyEnvironment): Promise<APIKey[]> {
  const response = await fetch(`/api/api-keys?environment=${environment}`);
  if (!response.ok) throw new Error(`Could not load API keys (HTTP ${response.status})`);
  return ((await response.json()) as { items: APIKey[] }).items;
}

export async function createAPIKey(input: {
  name: string;
  environment: APIKeyEnvironment;
  writeEnabled: boolean;
}): Promise<CreatedAPIKey> {
  const response = await fetch('/api/api-keys', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input)
  });
  if (!response.ok) throw new Error(`Could not create API key (HTTP ${response.status})`);
  return (await response.json()) as CreatedAPIKey;
}

export async function revokeAPIKey(id: string): Promise<void> {
  const response = await fetch(`/api/api-keys?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!response.ok) throw new Error(`Could not delete API key (HTTP ${response.status})`);
}
