import { notFound } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { getPaymentServer } from '@/features/payments/api/detail-server-service';
import { PaymentDetailView } from '@/features/payments/components/payment-detail-view';

function safeBackTo(value: string | undefined) {
  const fallback = '/dashboard/transactions/payments';
  if (!value || !value.startsWith('/dashboard/transactions/payments') || value.startsWith('//')) {
    return fallback;
  }
  return value;
}

export default async function PaymentDetailPage({
  params,
  searchParams
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ backTo?: string }>;
}) {
  const { id } = await params;
  const { backTo } = await searchParams;
  const payment = await getPaymentServer(id);
  if (!payment) notFound();
  return (
    <PageContainer>
      <PaymentDetailView payment={payment} backTo={safeBackTo(backTo)} />
    </PageContainer>
  );
}
