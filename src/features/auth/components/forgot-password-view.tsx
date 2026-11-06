'use client';

import { LanguageSwitcher } from '@/components/language-switcher';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { LoadingButton } from '@/components/ui/loading-button';
import { useI18n } from '@/i18n/provider';
import { useSignIn } from '@clerk/nextjs';
import { sanitizeDashboardReturnTo } from '@/features/security/dashboard-return-to';
import { IconArrowLeft, IconLock, IconMail, IconShieldCheck } from '@tabler/icons-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

type ResetStep = 'email' | 'code' | 'password' | 'complete' | 'additional-verification';

function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export default function ForgotPasswordView({ returnTo: rawReturnTo }: { returnTo?: string }) {
  const { t } = useI18n();
  const { signIn, fetchStatus } = useSignIn();
  const [step, setStep] = useState<ResetStep>('email');
  const [email, setEmail] = useState('');
  const [sentEmail, setSentEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const returnTo = sanitizeDashboardReturnTo(rawReturnTo);
  const signInHref =
    returnTo === '/dashboard/overview'
      ? '/auth/sign-in'
      : `/auth/sign-in?returnTo=${encodeURIComponent(returnTo)}`;

  useEffect(() => {
    if (cooldown === 0) return;
    const timeout = window.setTimeout(() => setCooldown((value) => Math.max(0, value - 1)), 1_000);
    return () => window.clearTimeout(timeout);
  }, [cooldown]);

  async function authorizeCodeSend(identifier: string) {
    const response = await fetch('/api/auth/password-reset', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ email: identifier })
    });

    if (response.status === 429) {
      const body = (await response.json().catch(() => null)) as {
        retryAfterSeconds?: number;
      } | null;
      setCooldown(body?.retryAfterSeconds ?? 60);
      setError(t('auth.forgotPassword.rateLimited'));
      return false;
    }

    if (!response.ok) {
      setError(t('auth.forgotPassword.genericError'));
      return false;
    }

    return true;
  }

  async function sendCode() {
    const identifier = email.trim().toLowerCase();
    setError(null);
    if (!isEmail(identifier)) {
      setError(t('auth.forgotPassword.invalidEmail'));
      return;
    }
    if (!signIn || !(await authorizeCodeSend(identifier))) return;

    try {
      const { error: createError } = await signIn.create({ identifier });
      if (!createError) {
        await signIn.resetPasswordEmailCode.sendCode().catch(() => undefined);
      }
    } catch {
      // Keep the public response identical whether the account exists or the provider rejects it.
    }

    setSentEmail(identifier);
    setCooldown(60);
    setStep('code');
  }

  async function verifyCode() {
    setError(null);
    const normalizedCode = code.trim();
    if (!signIn || !/^\d{6}$/.test(normalizedCode)) {
      setError(t('auth.forgotPassword.genericError'));
      return;
    }

    const { error: verifyError } = await signIn.resetPasswordEmailCode.verifyCode({
      code: normalizedCode
    });
    if (verifyError) {
      setError(t('auth.forgotPassword.genericError'));
      return;
    }

    setStep(signIn.status === 'needs_new_password' ? 'password' : 'additional-verification');
  }

  async function resendCode() {
    setError(null);
    if (!signIn || cooldown > 0 || !(await authorizeCodeSend(sentEmail))) return;

    await signIn.resetPasswordEmailCode.sendCode().catch(() => undefined);
    setCooldown(60);
  }

  async function submitPassword() {
    setError(null);
    if (!signIn || !password || password !== confirmPassword) {
      setError(t('auth.forgotPassword.passwordMismatch'));
      return;
    }

    const { error: passwordError } = await signIn.resetPasswordEmailCode.submitPassword({
      password,
      signOutOfOtherSessions: true
    });
    if (passwordError) {
      setError(t('auth.forgotPassword.genericError'));
      return;
    }

    if (signIn.status === 'complete') {
      // Do not finalize: the reset flow must not establish a replacement session.
      await signIn.reset().catch(() => undefined);
      setPassword('');
      setConfirmPassword('');
      setStep('complete');
      return;
    }

    setStep('additional-verification');
  }

  const isBusy = fetchStatus === 'fetching';

  return (
    <div className='bg-background relative flex min-h-screen items-center justify-center px-4 py-10'>
      <LanguageSwitcher
        align='start'
        side='top'
        className='fixed bottom-4 left-4 z-50 min-w-[132px] bg-background/95 backdrop-blur'
      />
      <div className='flex w-full max-w-sm flex-col items-center gap-8'>
        <div className='flex w-full flex-col items-center gap-2 text-center'>
          <div className='bg-muted mb-1 flex size-11 items-center justify-center rounded-xl'>
            {step === 'email' ? <IconMail className='size-5' /> : <IconLock className='size-5' />}
          </div>
          <h1 className='text-xl font-medium text-zinc-950 dark:text-zinc-50'>
            {step === 'email'
              ? t('auth.forgotPassword.title')
              : step === 'code'
                ? t('auth.forgotPassword.codeTitle')
                : step === 'password'
                  ? t('auth.forgotPassword.passwordTitle')
                  : step === 'complete'
                    ? t('auth.forgotPassword.completeTitle')
                    : t('auth.forgotPassword.additionalVerification')}
          </h1>
          <p className='text-sm text-zinc-500 dark:text-zinc-400'>
            {step === 'email'
              ? t('auth.forgotPassword.description')
              : step === 'code'
                ? t('auth.forgotPassword.codeDescription', { email: sentEmail })
                : step === 'password'
                  ? t('auth.forgotPassword.passwordDescription')
                  : step === 'complete'
                    ? t('auth.forgotPassword.completeDescription')
                    : t('auth.forgotPassword.additionalVerification')}
          </p>
        </div>

        <div className='w-full space-y-4'>
          {step === 'email' ? (
            <form
              className='space-y-4'
              onSubmit={(event) => {
                event.preventDefault();
                void sendCode();
              }}
            >
              <label className='block space-y-1.5 text-[13px] font-normal text-zinc-500'>
                {t('auth.forgotPassword.emailLabel')}
                <Input
                  type='email'
                  autoComplete='email'
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder={t('auth.forgotPassword.emailPlaceholder')}
                  className='h-10 border-zinc-200 bg-white text-zinc-950 placeholder:text-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50'
                />
              </label>
              <LoadingButton type='submit' className='w-full' loading={isBusy} disabled={!signIn}>
                {t('auth.forgotPassword.continue')}
              </LoadingButton>
            </form>
          ) : null}

          {step === 'code' ? (
            <form
              className='space-y-4'
              onSubmit={(event) => {
                event.preventDefault();
                void verifyCode();
              }}
            >
              <label className='block space-y-1.5 text-[13px] font-normal text-zinc-500'>
                {t('auth.forgotPassword.codeLabel')}
                <InputOTP
                  maxLength={6}
                  autoComplete='one-time-code'
                  inputMode='numeric'
                  value={code}
                  onChange={setCode}
                  containerClassName='pt-1'
                  aria-label={t('auth.forgotPassword.codeLabel')}
                >
                  <InputOTPGroup>
                    {Array.from({ length: 6 }, (_, index) => (
                      <InputOTPSlot key={index} index={index} />
                    ))}
                  </InputOTPGroup>
                </InputOTP>
              </label>
              <LoadingButton
                type='submit'
                className='w-full'
                loading={isBusy}
                disabled={!code.trim()}
              >
                {t('auth.forgotPassword.verify')}
              </LoadingButton>
              <LoadingButton
                type='button'
                variant='ghost'
                className='w-full'
                loading={isBusy}
                disabled={cooldown > 0}
                onClick={() => void resendCode()}
              >
                {cooldown > 0
                  ? t('auth.forgotPassword.resendIn', { seconds: cooldown })
                  : t('auth.forgotPassword.resend')}
              </LoadingButton>
            </form>
          ) : null}

          {step === 'password' ? (
            <form
              className='space-y-4'
              onSubmit={(event) => {
                event.preventDefault();
                void submitPassword();
              }}
            >
              <label className='block space-y-1.5 text-[13px] font-normal text-zinc-500'>
                {t('auth.forgotPassword.newPasswordLabel')}
                <Input
                  type='password'
                  autoComplete='new-password'
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className='h-10 border-zinc-200 bg-white text-zinc-950 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50'
                />
              </label>
              <label className='block space-y-1.5 text-[13px] font-normal text-zinc-500'>
                {t('auth.forgotPassword.confirmPasswordLabel')}
                <Input
                  type='password'
                  autoComplete='new-password'
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  className='h-10 border-zinc-200 bg-white text-zinc-950 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50'
                />
              </label>
              <LoadingButton
                type='submit'
                className='w-full'
                loading={isBusy}
                disabled={!password || !confirmPassword}
              >
                {t('auth.forgotPassword.setPassword')}
              </LoadingButton>
              <p className='flex items-start gap-2 text-xs text-zinc-500 dark:text-zinc-400'>
                <IconShieldCheck className='mt-0.5 size-3.5 shrink-0' />
                {t('auth.forgotPassword.securityNote')}
              </p>
            </form>
          ) : null}

          {step === 'additional-verification' ? (
            <Link href={signInHref} className='block'>
              <Button className='w-full'>{t('auth.forgotPassword.signIn')}</Button>
            </Link>
          ) : null}

          {step === 'complete' ? (
            <Link href={signInHref} className='block'>
              <Button className='w-full'>{t('auth.forgotPassword.signIn')}</Button>
            </Link>
          ) : null}

          {error ? (
            <p role='alert' className='text-center text-sm text-destructive'>
              {error}
            </p>
          ) : null}
        </div>

        <Link
          href={signInHref}
          className='inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-950 dark:hover:text-zinc-50'
        >
          <IconArrowLeft className='size-3.5' />
          {t('auth.forgotPassword.signIn')}
        </Link>
      </div>
    </div>
  );
}
