import { internalApiRequest } from '@/lib/internal-api';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const view = new URL(request.url).searchParams.get('view');
  const response = await internalApiRequest(
    `/meters${view ? `?view=${encodeURIComponent(view)}` : ''}`
  );
  return new NextResponse(await response.text(), {
    status: response.status,
    headers: { 'content-type': 'application/json' }
  });
}

export async function POST(request: Request) {
  const response = await internalApiRequest('/meters', {
    method: 'POST',
    body: await request.text(),
    headers: { 'Content-Type': 'application/json' }
  });
  return new NextResponse(await response.text(), {
    status: response.status,
    headers: { 'content-type': 'application/json' }
  });
}
