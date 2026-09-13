import { internalApiRequest } from '@/lib/internal-api';
import { NextRequest, NextResponse } from 'next/server';

type Params = { params: Promise<{ id: string }> };

async function proxy(request: NextRequest, { params }: Params, method?: string) {
  const { id } = await params;
  const response = await internalApiRequest(`/products/${encodeURIComponent(id)}`, {
    method: method ?? request.method,
    ...(method !== 'DELETE' && {
      body: await request.text(),
      headers: { 'Content-Type': 'application/json' }
    })
  });
  return new NextResponse(await response.text(), {
    status: response.status,
    headers: { 'content-type': 'application/json' }
  });
}

export async function GET(request: NextRequest, context: Params) {
  return proxy(request, context, 'GET');
}
export async function PATCH(request: NextRequest, context: Params) {
  return proxy(request, context, 'PATCH');
}
export async function DELETE(request: NextRequest, context: Params) {
  return proxy(request, context, 'DELETE');
}
