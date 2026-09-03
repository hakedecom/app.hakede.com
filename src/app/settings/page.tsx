import AccountSettingsPage from '@/features/settings/components/account-settings-page';
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { auth } from '@clerk/nextjs/server';
import { eq } from 'drizzle-orm';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Hakede | Settings',
  robots: {
    index: false,
    follow: false
  }
};

export default async function SettingsPage() {
  const { userId } = await auth.protect();
  const user = await db.query.users.findFirst({
    columns: { phNumber: true },
    where: eq(users.clerkId, userId)
  });

  return <AccountSettingsPage initialPhoneNumber={user?.phNumber ?? null} />;
}
