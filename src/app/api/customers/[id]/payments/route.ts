import { internalApiRequest } from '@/lib/internal-api';
import { NextResponse } from 'next/server';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const source = new URL(request.url).searchParams;
  const query = new URLSearchParams();
  for (const key of ['page', 'page_size', 'status', 'currency', 'from', 'to']) {
    const value = source.get(key);
    if (value) query.set(key, value);
  }
  const suffix = query.size ? `?${query.toString()}` : '';
  const response = await internalApiRequest(
    `/customers/${encodeURIComponent(id)}/payments${suffix}`
  );
  return new NextResponse(await response.text(), {
    status: response.status,
    headers: { 'content-type': response.headers.get('content-type') ?? 'application/json' }
  });
}
