import { SignIn as ClerkSignInForm } from '@clerk/nextjs';
import { LanguageSwitcher } from '@/components/language-switcher';
import { getServerI18n } from '@/i18n/server';
import type { Metadata } from 'next';
import Link from 'next/link';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();

  return {
    title: 'Hakede',
    description: t('meta.authSignInDescription')
  };
}

export default async function SignInViewPage() {
  const { t } = await getServerI18n();

  return (
    <div className='bg-background relative flex min-h-screen items-center justify-center px-4 py-10'>
      <LanguageSwitcher
        align='start'
        side='top'
        className='fixed bottom-4 left-4 z-50 min-w-[132px] bg-background/95 backdrop-blur'
      />
      <div className='flex w-full max-w-sm flex-col items-center gap-8'>
        <div className='flex w-full flex-col items-center gap-4'>
          <div className='flex w-full flex-col items-center gap-1'>
            <h1 className='text-text-primary text-center text-xl font-medium text-zinc-950'>
              {t('auth.signInTitle')}
            </h1>
          </div>
        </div>

        <div className='flex w-full flex-col gap-4'>
          <ClerkSignInForm
            path='/auth/sign-in'
            routing='path'
            signUpUrl='/auth/sign-up'
            fallbackRedirectUrl='/dashboard/overview'
            appearance={{
              elements: {
                rootBox: 'w-full shadow-none',
                cardBox: 'w-full shadow-none',
                card: 'w-full rounded-none border-0 bg-transparent p-0 shadow-none',
                header: 'hidden',
                footer: 'hidden',
                main: 'gap-4',
                socialButtons: 'grid grid-cols-1 gap-3 sm:grid-cols-2',
                socialButtonsBlockButton:
                  'h-9 rounded-lg border border-zinc-200 bg-zinc-100 px-4 py-2 text-zinc-600 shadow-none transition-colors hover:bg-zinc-200 hover:text-zinc-900',
                socialButtonsBlockButtonText: 'pl-2 text-sm font-medium text-zinc-600',
                dividerRow: 'my-0 flex items-center gap-4',
                dividerLine: 'h-px bg-zinc-200',
                dividerText: 'bg-transparent px-0 text-xs text-zinc-500',
                form: 'gap-4',
                formFieldRow: 'gap-1.5',
                formFieldLabel: 'text-[13px] leading-none font-normal text-zinc-500',
                formFieldInput:
                  'h-10 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-950 shadow-sm placeholder:text-zinc-400 focus:border-zinc-300 focus:ring-0 focus:shadow-sm',
                formButtonPrimary:
                  'h-9 rounded-lg border border-transparent bg-zinc-950 px-4 py-2 text-sm font-medium text-white shadow-none transition-colors hover:bg-zinc-800',
                formFieldInputShowPasswordButton:
                  'text-zinc-500 hover:bg-transparent hover:text-zinc-950',
                alternativeMethodsBlockButton:
                  'h-9 rounded-lg border border-zinc-200 bg-zinc-100 px-4 py-2 text-zinc-600 shadow-none transition-colors hover:bg-zinc-200 hover:text-zinc-900',
                alternativeMethodsBlockButtonText: 'text-sm font-medium text-zinc-600',
                formFieldErrorText: 'mt-1 text-xs',
                alert: 'rounded-lg border border-red-200 bg-red-50',
                alertText: 'text-sm text-red-700',
                footerAction: 'hidden',
                footerPages: 'hidden'
              }
            }}
          />

          <div className='text-center text-xs text-zinc-500'>
            {t('auth.termsPrefix')}{' '}
            <Link href='/' className='whitespace-nowrap underline hover:no-underline'>
              {t('auth.terms')}
            </Link>{' '}
            {t('auth.and')}{' '}
            <Link href='/' className='whitespace-nowrap underline hover:no-underline'>
              {t('auth.privacy')}
            </Link>
          </div>
        </div>

        <p className='text-center text-xs text-zinc-500'>
          {t('common.needHelp')}{' '}
          <Link href='mailto:support@hakede.com' className='text-zinc-950 hover:underline'>
            {t('common.contactSupport')}
          </Link>
        </p>
      </div>
    </div>
  );
}
