import { CustomSignIn } from '@/features/auth/components/custom-sign-in';
import { getServerI18n } from '@/i18n/server';
import type { Metadata } from 'next';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();

  return {
    title: 'Hakede',
    description: t('meta.authSignInDescription')
  };
}

export default async function SignInViewPage() {
  return <CustomSignIn />;
}
