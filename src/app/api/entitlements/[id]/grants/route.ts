import { internalApiRequest } from '@/lib/internal-api';

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const search = new URL(request.url).search;
  const response = await internalApiRequest(
    `/entitlements/${encodeURIComponent(id)}/grants${search}`,
    { headers: { 'X-Hakede-Dashboard': '1' } }
  );
  return new Response(response.body, {
    status: response.status,
    headers: { 'content-type': 'application/json' }
  });
}
