import { auth } from '@clerk/nextjs/server';
import { assertCurrentRequestSessionSecurity } from '@/features/security/server';
import { internalApiRequest } from '@/lib/internal-api';

export const runtime = 'nodejs';

export async function POST(request: Request) {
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

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return new Response(null, { status: 400 });
  }

  const response = await internalApiRequest('/verification/business/draft', {
    method: 'POST',
    body: formData
  });
  return new Response(response.body, { status: response.status, headers: response.headers });
}
