import { internalApiRequest } from '@/lib/internal-api';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const response = await internalApiRequest('/entitlements/files', {
    method: 'POST',
    body: await request.formData()
  });
  return new Response(response.body, {
    status: response.status,
    headers: { 'content-type': 'application/json' }
  });
}

export async function DELETE(request: Request) {
  const response = await internalApiRequest('/entitlements/files', {
    method: 'DELETE',
    body: await request.text(),
    headers: { 'Content-Type': 'application/json' }
  });
  return new Response(response.body, { status: response.status });
}
