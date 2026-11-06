import { SsoSignInCallback } from '@/features/auth/components/sso-sign-in-callback';
import { sanitizeDashboardReturnTo } from '@/features/security/dashboard-return-to';

export default async function SsoCallbackPage({
  searchParams
}: {
  searchParams: Promise<{ returnTo?: string | string[] }>;
}) {
  const { returnTo } = await searchParams;
  return (
    <SsoSignInCallback
      returnTo={sanitizeDashboardReturnTo(typeof returnTo === 'string' ? returnTo : undefined)}
    />
  );
}
