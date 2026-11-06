import { internalApiRequest } from '@/lib/internal-api';
import { NextResponse } from 'next/server';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const source = new URL(request.url).searchParams;
  const query = new URLSearchParams();
  for (const key of ['page', 'page_size', 'currency']) {
    const value = source.get(key);
    if (value) query.set(key, value);
  }
  const suffix = query.size ? `?${query.toString()}` : '';
  const response = await internalApiRequest(
    `/customers/${encodeURIComponent(id)}/wallets${suffix}`
  );
  return new NextResponse(await response.text(), {
    status: response.status,
    headers: { 'content-type': response.headers.get('content-type') ?? 'application/json' }
  });
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const response = await internalApiRequest(`/customers/${encodeURIComponent(id)}/wallets`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: await request.text()
  });
  return new NextResponse(await response.text(), {
    status: response.status,
    headers: { 'content-type': response.headers.get('content-type') ?? 'application/json' }
  });
}
