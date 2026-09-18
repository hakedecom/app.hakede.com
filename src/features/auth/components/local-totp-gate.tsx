'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { verifyLocalTotpChallenge } from '@/features/auth/actions/local-totp';
import { useI18n } from '@/i18n/provider';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LoadingButton } from '@/components/ui/loading-button';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot
} from '@/components/ui/input-otp';

type LocalTotpGateProps = {
  returnTo: string;
  method: 'totp' | 'recovery';
};

export function LocalTotpGate({ returnTo, method }: LocalTotpGateProps) {
  const { t } = useI18n();
  const [otpCode, setOtpCode] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [isPending, setIsPending] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const submissionInFlightRef = useRef(false);

  async function submit(method: 'totp' | 'recovery') {
    if (submissionInFlightRef.current || isCompleting) return;

    submissionInFlightRef.current = true;
    setIsPending(true);
    let completed = false;
    try {
      const result = await verifyLocalTotpChallenge({
        method,
        value: method === 'totp' ? otpCode : recoveryCode,
        returnTo
      });

      if (!result.ok) {
        if (method === 'totp') setOtpCode('');
        toast.error(
          result.code === 'RATE_LIMITED'
            ? t('auth.totp.errors.rateLimited')
            : t('auth.totp.errors.generic')
        );
        return;
      }

      toast.success(t('auth.totp.success.verified'));
      completed = true;
      setIsCompleting(true);
      // The session security state changed on the server. Use a document
      // navigation so the dashboard is rendered with the updated state.
      window.setTimeout(() => window.location.replace(result.redirectTo), 700);
    } catch {
      toast.error(t('auth.totp.errors.generic'));
    } finally {
      if (!completed) {
        submissionInFlightRef.current = false;
        setIsPending(false);
      }
    }
  }

  const isTotp = method === 'totp';

  useEffect(() => {
    if (isTotp && otpCode.length === 6) {
      void submit('totp');
    }
  }, [isTotp, otpCode]);

  return (
    <main className='bg-background flex min-h-screen items-center justify-center px-4 py-10'>
      <section className='flex w-full max-w-md flex-col items-center gap-7 text-center'>
        <div className='bg-muted flex size-14 items-center justify-center rounded-xl border'>
          <Icons.key />
        </div>
        <div className='flex flex-col gap-3'>
          <h1 className='text-2xl font-semibold tracking-tight'>
            {isTotp ? t('auth.totp.authenticatorTitle') : t('auth.totp.recoveryTitle')}
          </h1>
          <p className='text-muted-foreground text-sm leading-6'>
            {isTotp ? t('auth.totp.authenticatorDescription') : t('auth.totp.recoveryDescription')}
          </p>
        </div>

        <form
          className='flex w-full flex-col gap-4'
          onSubmit={(event: FormEvent<HTMLFormElement>) => {
            event.preventDefault();
            void submit(method);
          }}
        >
          {isTotp ? (
            <InputOTP
              maxLength={6}
              value={otpCode}
              onChange={setOtpCode}
              disabled={isPending || isCompleting}
              containerClassName='w-full justify-center'
              aria-label={t('auth.totp.codeLabel')}
            >
              <InputOTPGroup>
                <InputOTPSlot index={0} />
                <InputOTPSlot index={1} />
                <InputOTPSlot index={2} />
              </InputOTPGroup>
              <InputOTPSeparator />
              <InputOTPGroup>
                <InputOTPSlot index={3} />
                <InputOTPSlot index={4} />
                <InputOTPSlot index={5} />
              </InputOTPGroup>
            </InputOTP>
          ) : (
            <Input
              value={recoveryCode}
              onChange={(event) => setRecoveryCode(event.target.value)}
              disabled={isPending || isCompleting}
              placeholder={t('auth.totp.recoveryPlaceholder')}
              autoCapitalize='none'
              autoCorrect='off'
              spellCheck={false}
            />
          )}
          <LoadingButton
            type='submit'
            loading={isPending || isCompleting}
            disabled={
              isPending || isCompleting || (isTotp ? otpCode.length !== 6 : !recoveryCode.trim())
            }
            className='w-full'
          >
            {isTotp ? t('auth.totp.verify') : t('auth.totp.verifyRecovery')}
          </LoadingButton>
        </form>

        <Button
          type='button'
          variant='link'
          className='h-auto p-0 text-sm'
          disabled={isPending || isCompleting}
          onClick={() =>
            window.location.assign(
              `${isTotp ? '/2fa/backup' : '/2fa'}?returnTo=${encodeURIComponent(returnTo)}`
            )
          }
        >
          {isTotp ? t('auth.totp.useRecovery') : t('auth.totp.useAuthenticator')}
        </Button>
      </section>
    </main>
  );
}
