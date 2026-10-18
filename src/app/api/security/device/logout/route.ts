import { getDeviceGrantCookieName, revokeCurrentSession } from '@/features/security/server';
import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';

export async function POST() {
  const authObject = await auth();
  if (!authObject.userId || !authObject.sessionId) {
    const response = new NextResponse(null, { status: 401 });
    response.cookies.delete(getDeviceGrantCookieName());
    return response;
  }

  let revoked = false;
  try {
    revoked = await revokeCurrentSession(authObject.sessionId);
  } catch {
    revoked = false;
  }

  const response = NextResponse.json({ ok: revoked }, { status: revoked ? 200 : 502 });
  response.cookies.delete(getDeviceGrantCookieName());
  response.headers.set('Cache-Control', 'no-store');
  return response;
}
