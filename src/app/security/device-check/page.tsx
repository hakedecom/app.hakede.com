import { DeviceCheck } from '@/features/security/components/device-check';
import { sanitizeDashboardReturnTo } from '@/features/security/dashboard-return-to';
import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';

export default async function DeviceCheckPage({
  searchParams
}: {
  searchParams: Promise<{ returnTo?: string }>;
}) {
  await auth.protect();
  const { returnTo } = await searchParams;
  const target = sanitizeDashboardReturnTo(returnTo);
  if (target === '/security/device-check') redirect('/dashboard/overview');

  return <DeviceCheck returnTo={target} />;
}
