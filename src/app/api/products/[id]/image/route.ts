import { internalApiRequest } from '@/lib/internal-api';
import { NextResponse } from 'next/server';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const response = await internalApiRequest(`/products/${encodeURIComponent(id)}/image`, {
    method: 'GET'
  });
  return new NextResponse(response.body, {
    status: response.status,
    headers: {
      'cache-control': 'private, max-age=300',
      'content-type': response.headers.get('content-type') ?? 'application/octet-stream'
    }
  });
}
