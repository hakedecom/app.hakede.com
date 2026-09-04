import type { Metadata } from 'next';
import { LocalTotpChallengePage } from '@/features/auth/components/local-totp-challenge-page';
import { getServerI18n } from '@/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();
  return { title: 'Hakede', description: t('auth.totp.authenticatorDescription') };
}

export default async function TwoFactorPage({
  searchParams
}: {
  searchParams: Promise<{ returnTo?: string }>;
}) {
  return <LocalTotpChallengePage method='totp' returnTo={(await searchParams).returnTo} />;
}
