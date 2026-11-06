import { redirect } from 'next/navigation';

export default function LegacyTransactionsPaymentsPage() {
  redirect('/dashboard/transactions/payments');
}
