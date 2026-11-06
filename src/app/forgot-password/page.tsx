import ForgotPasswordView from '@/features/auth/components/forgot-password-view';
import { sanitizeDashboardReturnTo } from '@/features/security/dashboard-return-to';
import { getServerI18n } from '@/i18n/server';
import type { Metadata } from 'next';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();
  return {
    title: t('meta.authForgotPasswordTitle'),
    description: t('meta.authForgotPasswordDescription'),
    robots: { index: false, follow: false }
  };
}

export default async function ForgotPasswordPage({
  searchParams
}: {
  searchParams: Promise<{ returnTo?: string | string[] }>;
}) {
  const { returnTo } = await searchParams;
  const target = sanitizeDashboardReturnTo(typeof returnTo === 'string' ? returnTo : undefined);
  return <ForgotPasswordView returnTo={target} />;
}
