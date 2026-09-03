import SignInViewPage from '@/features/auth/components/sign-in-view';
import { getServerI18n } from '@/i18n/server';
import type { Metadata } from 'next';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();

  return {
    title: 'Hakede',
    description: t('meta.authSignInDescription')
  };
}

export default async function Page() {
  if (process.env.NODE_ENV === 'development') {
    console.info('[AuthDebug] sign-in page rendered');
  }
  return <SignInViewPage />;
}
