import { internalApiRequest } from '@/lib/internal-api';
import { NextResponse } from 'next/server';

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const response = await internalApiRequest(`/meters/${encodeURIComponent(id)}/restore`, {
    method: 'POST'
  });
  return new NextResponse(await response.text(), {
    status: response.status,
    headers: { 'content-type': 'application/json' }
  });
}
