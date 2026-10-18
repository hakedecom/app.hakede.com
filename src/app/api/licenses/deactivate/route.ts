import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const { orgId } = await auth();
  if (!orgId) {
    return NextResponse.json({ error: 'Organization access required' }, { status: 403 });
  }
  const baseUrl = process.env.LIVE_API_URL?.replace(/\/$/, '');
  if (!baseUrl) {
    return NextResponse.json({ error: 'Live API is not configured' }, { status: 503 });
  }
  const response = await fetch(`${baseUrl}/licenses/deactivate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: await request.text(),
    cache: 'no-store'
  });
  return new NextResponse(await response.text(), {
    status: response.status,
    headers: { 'content-type': 'application/json' }
  });
}
