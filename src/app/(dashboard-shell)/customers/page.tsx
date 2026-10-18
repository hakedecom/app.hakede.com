import PageContainer from '@/components/layout/page-container';
import CustomerListingPage from '@/features/customers/components/customer-listing';
import { getServerI18n } from '@/i18n/server';
import { Suspense } from 'react';
import { CustomersTableSkeleton } from '@/features/customers/components/customers-table';

export default async function CustomersPage() {
  const { t } = await getServerI18n();
  return (
    <PageContainer
      pageTitle={t('pages.customers.title')}
      pageDescription={t('pages.customers.description')}
    >
      <Suspense fallback={<CustomersTableSkeleton />}>
        <CustomerListingPage />
      </Suspense>
    </PageContainer>
  );
}
