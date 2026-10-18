import type {
  Entitlement,
  EntitlementFile,
  EntitlementGrant,
  EntitlementInput,
  EntitlementGrantStatus,
  StagedEntitlementFile
} from './types';

export type EntitlementsResponse = {
  items: Entitlement[];
  total: number;
  next_cursor: string | null;
};
export type EntitlementGrantsResponse = {
  items: EntitlementGrant[];
  total: number;
  next_cursor: string | null;
};

export async function getEntitlementGrants(
  id: string,
  options: { search?: string; status?: EntitlementGrantStatus | 'all'; before?: string } = {}
): Promise<EntitlementGrantsResponse> {
  const params = new URLSearchParams({ limit: '25' });
  if (options.search) params.set('search', options.search);
  if (options.status && options.status !== 'all') params.set('status', options.status);
  if (options.before) params.set('before', options.before);
  const response = await fetch(
    `/api/entitlements/${encodeURIComponent(id)}/grants?${params.toString()}`,
    { cache: 'no-store' }
  );
  if (!response.ok) throw new Error(`Could not load entitlement grants (HTTP ${response.status})`);
  return response.json() as Promise<EntitlementGrantsResponse>;
}

export async function getEntitlements(before?: string): Promise<EntitlementsResponse> {
  const query = before ? `?before=${encodeURIComponent(before)}` : '';
  const response = await fetch(`/api/entitlements${query}`, { cache: 'no-store' });
  if (!response.ok) throw new Error(`Could not load entitlements (HTTP ${response.status})`);
  return response.json() as Promise<EntitlementsResponse>;
}

export async function createEntitlement(data: EntitlementInput): Promise<Entitlement> {
  const response = await fetch('/api/entitlements', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!response.ok)
    throw new Error(await entitlementErrorMessage(response, 'Could not create entitlement'));
  return response.json() as Promise<Entitlement>;
}

export async function updateEntitlement(id: string, data: EntitlementInput): Promise<Entitlement> {
  const response = await fetch(`/api/entitlements/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!response.ok)
    throw new Error(await entitlementErrorMessage(response, 'Could not update entitlement'));
  return response.json() as Promise<Entitlement>;
}

async function entitlementErrorMessage(response: Response, fallback: string) {
  try {
    const body = (await response.json()) as { error?: { message?: string } };
    if (body.error?.message) return body.error.message;
  } catch {
    // Keep the generic message when the response is not JSON.
  }
  return `${fallback} (HTTP ${response.status})`;
}

export async function deleteEntitlement(id: string) {
  const response = await fetch(`/api/entitlements/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!response.ok) throw new Error(`Could not delete entitlement (HTTP ${response.status})`);
}

export async function getEntitlement(id: string): Promise<Entitlement> {
  const response = await fetch(`/api/entitlements/${encodeURIComponent(id)}`, {
    cache: 'no-store'
  });
  if (!response.ok) throw new Error(`Could not load entitlement (HTTP ${response.status})`);
  return response.json() as Promise<Entitlement>;
}

export async function getEntitlementFiles(id: string): Promise<EntitlementFile[]> {
  const response = await fetch(`/api/entitlements/${encodeURIComponent(id)}/files`, {
    cache: 'no-store'
  });
  if (!response.ok) throw new Error(`Could not load entitlement files (HTTP ${response.status})`);
  return response.json() as Promise<EntitlementFile[]>;
}

export function getEntitlementFileDownloadUrl(entitlementId: string, fileId: string) {
  return `/api/entitlements/${encodeURIComponent(entitlementId)}/files/${encodeURIComponent(fileId)}`;
}

export function uploadEntitlementFile(
  file: File,
  onProgress?: (progress: number) => void
): Promise<StagedEntitlementFile> {
  const formData = new FormData();
  formData.set('file', file, file.name);
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('POST', '/api/entitlements/files');
    request.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable) onProgress?.(Math.round((event.loaded / event.total) * 100));
    });
    request.addEventListener('load', () => {
      if (request.status < 200 || request.status >= 300) {
        reject(new Error(`Could not upload entitlement file (HTTP ${request.status})`));
        return;
      }
      try {
        resolve(JSON.parse(request.responseText) as StagedEntitlementFile);
      } catch {
        reject(new Error('Could not read uploaded entitlement file response'));
      }
    });
    request.addEventListener('error', () => reject(new Error('Could not upload entitlement file')));
    request.addEventListener('abort', () =>
      reject(new Error('Entitlement file upload was cancelled'))
    );
    request.send(formData);
  });
}

export async function cleanupEntitlementFiles(files: StagedEntitlementFile[]) {
  if (files.length === 0) return;
  await fetch('/api/entitlements/files', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ files })
  });
}
