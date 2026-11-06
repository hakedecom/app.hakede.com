'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSignIn } from '@clerk/nextjs';
import { toast } from 'sonner';
import { LanguageSwitcher } from '@/components/language-switcher';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LoadingButton } from '@/components/ui/loading-button';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { useI18n } from '@/i18n/provider';
import { sanitizeDashboardReturnTo } from '@/features/security/dashboard-return-to';

type SignInStep = 'identifier' | 'password' | 'email-code' | 'client-trust';

function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function CustomSignIn() {
  const { t } = useI18n();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { signIn, fetchStatus } = useSignIn();
  const [hasHydrated, setHasHydrated] = useState(false);
  const [step, setStep] = useState<SignInStep>('identifier');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const ssoErrorShownRef = useRef(false);

  useEffect(() => {
    setHasHydrated(true);
  }, []);

  useEffect(() => {
    if (searchParams.get('sso') !== 'failed' || ssoErrorShownRef.current) {
      return;
    }

    ssoErrorShownRef.current = true;
    toast.error(t('auth.customSignIn.errors.generic'));

    const params = new URLSearchParams(searchParams.toString());
    params.delete('sso');
    const query = params.toString();
    router.replace(query ? `/auth/sign-in?${query}` : '/auth/sign-in');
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
    showAuthError(t('auth.customSignIn.errors.invalidEmail'));
    return false;
  }

  async function finalizeSignIn(): Promise<void> {
    if (!signIn || signIn.status !== 'complete') {
      showAuthError(
        t('auth.customSignIn.errors.additionalVerification', {
          status: signIn?.status ?? 'unknown'
        })
      );
      return;
    }

    const { error: clerkError } = await signIn.finalize({
      navigate: ({ decorateUrl }) => {
        // Keep the RSC request alive while preserving Clerk's session decoration.
        const destination = decorateUrl(returnTo);
        window.location.replace(destination);
      }
    });

    if (clerkError) showAuthError(t('auth.customSignIn.errors.generic'));
  }

  async function startClientTrustVerification(): Promise<void> {
    if (!signIn) return;

    const emailCodeFactor = signIn.supportedSecondFactors?.find(
      (factor) => factor.strategy === 'email_code'
    );
    if (!emailCodeFactor) {
      showAuthError(
        t('auth.customSignIn.errors.additionalVerification', {
          status: `${signIn.status} (${t('auth.customSignIn.errors.noClientTrustMethod')})`
        })
      );
      return;
    }

    const { error: clerkError } = await signIn.mfa.sendEmailCode();
    if (clerkError) {
      showAuthError(t('auth.customSignIn.errors.generic'));
      return;
    }

    setCode('');
    setStep('client-trust');
  }

  function choosePassword(): void {
    setError(null);
    if (!validateEmail()) return;
    setStep('password');
  }

  async function submitPassword(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);
    if (!signIn || !validateEmail() || !password) return;

    try {
      const { error: clerkError } = await signIn.password({ emailAddress: identifier, password });
      if (clerkError) {
        showAuthError(t('auth.customSignIn.errors.invalidCredentials'));
        return;
      }

      if (signIn.status === 'needs_client_trust') {
        await startClientTrustVerification();
      } else {
        await finalizeSignIn();
      }
    } catch {
      showAuthError(t('auth.customSignIn.errors.generic'));
    }
  }

  async function sendEmailCode(): Promise<void> {
    setError(null);
    if (!signIn || !validateEmail()) return;

    try {
      const { error: clerkError } = await signIn.emailCode.sendCode({ emailAddress: identifier });
      if (clerkError) {
        showAuthError(t('auth.customSignIn.errors.generic'));
        return;
      }

      setCode('');
      setStep('email-code');
    } catch {
      showAuthError(t('auth.customSignIn.errors.generic'));
    }
  }

  async function verifyEmailCode(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);
    if (!signIn || code.length !== 6) return;

    try {
      const { error: clerkError } =
        step === 'client-trust'
          ? await signIn.mfa.verifyEmailCode({ code })
          : await signIn.emailCode.verifyCode({ code });
      if (clerkError) {
        showAuthError(t('auth.customSignIn.errors.invalidCode'));
        return;
      }

      await finalizeSignIn();
    } catch {
      showAuthError(t('auth.customSignIn.errors.generic'));
    }
  }

  async function signInWithGoogle(): Promise<void> {
    setError(null);
    if (!signIn) return;

    try {
      const { error: clerkError } = await signIn.sso({
        strategy: 'oauth_google',
        redirectUrl: returnTo,
        redirectCallbackUrl: `/auth/sso-callback?returnTo=${encodeURIComponent(returnTo)}`
      });
      if (clerkError) showAuthError(t('auth.customSignIn.errors.generic'));
    } catch {
      showAuthError(t('auth.customSignIn.errors.generic'));
    }
  }

  async function startOver(): Promise<void> {
    if (!signIn) return;
    try {
      const { error: clerkError } = await signIn.reset();
      if (clerkError) {
        showAuthError(t('auth.customSignIn.errors.generic'));
        return;
      }
    } catch {
      showAuthError(t('auth.customSignIn.errors.generic'));
      return;
    }
    setStep('identifier');
    setPassword('');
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
        <div className='h-10'>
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
        {step === 'email-code' || step === 'client-trust' ? (
          <form className='flex w-full flex-col items-center gap-6' onSubmit={verifyEmailCode}>
            <div className='flex flex-col items-center gap-2 text-center'>
              <h1 className='text-xl font-medium text-foreground'>
                {step === 'client-trust'
                  ? t('auth.customSignIn.clientTrustTitle')
                  : t('auth.customSignIn.codeTitle')}
              </h1>
              <p className='text-muted-foreground text-sm'>
                {step === 'client-trust'
                  ? t('auth.customSignIn.clientTrustDescription', { email: identifier })
                  : t('auth.customSignIn.codeDescription', { email: identifier })}
              </p>
            </div>
            <InputOTP
              maxLength={6}
              value={code}
              onChange={setCode}
              containerClassName='w-full justify-center'
              aria-label={
                step === 'client-trust'
                  ? t('auth.customSignIn.clientTrustCodeLabel')
                  : t('auth.customSignIn.codeLabel')
              }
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
              className='w-full'
              loading={isBusy}
              disabled={disabledAfterHydration(code.length !== 6 || !signIn)}
            >
              {t('auth.customSignIn.verifyAndSignIn')}
            </LoadingButton>
            <Button type='button' variant='link' onClick={() => void startOver()} disabled={isBusy}>
              {t('auth.customSignIn.tryAnotherMethod')}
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
              <h1 className='text-xl font-medium text-foreground'>{t('auth.signInTitle')}</h1>
              <p className='text-muted-foreground text-sm'>
                {t('auth.noAccount')}{' '}
                <Link
                  href={`/auth/sign-up${returnToQuery}`}
                  className='text-primary hover:underline'
                >
                  {t('auth.customSignIn.signUp')}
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
                disabled={disabledAfterHydration(!signIn)}
                onClick={() => void signInWithGoogle()}
              >
                <Icons.google className='size-5' />
                {t('auth.customSignIn.google')}
              </LoadingButton>

              <div className='flex w-full items-center gap-4' aria-hidden='true'>
                <div className='h-px flex-1 bg-border' />
                <span className='text-muted-foreground text-xs'>{t('auth.customSignIn.or')}</span>
                <div className='h-px flex-1 bg-border' />
              </div>

              <form
                className='flex w-full flex-col gap-4'
                onSubmit={(event) => {
                  event.preventDefault();
                  if (step === 'password') void submitPassword(event);
                  else choosePassword();
                }}
              >
                <label className='space-y-1.5 text-[13px] font-normal text-muted-foreground'>
                  {t('auth.customSignIn.emailLabel')}
                  <Input
                    type='email'
                    autoComplete='email'
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder={t('auth.customSignIn.emailPlaceholder')}
                    disabled={disabledAfterHydration(isBusy)}
                    className='h-10'
                  />
                </label>

                {step === 'password' ? (
                  <label className='space-y-1.5 text-[13px] font-normal text-muted-foreground'>
                    <span className='flex items-center justify-between'>
                      {t('auth.customSignIn.passwordLabel')}
                      <Link
                        href={`/forgot-password${returnToQuery}`}
                        className='text-primary hover:underline'
                      >
                        {t('auth.customSignIn.forgotPassword')}
                      </Link>
                    </span>
                    <Input
                      type='password'
                      autoComplete='current-password'
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder={t('auth.customSignIn.passwordPlaceholder')}
                      disabled={disabledAfterHydration(isBusy)}
                      autoFocus
                      className='h-10'
                    />
                  </label>
                ) : null}

                <LoadingButton
                  type='submit'
                  size='lg'
                  className='w-full bg-zinc-950 text-white hover:bg-zinc-800'
                  loading={isBusy}
                  disabled={disabledAfterHydration(
                    !email.trim() || (step === 'password' && !password) || !signIn
                  )}
                >
                  {step === 'password'
                    ? t('auth.customSignIn.continue')
                    : t('auth.customSignIn.continueWithPassword')}
                </LoadingButton>
                <LoadingButton
                  type='button'
                  variant='secondary'
                  size='lg'
                  className='w-full'
                  loading={isBusy}
                  disabled={disabledAfterHydration(!email.trim() || !signIn)}
                  onClick={() => void sendEmailCode()}
                >
                  <Icons.mail />
                  {t('auth.customSignIn.signInWithOtp')}
                </LoadingButton>
              </form>

              {error ? (
                <p role='alert' className='text-center text-sm text-destructive'>
                  {error}
                </p>
              ) : null}

              <p className='text-muted-foreground text-center text-xs'>
                {t('auth.termsPrefix')}{' '}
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
