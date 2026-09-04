import { redirect } from 'next/navigation';
import { sanitizeDashboardReturnTo } from '@/features/security/local-totp';

export default async function AuthTotpPage({
  searchParams
}: {
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const target = sanitizeDashboardReturnTo((await searchParams).returnTo);
  redirect(`/2fa?returnTo=${encodeURIComponent(target)}`);
}
