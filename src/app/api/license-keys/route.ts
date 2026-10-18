import { internalApiRequest } from '@/lib/internal-api';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const response = await internalApiRequest(`/license_keys${new URL(request.url).search}`);
  return new NextResponse(await response.text(), {
    status: response.status,
    headers: { 'content-type': 'application/json' }
  });
}

export async function POST(request: Request) {
  const response = await internalApiRequest('/license_keys', {
    method: 'POST',
    body: await request.text()
  });
  return new NextResponse(await response.text(), {
    status: response.status,
    headers: { 'content-type': 'application/json' }
  });
}
