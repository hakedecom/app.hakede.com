import { internalApiRequest } from '@/lib/internal-api';
import { NextResponse } from 'next/server';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const response = await internalApiRequest(`/license_key_instances/${encodeURIComponent(id)}`);
  return new NextResponse(await response.text(), {
    status: response.status,
    headers: { 'content-type': 'application/json' }
  });
}

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const response = await internalApiRequest(`/license_key_instances/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: await request.text()
  });
  return new NextResponse(await response.text(), {
    status: response.status,
    headers: { 'content-type': 'application/json' }
  });
}
