import type { Metadata } from 'next';
import { Suspense } from 'react';
import SettingsData from './settings-data';

export const metadata: Metadata = {
  title: 'Hakede | Settings',
  robots: {
    index: false,
    follow: false
  }
};

export default function SettingsPage() {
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
