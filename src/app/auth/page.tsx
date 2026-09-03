import { Metadata } from 'next';
import { redirect } from 'next/navigation';

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false
  }
};

export default function AuthPage() {
  if (process.env.NODE_ENV === 'development') {
    console.info('[AuthDebug] auth redirect', { destination: '/auth/sign-in' });
  }
  redirect('/auth/sign-in');
}
