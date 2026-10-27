import PageContainer from '@/components/layout/page-container';
import PayoutsDashboard from '@/features/payouts/components/payouts-dashboard';
import { getServerI18n } from '@/i18n/server';
import { getBusinessCheckoutSettings } from '@/features/settings/business-settings';
import { auth } from '@clerk/nextjs/server';

export default async function BusinessPayoutsPage({
  searchParams
}: {
  searchParams: Promise<{ demo?: string }>;
}) {
  const { demo } = await searchParams;
  const [{ locale }, authObject] = await Promise.all([getServerI18n(), auth()]);
  const businessSettings = await getBusinessCheckoutSettings(authObject.orgId ?? null);
  const language = locale === 'tr' ? 'tr' : 'en';

  return (
    <PageContainer
      pageTitle={language === 'tr' ? 'Hakediş' : 'Payouts'}
      pageDescription={
        language === 'tr'
          ? 'Hakediş bakiyenizi, takviminizi ve geçmişinizi tek yerde görüntüleyin.'
          : 'See your payout balance, schedule and payout history in one place.'
      }
      pageHeaderAction={<PayoutsStatus language={language} />}
      contentClassName='mx-auto w-full max-w-[1250px]'
      headingTitleClassName='text-lg font-medium'
    >
      <PayoutsDashboard
        filled={demo === 'filled'}
        language={language}
        payoutFrequency={businessSettings.payoutFrequency}
        minimumPayoutCents={businessSettings.minimumPayoutCents}
      />
    </PageContainer>
  );
}

function PayoutsStatus({ language }: { language: 'tr' | 'en' }) {
  return (
    <span className='bg-emerald-50 text-emerald-700 inline-flex items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold uppercase tracking-[0.12em] dark:bg-emerald-950/40 dark:text-emerald-300'>
      <span className='size-2 rounded-full bg-emerald-600' aria-hidden='true' />
      {language === 'tr' ? 'Hakediş aktif' : 'Payouts activated'}
    </span>
  );
}
