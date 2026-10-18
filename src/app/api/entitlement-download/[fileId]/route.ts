import { internalServiceApiRequest } from '@/lib/internal-api';

export const runtime = 'nodejs';

export async function GET(request: Request, context: { params: Promise<{ fileId: string }> }) {
  const { fileId } = await context.params;
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(fileId)) {
    return new Response('Invalid file', { status: 400 });
  }
  const query = new URL(request.url).searchParams;
  const expires = query.get('expires');
  const signature = query.get('signature');
  if (!expires || !signature) {
    return new Response('Invalid download token', { status: 403 });
  }
  const upstreamQuery = new URLSearchParams({ expires, signature });
  const grant = query.get('grant');
  if (grant) upstreamQuery.set('grant', grant);
  const upstream = await internalServiceApiRequest(
    `/entitlement-download/${encodeURIComponent(fileId)}?${upstreamQuery}`
  );
  const headers = new Headers({
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  for (const name of ['Content-Type', 'Content-Disposition', 'Content-Length']) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new Response(upstream.body, { status: upstream.status, headers });
}
