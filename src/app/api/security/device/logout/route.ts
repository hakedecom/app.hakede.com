import { revokeCurrentSession } from '@/features/security/server';
import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';

export async function POST() {
  const authObject = await auth();
  if (!authObject.userId || !authObject.sessionId) {
    return new NextResponse(null, { status: 401 });
  }

  await revokeCurrentSession(authObject.sessionId);
  return NextResponse.json({ ok: true });
}
