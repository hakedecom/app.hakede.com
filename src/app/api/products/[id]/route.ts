import { internalApiRequest } from '@/lib/internal-api';
import { auth } from '@clerk/nextjs/server';
import { NextRequest, NextResponse } from 'next/server';
import type { Product } from '@/features/products/api/types';
import { productMutationApiSchema } from '@/features/products/schemas/product-api';

type Params = { params: Promise<{ id: string }> };

async function proxy(request: NextRequest, { params }: Params, method?: string) {
  const { id } = await params;
  const requestMethod = method ?? request.method;
  const { userId, orgId } = await auth();

  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!orgId) return NextResponse.json({ error: 'Organization is required' }, { status: 403 });
  if (!/^[A-Za-z0-9_-]{8,255}$/.test(id)) {
    return NextResponse.json({ error: 'Invalid product id' }, { status: 400 });
  }

  if (requestMethod === 'PATCH' || requestMethod === 'PUT') {
    const existingResponse = await internalApiRequest(`/products/${encodeURIComponent(id)}`);
    if (existingResponse.ok) {
      const existingProduct = (await existingResponse.json()) as {
        org_id?: string;
        organization_id?: string;
      };
      const productOrganizationId = existingProduct.org_id ?? existingProduct.organization_id;
      if (productOrganizationId && productOrganizationId !== orgId) {
        return NextResponse.json(
          { error: 'Product does not belong to this organization' },
          { status: 403 }
        );
      }
    }
  }

  let body: string | undefined;
  if (!['GET', 'HEAD', 'DELETE'].includes(requestMethod)) {
    const rawBody = await request.text();
    try {
      const parsedBody = productMutationApiSchema.parse(JSON.parse(rawBody));
      body = JSON.stringify(parsedBody);
    } catch {
      return NextResponse.json({ error: 'Invalid product payload' }, { status: 422 });
    }
  }

  const internalPath = `/products/${encodeURIComponent(id)}`;
  const response = await internalApiRequest(internalPath, {
    method: requestMethod,
    ...(body !== undefined && {
      body,
      headers: { 'Content-Type': 'application/json' }
    })
  });

  if (requestMethod === 'GET' && response.status === 404) {
    const listResponse = await internalApiRequest('/products?limit=1000');
    if (listResponse.ok) {
      const products = (await listResponse.json()) as { items?: Product[] };
      const product = products.items?.find((item) => item.id === id);
      if (product) {
        return NextResponse.json(product);
      }
    }
  }

  return new NextResponse(await response.text(), {
    status: response.status,
    headers: { 'content-type': 'application/json' }
  });
}

export async function GET(request: NextRequest, context: Params) {
  return proxy(request, context, 'GET');
}
export async function PATCH(request: NextRequest, context: Params) {
  return proxy(request, context, 'PATCH');
}
export async function PUT(request: NextRequest, context: Params) {
  return proxy(request, context, 'PUT');
}
export async function DELETE(request: NextRequest, context: Params) {
  return proxy(request, context, 'DELETE');
}
