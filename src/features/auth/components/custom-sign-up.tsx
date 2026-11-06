'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSignUp } from '@clerk/nextjs';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { LanguageSwitcher } from '@/components/language-switcher';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { LoadingButton } from '@/components/ui/loading-button';
import { sanitizeDashboardReturnTo } from '@/features/security/dashboard-return-to';
import { useI18n } from '@/i18n/provider';

type SignUpStep = 'email' | 'email-code';

interface ClerkErrorShape {
  errors?: Array<{ code?: string }>;
}

function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function hasClerkErrorCode(error: unknown, code: string): boolean {
  if (!error || typeof error !== 'object') return false;

  const clerkError = error as ClerkErrorShape;
  return clerkError.errors?.some((item) => item.code === code) ?? false;
}

export function CustomSignUp() {
  const { t } = useI18n();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { signUp, fetchStatus } = useSignUp();
  const [hasHydrated, setHasHydrated] = useState(false);
  const [step, setStep] = useState<SignUpStep>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const ssoErrorShownRef = useRef(false);

  useEffect(() => {
    setHasHydrated(true);
  }, []);

  useEffect(() => {
    if (searchParams.get('sso') !== 'account-exists' || ssoErrorShownRef.current) {
      return;
    }

    ssoErrorShownRef.current = true;
    toast.error(t('auth.customSignUp.errors.googleAccountExists'));

    const params = new URLSearchParams(searchParams.toString());
    params.delete('sso');
    const query = params.toString();
    router.replace(query ? `/auth/sign-up?${query}` : '/auth/sign-up');
  }, [router, searchParams, t]);

  const isBusy = hasHydrated && fetchStatus === 'fetching';
  const identifier = normalizeEmail(email);
  const returnTo = sanitizeDashboardReturnTo(searchParams.get('returnTo'));
  const returnToQuery =
    returnTo === '/dashboard/overview' ? '' : `?returnTo=${encodeURIComponent(returnTo)}`;
  const disabledAfterHydration = (disabled: boolean) => (hasHydrated ? disabled : undefined);

  function showAuthError(message: string): void {
    setError(null);
    toast.error(message);
  }

  function validateEmail(): boolean {
    if (isEmail(identifier)) return true;
    showAuthError(t('auth.customSignUp.errors.invalidEmail'));
    return false;
  }

  async function finalizeSignUp(): Promise<void> {
    if (!signUp || signUp.status !== 'complete') {
      showAuthError(t('auth.customSignUp.errors.additionalRequirements'));
      return;
    }

    const { error: clerkError } = await signUp.finalize({
      navigate: ({ decorateUrl }) => {
        const destination = decorateUrl(returnTo);
        window.location.replace(destination);
      }
    });

    if (clerkError) showAuthError(t('auth.customSignUp.errors.generic'));
  }

  async function startEmailSignUp(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);
    if (!signUp || !validateEmail()) return;

    try {
      const { error: createError } = await signUp.create({ emailAddress: identifier });
      if (createError || signUp.isTransferable) {
        if (hasClerkErrorCode(createError, 'form_identifier_exists') || signUp.isTransferable) {
          toast.error(t('auth.customSignUp.errors.accountExists'));
          const { error: resetError } = await signUp.reset();
          if (resetError) showAuthError(t('auth.customSignUp.errors.generic'));
          return;
        }

        showAuthError(t('auth.customSignUp.errors.generic'));
        return;
      }

      const { error: sendCodeError } = await signUp.verifications.sendEmailCode();
      if (sendCodeError) {
        showAuthError(t('auth.customSignUp.errors.generic'));
        return;
      }

      setCode('');
      setStep('email-code');
    } catch {
      showAuthError(t('auth.customSignUp.errors.generic'));
    }
  }

  async function verifyEmailCode(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);
    if (!signUp || code.length !== 6) return;

    try {
      const { error: clerkError } = await signUp.verifications.verifyEmailCode({ code });
      if (clerkError) {
        showAuthError(t('auth.customSignUp.errors.invalidCode'));
        return;
      }

      await finalizeSignUp();
    } catch {
      showAuthError(t('auth.customSignUp.errors.generic'));
    }
  }

  async function signUpWithGoogle(): Promise<void> {
    setError(null);
    if (!signUp) return;

    try {
      const { error: clerkError } = await signUp.sso({
        strategy: 'oauth_google',
        redirectUrl: returnTo,
        redirectCallbackUrl: `/auth/sso-callback/sign-up?returnTo=${encodeURIComponent(returnTo)}`
      });
      if (clerkError) showAuthError(t('auth.customSignUp.errors.generic'));
    } catch {
      showAuthError(t('auth.customSignUp.errors.generic'));
    }
  }

  async function startOver(): Promise<void> {
    if (!signUp) return;
    try {
      const { error: clerkError } = await signUp.reset();
      if (clerkError) {
        showAuthError(t('auth.customSignUp.errors.generic'));
        return;
      }
    } catch {
      showAuthError(t('auth.customSignUp.errors.generic'));
      return;
    }
    setStep('email');
    setCode('');
    setError(null);
  }

  return (
    <div className='bg-background relative flex min-h-screen items-center justify-center px-4 py-10'>
      <LanguageSwitcher
        align='start'
        side='top'
        className='fixed bottom-4 left-4 z-50 min-w-[132px] bg-background/95 backdrop-blur'
      />
      <div className='flex w-full max-w-sm flex-col items-center gap-8'>
        <div className='h-7'>
          <Image
            src='/brand/favicon-mark-navy.svg'
            alt='Hakede'
            width={128}
            height={128}
            priority
            className='h-13 w-auto dark:hidden'
          />
          <Image
            src='/brand/favicon-mark-white.svg'
            alt='Hakede'
            width={128}
            height={128}
            priority
            className='hidden h-13 w-auto dark:block'
          />
        </div>
        {step === 'email-code' ? (
          <form className='flex w-full flex-col items-center gap-6' onSubmit={verifyEmailCode}>
            <div className='flex flex-col items-center gap-2 text-center'>
              <h1 className='text-xl font-medium text-foreground'>
                {t('auth.customSignUp.codeTitle')}
              </h1>
              <p className='text-muted-foreground text-sm'>
                {t('auth.customSignUp.codeDescription', { email: identifier })}
              </p>
            </div>
            <InputOTP
              maxLength={6}
              value={code}
              onChange={setCode}
              containerClassName='w-full justify-center'
              aria-label={t('auth.customSignUp.codeLabel')}
            >
              <InputOTPGroup>
                {Array.from({ length: 6 }, (_, index) => (
                  <InputOTPSlot key={index} index={index} />
                ))}
              </InputOTPGroup>
            </InputOTP>
            <LoadingButton
              type='submit'
              size='lg'
              className='w-full bg-zinc-950 text-white hover:bg-zinc-800'
              loading={isBusy}
              disabled={disabledAfterHydration(code.length !== 6 || !signUp)}
            >
              {t('auth.customSignUp.verifyAndSignUp')}
            </LoadingButton>
            <Button type='button' variant='link' onClick={() => void startOver()} disabled={isBusy}>
              {t('auth.customSignUp.tryAnotherMethod')}
            </Button>
            {error ? (
              <p role='alert' className='text-center text-sm text-destructive'>
                {error}
              </p>
            ) : null}
          </form>
        ) : (
          <>
            <div className='flex w-full flex-col items-center gap-1 text-center'>
              <h1 className='text-xl font-medium text-foreground'>{t('auth.signUpTitle')}</h1>
              <p className='text-muted-foreground text-sm'>
                {t('auth.hasAccount')}{' '}
                <Link
                  href={`/auth/sign-in${returnToQuery}`}
                  className='text-primary hover:underline'
                >
                  {t('common.signIn')}
                </Link>
              </p>
            </div>

            <div className='flex w-full flex-col gap-4'>
              <LoadingButton
                type='button'
                variant='secondary'
                size='lg'
                className='w-full'
                loading={isBusy}
                disabled={disabledAfterHydration(!signUp)}
                onClick={() => void signUpWithGoogle()}
              >
                <Icons.google className='size-5' />
                {t('auth.customSignUp.google')}
              </LoadingButton>
              <div className='flex w-full items-center gap-4' aria-hidden='true'>
                <div className='h-px flex-1 bg-border' />
                <span className='text-muted-foreground text-xs'>{t('auth.customSignUp.or')}</span>
                <div className='h-px flex-1 bg-border' />
              </div>
              <form className='flex w-full flex-col gap-4' onSubmit={startEmailSignUp}>
                <label className='space-y-1.5 text-[13px] font-normal text-muted-foreground'>
                  {t('auth.customSignUp.emailLabel')}
                  <Input
                    type='email'
                    autoComplete='email'
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder={t('auth.customSignUp.emailPlaceholder')}
                    disabled={disabledAfterHydration(isBusy)}
                    className='h-10'
                  />
                </label>
                <div id='clerk-captcha' className='flex w-full items-center justify-center' />
                <LoadingButton
                  type='submit'
                  size='lg'
                  className='w-full bg-zinc-950 text-white hover:bg-zinc-800'
                  loading={isBusy}
                  disabled={disabledAfterHydration(!email.trim() || !signUp)}
                >
                  {t('auth.customSignUp.signUp')}
                </LoadingButton>
              </form>
              {error ? (
                <p role='alert' className='text-center text-sm text-destructive'>
                  {error}
                </p>
              ) : null}
              <p className='text-muted-foreground text-center text-xs'>
                {t('auth.termsPrefixContinue')}{' '}
                <Link href='/' className='whitespace-nowrap underline hover:no-underline'>
                  {t('auth.terms')}
                </Link>{' '}
                {t('auth.and')}{' '}
                <Link href='/' className='whitespace-nowrap underline hover:no-underline'>
                  {t('auth.privacy')}
                </Link>
              </p>
            </div>
          </>
        )}
        <p className='text-muted-foreground text-center text-xs'>
          {t('common.needHelp')}{' '}
          <Link href='mailto:support@hakede.com' className='text-primary hover:underline'>
            {t('common.contactSupport')}
          </Link>
        </p>
      </div>
    </div>
  );
}
