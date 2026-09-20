import { internalApiRequest } from '@/lib/internal-api';
import { NextResponse } from 'next/server';

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const response = await internalApiRequest(
    `/product-collections/${encodeURIComponent(id)}/archive`,
    {
      method: 'POST'
    }
  );
  return new NextResponse(await response.text(), {
    status: response.status,
    headers: { 'content-type': 'application/json' }
  });
}

export async function PATCH(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const response = await internalApiRequest(
    `/product-collections/${encodeURIComponent(id)}/restore`,
    {
      method: 'POST'
    }
  );
  return new NextResponse(await response.text(), {
    status: response.status,
    headers: { 'content-type': 'application/json' }
  });
}
