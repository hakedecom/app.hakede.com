import { isSessionGuardEnabled, registerTrustedDevice } from '@/features/security/server';
import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const registerSchema = z
  .object({
    deviceId: z.string().uuid(),
    publicKeyJwk: z.object({
      kty: z.literal('EC'),
      crv: z.literal('P-256'),
      x: z.string().min(20).max(200),
      y: z.string().min(20).max(200)
    }),
    label: z.string().trim().min(1).max(120),
    token: z
      .string()
      .regex(/^\d{6}$/)
      .optional(),
    recoveryCode: z.string().trim().min(1).max(255).optional()
  })
  .refine((value) => !(value.token && value.recoveryCode), {
    message: 'use one step-up credential'
  });

export async function POST(request: Request) {
  if (!isSessionGuardEnabled()) return new NextResponse(null, { status: 404 });

  const authObject = await auth();
  if (!authObject.userId) return new NextResponse(null, { status: 401 });

  const parsed = registerSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    if (process.env.NODE_ENV === 'development') {
      console.warn('[AuthDebug] device registration payload rejected', {
        issues: parsed.error.issues.map((issue) => ({
          code: issue.code,
          path: issue.path.join('.')
        }))
      });
    }
    return NextResponse.json({ error: 'INVALID_DEVICE_PAYLOAD' }, { status: 400 });
  }

  const result = await registerTrustedDevice({
    clerkUserId: authObject.userId,
    ...parsed.data
  });
  if (!result.ok) {
    const status = result.status >= 500 ? 502 : result.status;
    return NextResponse.json({ error: result.reason }, { status });
  }

  return NextResponse.json({ deviceId: result.deviceId });
}
