import { internalApiRequest } from '@/lib/internal-api';
import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';

type Params = { params: Promise<{ id: string }> };

export async function POST(_request: Request, { params }: Params) {
  const { userId, orgId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!orgId) return NextResponse.json({ error: 'Organization is required' }, { status: 403 });

  const { id } = await params;
  if (!/^[A-Za-z0-9_-]{8,255}$/.test(id)) {
    return NextResponse.json({ error: 'Invalid product id' }, { status: 400 });
  }

  const response = await internalApiRequest(`/products/${encodeURIComponent(id)}/restore`, {
    method: 'POST'
  });
  return new NextResponse(await response.text(), {
    status: response.status,
    headers: { 'content-type': 'application/json' }
  });
}
