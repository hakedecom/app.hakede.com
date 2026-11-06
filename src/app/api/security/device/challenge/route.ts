import { createDeviceChallenge, isSessionGuardEnabled } from '@/features/security/server';
import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const challengeSchema = z.object({ deviceId: z.string().uuid() });

export async function POST(request: Request) {
  if (!isSessionGuardEnabled()) return new NextResponse(null, { status: 404 });

  const authObject = await auth();
  if (!authObject.userId || !authObject.sessionId) return new NextResponse(null, { status: 401 });

  const parsed = challengeSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new NextResponse(null, { status: 400 });

  const challenge = await createDeviceChallenge({
    clerkUserId: authObject.userId,
    sessionId: authObject.sessionId,
    deviceId: parsed.data.deviceId
  });
  if (!challenge.ok) {
    const status =
      challenge.status === 401 || challenge.status === 404
        ? challenge.status
        : challenge.status >= 500
          ? 502
          : 403;
    return new NextResponse(null, { status });
  }

  return NextResponse.json(challenge.challenge, { headers: { 'Cache-Control': 'no-store' } });
}
