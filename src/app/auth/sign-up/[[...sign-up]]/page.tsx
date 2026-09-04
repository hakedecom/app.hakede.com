import { auth } from '@clerk/nextjs/server';
import SignUpViewPage from '@/features/auth/components/sign-up-view';
import { sanitizeDashboardReturnTo } from '@/features/security/dashboard-return-to';
import { getServerI18n } from '@/i18n/server';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();

  return {
    title: 'Hakede',
    description: t('meta.authSignUpDescription')
  };
}

export default async function Page({
  searchParams
}: {
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const [{ userId, sessionId }, { returnTo }] = await Promise.all([auth(), searchParams]);

  if (userId && sessionId) {
    redirect(sanitizeDashboardReturnTo(returnTo));
  }

  return <SignUpViewPage />;
}
