import PageContainer from '@/components/layout/page-container';
import { PaymentsListing } from '@/features/payments/components/payments-listing';
import { getServerI18n } from '@/i18n/server';

export default async function PaymentsPage() {
  const { t } = await getServerI18n();
  return (
    <PageContainer
      pageTitle={t('pages.payments.title')}
      pageDescription={t('pages.payments.description')}
    >
      <PaymentsListing />
    </PageContainer>
  );
}
