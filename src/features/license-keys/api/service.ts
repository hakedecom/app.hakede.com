import type {
  CreateLicenseInput,
  LicenseCustomer,
  LicenseFilters,
  LicenseKey,
  LicenseKeyInstance,
  LicensePage
} from './types';

async function read<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as {
      error?: string | { message?: string };
    };
    const message = typeof body.error === 'string' ? body.error : body.error?.message;
    throw new Error(message ?? `Request failed (HTTP ${response.status})`);
  }
  return response.json() as Promise<T>;
}

export function licenseParams(filters: LicenseFilters): URLSearchParams {
  const params = new URLSearchParams({ page: String(filters.page), limit: String(filters.limit) });
  if (filters.status) params.set('status', filters.status);
  if (filters.productId) params.set('product_id', filters.productId);
  if (filters.customerId) params.set('customer_id', filters.customerId);
  if (filters.createdAtFrom) params.set('created_at_gte', filters.createdAtFrom);
  if (filters.createdAtTo) params.set('created_at_lte', filters.createdAtTo);
  if (filters.before) params.set('before', filters.before);
  return params;
}

export async function getLicenseKeys(filters: LicenseFilters): Promise<LicensePage<LicenseKey>> {
  return read(await fetch(`/api/license-keys?${licenseParams(filters)}`));
}

export async function getLicenseKey(id: string): Promise<LicenseKey> {
  return read(await fetch(`/api/license-keys/${encodeURIComponent(id)}`));
}

export async function createLicenseKey(input: CreateLicenseInput): Promise<LicenseKey> {
  return read(
    await fetch('/api/license-keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input)
    })
  );
}

export async function updateLicenseKey(
  id: string,
  input: { disabled?: boolean; activations_limit?: number | null; expires_at?: string | null }
): Promise<LicenseKey> {
  return read(
    await fetch(`/api/license-keys/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input)
    })
  );
}

export async function getLicenseInstances(
  id: string,
  page: number,
  limit: number,
  before?: string
): Promise<LicensePage<LicenseKeyInstance>> {
  const params = new URLSearchParams({
    license_key_id: id,
    page: String(page),
    limit: String(limit)
  });
  if (before) params.set('before', before);
  return read(await fetch(`/api/license-key-instances?${params}`));
}

export async function getLicenseCustomers(search = ''): Promise<LicenseCustomer[]> {
  const params = new URLSearchParams({ search });
  const result = await read<{ items: LicenseCustomer[] }>(
    await fetch(`/api/license-customers?${params}`)
  );
  return result.items;
}

export async function createLicenseCustomer(input: {
  name: string;
  email?: string;
  phoneNumber?: string;
}): Promise<LicenseCustomer> {
  return read(
    await fetch('/api/license-customers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input)
    })
  );
}

export async function deactivateLicenseInstance(
  licenseKey: string,
  instanceId: string
): Promise<void> {
  const response = await fetch('/api/licenses/deactivate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ license_key: licenseKey, license_key_instance_id: instanceId })
  });
  if (!response.ok) {
    await read(response);
  }
}

export async function renameLicenseInstance(
  instanceId: string,
  name: string
): Promise<LicenseKeyInstance> {
  return read(
    await fetch(`/api/license-key-instances/${encodeURIComponent(instanceId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name })
    })
  );
}
