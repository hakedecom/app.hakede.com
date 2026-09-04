import { DeviceCheck } from '@/features/security/components/device-check';
import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';

function safeReturnTo(value: string | undefined) {
  return value && value.startsWith('/') && !value.startsWith('//') ? value : '/dashboard/overview';
}

export default async function DeviceCheckPage({
  searchParams
}: {
  searchParams: Promise<{ returnTo?: string }>;
}) {
  await auth.protect();
  const { returnTo } = await searchParams;
  const target = safeReturnTo(returnTo);
  if (target === '/security/device-check') redirect('/dashboard/overview');

  return <DeviceCheck returnTo={target} />;
}
