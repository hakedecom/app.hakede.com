import type { Metadata } from 'next';
import { LocalTotpChallengePage } from '@/features/auth/components/local-totp-challenge-page';
import { getServerI18n } from '@/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();
  return { title: 'Hakede', description: t('auth.totp.recoveryDescription') };
}

export default async function TwoFactorBackupPage({
  searchParams
}: {
  searchParams: Promise<{ returnTo?: string }>;
}) {
  return <LocalTotpChallengePage method='recovery' returnTo={(await searchParams).returnTo} />;
}
