import { internalApiRequest } from '@/lib/internal-api';
import { NextResponse } from 'next/server';

export async function GET() {
  const response = await internalApiRequest('/credits');
  return new NextResponse(await response.text(), {
    status: response.status,
    headers: { 'content-type': 'application/json' }
  });
}

export async function POST(request: Request) {
  const response = await internalApiRequest('/credits', {
    method: 'POST',
    body: await request.text(),
    headers: { 'Content-Type': 'application/json' }
  });
  return new NextResponse(await response.text(), {
    status: response.status,
    headers: { 'content-type': 'application/json' }
  });
}
