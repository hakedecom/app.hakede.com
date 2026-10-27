import type { Metadata } from 'next';
import { Suspense } from 'react';
import PageContainer from '@/components/layout/page-container';
import { PayoutSettingsPanel } from '@/features/settings/components/payout-settings-panel';
import { getBusinessCheckoutSettings } from '@/features/settings/business-settings';
import { getServerI18n } from '@/i18n/server';
import { auth } from '@clerk/nextjs/server';
import SettingsData from './settings-data';

export const metadata: Metadata = {
  title: 'Hakede | Settings',
  robots: {
    index: false,
    follow: false
  }
};

export default async function SettingsPage({
  searchParams
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;

  if (tab === 'payouts') {
    const authObject = await auth();
    if (!authObject.userId) return null;
    const [{ locale }, businessSettings] = await Promise.all([
      getServerI18n(),
      getBusinessCheckoutSettings(authObject.orgId ?? null)
    ]);

    return (
      <PageContainer
        pageTitle={locale === 'tr' ? 'Hakediş ayarları' : 'Payout Settings'}
        pageDescription={
          locale === 'tr'
            ? 'Hakediş sıklığınızı ve minimum hakediş tutarınızı yönetin.'
            : 'Manage your payout frequency and minimum payout amount.'
        }
        contentClassName='mx-auto min-w-0 w-full max-w-[1150px] overflow-hidden'
      >
        <PayoutSettingsPanel
          initialSettings={businessSettings}
          canManage={authObject.orgRole === 'org:admin'}
          canSelectWeekly={
            authObject.orgRole === 'org:admin' && businessSettings.weeklyPayoutsEnabled
          }
        />
      </PageContainer>
    );
  }

  return (
    <Suspense fallback={<SettingsSkeleton />}>
      <SettingsData />
    </Suspense>
  );
}

function SettingsSkeleton() {
  return (
    <div className='flex flex-1 flex-col gap-4 p-4 md:p-6'>
      <div className='bg-muted h-9 w-56 animate-pulse rounded-md' />
      <div className='bg-muted h-48 w-full animate-pulse rounded-xl' />
      <div className='bg-muted h-48 w-full animate-pulse rounded-xl' />
    </div>
  );
}
