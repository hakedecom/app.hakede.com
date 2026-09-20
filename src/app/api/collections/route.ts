import { internalApiRequest } from '@/lib/internal-api';
import { NextRequest, NextResponse } from 'next/server';

export async function GET() {
  const response = await internalApiRequest('/product-collections');
  return new NextResponse(await response.text(), {
    status: response.status,
    headers: { 'content-type': 'application/json' }
  });
}

export async function POST(request: NextRequest) {
  const response = await internalApiRequest('/product-collections', {
    method: 'POST',
    body: await request.text(),
    headers: { 'Content-Type': 'application/json' }
  });
  return new NextResponse(await response.text(), {
    status: response.status,
    headers: { 'content-type': 'application/json' }
  });
}
