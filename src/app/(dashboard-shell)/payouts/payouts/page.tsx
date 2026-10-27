import { redirect } from 'next/navigation';

export default function LegacyPayoutsPage() {
  redirect('/business/payouts');
}
