import { SessionRevokedPage } from '@/features/auth/components/session-revoked-page';
import { sanitizeDashboardReturnTo } from '@/features/security/dashboard-return-to';

export default async function SessionRevokedRoute({
  searchParams
}: {
  searchParams: Promise<{ returnTo?: string | string[] }>;
}) {
  const { returnTo } = await searchParams;
  return (
    <SessionRevokedPage
      returnTo={sanitizeDashboardReturnTo(typeof returnTo === 'string' ? returnTo : undefined)}
    />
  );
}
