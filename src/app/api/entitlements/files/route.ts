import { internalApiRequest } from '@/lib/internal-api';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  if (!request.body) return new Response('File is required', { status: 422 });
  const contentType = request.headers.get('content-type');
  if (!contentType?.startsWith('multipart/form-data;')) {
    return new Response('Multipart file is required', { status: 422 });
  }
  const response = await internalApiRequest('/entitlements/files', {
    method: 'POST',
    body: request.body,
    headers: { 'Content-Type': contentType },
    duplex: 'half'
  } as RequestInit & { duplex: 'half' });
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
