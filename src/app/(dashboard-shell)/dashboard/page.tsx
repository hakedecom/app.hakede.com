import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';

export default async function Dashboard() {
  const { userId } = await auth();

  if (!userId) {
    if (process.env.NODE_ENV === 'development') {
      console.info('[AuthDebug] dashboard redirect', {
        destination: '/auth/sign-in',
        hasUser: false
      });
    }
    return redirect('/auth/sign-in');
  }

  if (process.env.NODE_ENV === 'development') {
    console.info('[AuthDebug] dashboard redirect', {
      destination: '/dashboard/overview',
      hasUser: true
    });
  }
  redirect('/dashboard/overview');
}
