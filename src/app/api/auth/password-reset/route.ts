import {
  consumePasswordResetRateLimit,
  getRequestIpAddress
} from '@/features/auth/server/password-reset-rate-limit';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const requestSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254)
});

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get('content-length') ?? '0');
  if (contentLength > 2_048) {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const payload = await request.json().catch(() => null);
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
