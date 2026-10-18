import { internalApiRequest } from '@/lib/internal-api';
import { NextResponse } from 'next/server';

export async function GET(_: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const response = await internalApiRequest(`/entitlements/${encodeURIComponent(id)}`, {
    headers: { 'X-Hakede-Dashboard': '1' }
  });
  return new NextResponse(await response.text(), {
    status: response.status,
    headers: { 'content-type': 'application/json' }
  });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const response = await internalApiRequest(`/entitlements/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: await request.text(),
    headers: { 'Content-Type': 'application/json' }
  });
  return new NextResponse(await response.text(), {
    status: response.status,
    headers: { 'content-type': 'application/json' }
  });
}

export async function DELETE(_: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const response = await internalApiRequest(`/entitlements/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
  return new Response(response.body, { status: response.status, headers: response.headers });
}
