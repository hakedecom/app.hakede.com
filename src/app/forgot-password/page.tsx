import ForgotPasswordView from '@/features/auth/components/forgot-password-view';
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

export default function ForgotPasswordPage() {
  return <ForgotPasswordView />;
}
