import { internalApiRequest } from '@/lib/internal-api';
import { NextResponse } from 'next/server';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const response = await internalApiRequest(`/addons/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: await request.text(),
    headers: { 'Content-Type': 'application/json' }
  });

  return new NextResponse(await response.text(), {
    status: response.status,
    headers: { 'content-type': 'application/json' }
  });
}
