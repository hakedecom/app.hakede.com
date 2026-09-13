import { auth } from '@clerk/nextjs/server';
import { assertCurrentRequestSessionSecurity } from '@/features/security/server';
import { internalApiRequest } from '@/lib/internal-api';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const authObject = await auth();
  if (!authObject.userId || !authObject.orgId || authObject.orgRole !== 'org:admin') {
    return new Response(null, { status: 403 });
  }
  if (
    !authObject.sessionId ||
    !(await assertCurrentRequestSessionSecurity({
      clerkUserId: authObject.userId,
      sessionId: authObject.sessionId,
      headers: request.headers
    }))
  ) {
    return new Response(null, { status: 401 });
  }
  const response = await internalApiRequest('/verification/identity/document');
  return new Response(response.body, {
    status: response.status,
    headers: response.headers
  });
}
