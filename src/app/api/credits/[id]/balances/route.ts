import { internalApiRequest } from '@/lib/internal-api';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const response = await internalApiRequest(
    `/credits/${encodeURIComponent(id)}/balances${request.nextUrl.search}`
  );
  return new NextResponse(await response.text(), {
    status: response.status,
    headers: { 'content-type': 'application/json' }
  });
}
