import { auth } from '@clerk/nextjs/server';
import SignInViewPage from '@/features/auth/components/sign-in-view';
import { sanitizeDashboardReturnTo } from '@/features/security/dashboard-return-to';
import { getServerI18n } from '@/i18n/server';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();

  return {
    title: 'Hakede',
    description: t('meta.authSignInDescription')
  };
}

export default async function Page({
  searchParams
}: {
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const [{ userId, sessionId }, { returnTo }] = await Promise.all([auth(), searchParams]);

  // Never initiate a second Clerk sign-in when a session already exists.
  // The dashboard layout applies the device and local TOTP gates when needed.
  if (userId && sessionId) {
    redirect(sanitizeDashboardReturnTo(returnTo));
  }

  return <SignInViewPage />;
}
