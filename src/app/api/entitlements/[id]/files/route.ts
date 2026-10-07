import { internalApiRequest } from '@/lib/internal-api';

export const runtime = 'nodejs';

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const response = await internalApiRequest(`/entitlements/${encodeURIComponent(id)}/files`, {
    method: 'GET'
  });
  return new Response(response.body, {
    status: response.status,
    headers: { 'content-type': 'application/json' }
  });
}
