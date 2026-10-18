import { internalApiRequest } from '@/lib/internal-api';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const response = await internalApiRequest(`/entitlements${new URL(request.url).search}`, {
    headers: { 'X-Hakede-Dashboard': '1' }
  });
  return new NextResponse(await response.text(), {
    status: response.status,
    headers: { 'content-type': 'application/json' }
  });
}

export async function POST(request: Request) {
  const response = await internalApiRequest('/entitlements', {
    method: 'POST',
    body: await request.text(),
    headers: { 'Content-Type': 'application/json' }
  });
  return new NextResponse(await response.text(), {
    status: response.status,
    headers: { 'content-type': 'application/json' }
  });
}
