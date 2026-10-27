'use server';

import { requireHakedeEmailAccess } from '@/features/auth/server/hakede-access';
import { cookies } from 'next/headers';

export async function setElementsNavVisibility(show: boolean): Promise<void> {
  await requireHakedeEmailAccess();
  if (typeof show !== 'boolean') throw new Error('Invalid navigation setting');

  const cookieStore = await cookies();
  cookieStore.set('hakede_show_elements_nav', show ? '1' : '0', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 365
  });
}
