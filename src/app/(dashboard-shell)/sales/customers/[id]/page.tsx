import { notFound } from 'next/navigation';
import { getCustomerServer } from '@/features/customers/api/detail-service';
import { CustomerDetailView } from '@/features/customers/components/customer-detail-view';
import { getServerI18n } from '@/i18n/server';

export default async function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const customer = await getCustomerServer(id);
  if (!customer) notFound();
  const { t } = await getServerI18n();
  const key = (name: string) => t(`pages.customers.${name}`);
  const labels = Object.fromEntries(
    [
      'backToCustomers',
      'detailTitle',
      'edit',
      'shareInvite',
      'moreActions',
      'block',
      'unnamed',
      'customerId',
      'created',
      'tabs',
      'transactions',
      'wallets',
      'credits',
      'entitlements',
      'sentEmails',
      'noData',
      'close',
      'editTitle',
      'editDescription',
      'inviteTitle',
      'inviteDescription',
      'name',
      'emailAddress',
      'phoneNumber',
      'save',
      'saving',
      'copy',
      'timezone',
      'utc',
      'relative',
      'timestamp',
      'aboutHourAgo'
    ].map((name) => [
      name === 'backToCustomers'
        ? 'back'
        : name === 'detailTitle'
          ? 'title'
          : name === 'shareInvite'
            ? 'share'
            : name === 'moreActions'
              ? 'more'
              : name === 'customerId'
                ? 'id'
                : name === 'emailAddress'
                  ? 'email'
                  : name,
      key(name)
    ])
  );
  return <CustomerDetailView customer={customer} labels={labels} />;
}
