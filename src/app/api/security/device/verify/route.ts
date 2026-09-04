import {
  createDeviceGrant,
  getDeviceGrantCookieName,
  isSessionGuardEnabled,
  observeSessionContext,
  revokeCurrentSession,
  verifyDeviceChallenge
} from '@/features/security/server';
import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const verifySchema = z.object({
  challengeId: z.string().uuid(),
  nonce: z.string().min(20).max(200),
  signature: z.string().min(20).max(300)
});

export async function POST(request: Request) {
  if (!isSessionGuardEnabled()) return new NextResponse(null, { status: 404 });

  const authObject = await auth();
  if (!authObject.userId || !authObject.sessionId) return new NextResponse(null, { status: 401 });

  const parsed = verifySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new NextResponse(null, { status: 400 });

  const verified = await verifyDeviceChallenge({
    clerkUserId: authObject.userId,
    sessionId: authObject.sessionId,
    ...parsed.data
  });
  if (!verified) return new NextResponse(null, { status: 403 });

  const security = await observeSessionContext({
    clerkUserId: authObject.userId,
    sessionId: authObject.sessionId,
    deviceId: verified.deviceId,
    headers: request.headers,
    force: true
  });
  if (security.action === 'logout') {
    await revokeCurrentSession(authObject.sessionId);
    return NextResponse.json({ error: 'SESSION_REVOKED' }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(
    getDeviceGrantCookieName(),
    createDeviceGrant(verified.deviceId, authObject.sessionId),
    {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      maxAge: 10 * 60
    }
  );
  return response;
}
