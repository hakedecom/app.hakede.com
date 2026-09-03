import SignUpViewPage from '@/features/auth/components/sign-up-view';
import { getServerI18n } from '@/i18n/server';
import type { Metadata } from 'next';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();

  return {
    title: 'Hakede',
    description: t('meta.authSignUpDescription')
  };
}

export default function Page() {
  if (process.env.NODE_ENV === 'development') {
    console.info('[AuthDebug] sign-up page rendered');
  }
  return <SignUpViewPage />;
}
