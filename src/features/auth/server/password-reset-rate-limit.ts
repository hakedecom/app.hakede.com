import 'server-only';

import { internalServiceApiRequest } from '@/lib/internal-api';

export async function consumePasswordResetRateLimit({
  email,
  ipAddress
}: {
  email: string;
  ipAddress: string;
}) {
  const response = await internalServiceApiRequest('/auth/password-reset/rate-limit', {
    method: 'POST',
    body: JSON.stringify({ email, ipAddress })
  });
  if (!response.ok) return { allowed: false, retryAfterSeconds: 60 };
  return (await response.json()) as { allowed: boolean; retryAfterSeconds: number };
}

export function getRequestIpAddress(headers: Headers) {
  return headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'direct-connection';
}
