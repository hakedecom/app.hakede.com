import { currentUser } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';

function isHakedeEmail(email: string | undefined): boolean {
  const normalizedEmail = email?.trim().toLowerCase();
  return Boolean(normalizedEmail?.endsWith('@hakede.com'));
}

export async function requireHakedeEmailAccess(): Promise<void> {
  const user = await currentUser();
  if (!isHakedeEmail(user?.primaryEmailAddress?.emailAddress)) {
    redirect('/dashboard/overview');
  }
}
