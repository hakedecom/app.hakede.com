import { SsoSignUpCallback } from '@/features/auth/components/sso-sign-up-callback';
import { sanitizeDashboardReturnTo } from '@/features/security/dashboard-return-to';

export default async function SsoSignUpCallbackPage({
  searchParams
}: {
  searchParams: Promise<{ returnTo?: string | string[] }>;
}) {
  const { returnTo } = await searchParams;
  return (
    <SsoSignUpCallback
      returnTo={sanitizeDashboardReturnTo(typeof returnTo === 'string' ? returnTo : undefined)}
    />
  );
}
