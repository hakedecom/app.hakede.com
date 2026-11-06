import {
  consumePasswordResetRateLimit,
  getRequestIpAddress
} from '@/features/auth/server/password-reset-rate-limit';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const requestSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254)
});

const MAX_REQUEST_BYTES = 2_048;

async function readBoundedJson(request: Request): Promise<unknown> {
  if (!request.body) return null;

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_REQUEST_BYTES) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }

  const body = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return JSON.parse(new TextDecoder().decode(body)) as unknown;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get('content-length') ?? '0');
  if (!Number.isFinite(contentLength) || contentLength < 0 || contentLength > MAX_REQUEST_BYTES) {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const payload = await readBoundedJson(request);
  const parsed = requestSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  try {
    const result = await consumePasswordResetRateLimit({
      email: parsed.data.email,
      ipAddress: getRequestIpAddress(request.headers)
    });

    if (!result.allowed) {
      return NextResponse.json(
        { error: 'Too many requests.', retryAfterSeconds: result.retryAfterSeconds },
        {
          status: 429,
          headers: { 'Retry-After': String(result.retryAfterSeconds), 'Cache-Control': 'no-store' }
        }
      );
    }

    return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Password reset rate limiter failed', error);
    return NextResponse.json({ error: 'Service unavailable.' }, { status: 503 });
  }
}
