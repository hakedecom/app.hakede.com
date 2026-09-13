'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { toast } from 'sonner';
import {
  completeLocalTotpSetup,
  beginLocalTotpSetup,
  disableLocalTotp
} from '@/features/settings/actions';
import { useI18n } from '@/i18n/provider';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import { Input } from '@/components/ui/input';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot
} from '@/components/ui/input-otp';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger
} from '@/components/ui/alert-dialog';
import { useRouter } from 'next/navigation';

type LocalTotpManagerProps = {
  enabled: boolean;
};

export function LocalTotpManager({ enabled }: LocalTotpManagerProps) {
  const { t } = useI18n();
  const router = useRouter();
  const [setupOpen, setSetupOpen] = useState(false);
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [confirmSavedOpen, setConfirmSavedOpen] = useState(false);
  const [disableOpen, setDisableOpen] = useState(false);
  const [disableStepUpOpen, setDisableStepUpOpen] = useState(false);
  const [disableMethod, setDisableMethod] = useState<'totp' | 'recovery'>('totp');
  const [disableOtpCode, setDisableOtpCode] = useState('');
  const [disableRecoveryCode, setDisableRecoveryCode] = useState('');
  const [setupSecret, setSetupSecret] = useState('');
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [isBootstrapping, setIsBootstrapping] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isDisabling, setIsDisabling] = useState(false);
  const setupRequestInFlightRef = useRef(false);

  const recoveryText = useMemo(() => recoveryCodes.join('\n'), [recoveryCodes]);

  useEffect(() => {
    if (!setupOpen || enabled || setupSecret || setupRequestInFlightRef.current) return;

    let cancelled = false;
    setupRequestInFlightRef.current = true;
    setIsBootstrapping(true);
    void beginLocalTotpSetup()
      .then((result) => {
        if (cancelled) return;
        if (!result.ok) {
          toast.error(t('settings.security.totp.errors.generic'));
          setSetupOpen(false);
          return;
        }

        setSetupSecret(result.setup.secret);
        setQrCodeDataUrl(result.setup.qrCodeDataUrl);
      })
      .catch(() => {
        if (!cancelled) {
          toast.error(t('settings.security.totp.errors.generic'));
          setSetupOpen(false);
        }
      })
      .finally(() => {
        setupRequestInFlightRef.current = false;
        if (!cancelled) setIsBootstrapping(false);
      });

    return () => {
      cancelled = true;
    };
  }, [enabled, setupOpen, setupSecret, t]);

  function resetSetupState() {
    setupRequestInFlightRef.current = false;
    setSetupSecret('');
    setQrCodeDataUrl('');
    setOtpCode('');
  }

  function resetRecoveryState() {
    setRecoveryCodes([]);
    setConfirmSavedOpen(false);
  }

  async function copyText(value: string, successKey: string) {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(t(successKey));
    } catch {
      toast.error(t('settings.security.totp.errors.copyFailed'));
    }
  }

  function downloadRecoveryCodes() {
    const blob = new Blob([`${recoveryText}\n`], {
      type: 'text/plain;charset=utf-8'
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'hakede-recovery-codes.txt';
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function handleVerifySetup() {
    setIsVerifying(true);
    try {
      const result = await completeLocalTotpSetup(otpCode);
      if (!result.ok) {
        toast.error(
          result.code === 'RATE_LIMITED'
            ? t('settings.security.totp.errors.rateLimited')
            : t('settings.security.totp.errors.invalidCode')
        );
        return;
      }

      setSetupOpen(false);
      setRecoveryCodes(result.recoveryCodes);
      setRecoveryOpen(true);
      resetSetupState();
      toast.success(t('settings.security.totp.enabledToast'));
      router.refresh();
    } finally {
      setIsVerifying(false);
    }
  }

  function resetDisableState() {
    setDisableMethod('totp');
    setDisableOtpCode('');
    setDisableRecoveryCode('');
  }

  async function handleDisable() {
    setIsDisabling(true);
    try {
      const result = await disableLocalTotp(
        disableMethod === 'totp' ? { token: disableOtpCode } : { recoveryCode: disableRecoveryCode }
      );
      if (!result.ok) {
        toast.error(
          result.code === 'RATE_LIMITED'
            ? t('auth.totp.errors.rateLimited')
            : result.code === 'INVALID_CODE'
              ? t('auth.totp.errors.generic')
              : t('settings.security.totp.errors.disableFailed')
        );
        return;
      }

      setDisableStepUpOpen(false);
      resetDisableState();
      toast.success(t('settings.security.totp.disabledToast'));
      router.refresh();
    } finally {
      setIsDisabling(false);
    }
  }

  return (
    <>
      <span
        className={
          enabled
            ? 'inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-100'
            : 'inline-flex rounded-full border border-red-200 bg-red-50 px-2 py-1 text-xs font-medium text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-100'
        }
      >
        {enabled ? <Icons.check className='size-3' /> : null}
        {enabled ? t('settings.security.active') : t('settings.security.inactive')}
      </span>

      {enabled ? (
        <AlertDialog open={disableOpen} onOpenChange={setDisableOpen}>
          <AlertDialogTrigger render={<Button variant='destructive' size='sm' />}>
            {t('settings.security.totp.disable')}
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t('settings.security.totp.disableConfirmTitle')}</AlertDialogTitle>
              <AlertDialogDescription>
                {t('settings.security.totp.disableConfirmDescription')}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
              <AlertDialogAction
                variant='destructive'
                onClick={() => {
                  setDisableOpen(false);
                  setDisableStepUpOpen(true);
                }}
              >
                {t('settings.security.totp.disable')}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : (
        <Button variant='outline' size='sm' onClick={() => setSetupOpen(true)}>
          {t('settings.security.totp.enable')}
        </Button>
      )}

      <Dialog
        open={disableStepUpOpen}
        onOpenChange={(nextOpen) => {
          setDisableStepUpOpen(nextOpen);
          if (!nextOpen) resetDisableState();
        }}
      >
        <DialogContent className='max-w-md'>
          <DialogHeader>
            <DialogTitle>{t('auth.totp.authenticatorTitle')}</DialogTitle>
            <DialogDescription>
              {t('settings.security.totp.disableConfirmDescription')}
            </DialogDescription>
          </DialogHeader>
          <div className='flex flex-col gap-4'>
            {disableMethod === 'totp' ? (
              <InputOTP
                maxLength={6}
                value={disableOtpCode}
                onChange={setDisableOtpCode}
                containerClassName='justify-center'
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
                value={disableRecoveryCode}
                onChange={(event) => setDisableRecoveryCode(event.target.value)}
                placeholder={t('auth.totp.recoveryPlaceholder')}
                autoComplete='one-time-code'
                aria-label={t('auth.totp.tabs.recovery')}
              />
            )}
            <Button
              type='button'
              variant='link'
              className='self-center'
              onClick={() =>
                setDisableMethod((current) => (current === 'totp' ? 'recovery' : 'totp'))
              }
            >
              {disableMethod === 'totp'
                ? t('auth.totp.useRecovery')
                : t('auth.totp.useAuthenticator')}
            </Button>
            <LoadingButton
              loading={isDisabling}
              onClick={handleDisable}
              disabled={
                disableMethod === 'totp' ? disableOtpCode.length !== 6 : !disableRecoveryCode.trim()
              }
              variant='destructive'
              className='w-full'
            >
              {t('settings.security.totp.disable')}
            </LoadingButton>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={setupOpen}
        onOpenChange={(nextOpen) => {
          setSetupOpen(nextOpen);
          if (!nextOpen) resetSetupState();
        }}
      >
        <DialogContent className='max-w-xl gap-0 p-0 sm:max-w-xl'>
          <DialogHeader className='border-b px-6 py-5'>
            <DialogTitle>{t('settings.security.totp.setupTitle')}</DialogTitle>
            <DialogDescription>{t('settings.security.totp.setupDescription')}</DialogDescription>
          </DialogHeader>

          <div className='flex flex-col gap-6 px-6 py-5'>
            <div className='flex items-start gap-4'>
              <div className='bg-muted flex size-14 shrink-0 items-center justify-center rounded-xl'>
                <Icons.add />
              </div>
              <div className='flex-1'>
                <p className='font-medium'>{t('settings.security.totp.downloadTitle')}</p>
                <p className='text-muted-foreground text-sm'>
                  {t('settings.security.totp.downloadDescription')}
                </p>
              </div>
            </div>

            <div className='border-border border-t' />

            <div className='flex items-start gap-4'>
              <div className='bg-muted flex size-14 shrink-0 items-center justify-center rounded-xl'>
                <Icons.qrCode />
              </div>
              <div className='flex-1'>
                <p className='font-medium'>{t('settings.security.totp.scanTitle')}</p>
                <p className='text-muted-foreground text-sm'>
                  {t('settings.security.totp.scanDescription')}
                </p>
              </div>
            </div>

            <div className='bg-muted/40 rounded-xl border p-6'>
              <div className='flex flex-col items-center gap-5'>
                <div className='rounded-2xl bg-white p-4'>
                  {qrCodeDataUrl ? (
                    <Image
                      src={qrCodeDataUrl}
                      alt={t('settings.security.totp.qrAlt')}
                      width={192}
                      height={192}
                      unoptimized
                    />
                  ) : (
                    <div className='bg-muted text-muted-foreground flex size-48 flex-col items-center justify-center gap-3 rounded-xl text-center text-sm'>
                      <Icons.spinner className='size-6 animate-spin' />
                      <span>{t('settings.security.totp.qrGenerating')}</span>
                    </div>
                  )}
                </div>

                <div className='w-full max-w-md'>
                  <div className='relative'>
                    <Input
                      value={setupSecret}
                      readOnly
                      className='bg-background pr-11 text-center font-mono tracking-[0.2em]'
                    />
                    <Button
                      type='button'
                      variant='ghost'
                      size='icon-sm'
                      className='absolute top-1/2 right-1 -translate-y-1/2'
                      onClick={() =>
                        void copyText(setupSecret, 'settings.security.totp.secretCopied')
                      }
                      aria-label={t('settings.security.totp.copySecret')}
                      disabled={!setupSecret}
                    >
                      <Icons.copy />
                    </Button>
                  </div>
                  <div className='text-muted-foreground mt-3 flex min-h-5 items-center justify-center gap-2 text-center text-sm'>
                    {isBootstrapping ? (
                      <>
                        <Icons.spinner className='size-4 animate-spin' />
                        <span>{t('settings.security.totp.secretGenerating')}</span>
                      </>
                    ) : (
                      t('settings.security.totp.manualKeyHint')
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className='border-border border-t' />

            <div className='flex items-start gap-4'>
              <div className='bg-muted flex size-14 shrink-0 items-center justify-center rounded-xl'>
                <Icons.key />
              </div>
              <div className='flex-1'>
                <p className='font-medium'>{t('settings.security.totp.verifyTitle')}</p>
                <p className='text-muted-foreground text-sm'>
                  {t('settings.security.totp.verifyDescription')}
                </p>
              </div>
            </div>

            <div className='flex flex-col gap-4'>
              <InputOTP
                maxLength={6}
                value={otpCode}
                onChange={setOtpCode}
                containerClassName='justify-center'
                aria-label={t('settings.security.totp.verifyInputLabel')}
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

              <LoadingButton
                loading={isVerifying}
                onClick={handleVerifySetup}
                disabled={otpCode.length !== 6 || isBootstrapping}
                className='w-full'
              >
                {t('settings.security.totp.verifyAction')}
              </LoadingButton>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={recoveryOpen}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && recoveryCodes.length > 0) {
            setConfirmSavedOpen(true);
            return;
          }

          setRecoveryOpen(nextOpen);
          if (!nextOpen) resetRecoveryState();
        }}
      >
        <DialogContent className='max-w-2xl gap-0 p-0 sm:max-w-2xl'>
          <DialogHeader className='border-b px-6 py-5'>
            <DialogTitle>{t('settings.security.totp.recoveryTitle')}</DialogTitle>
            <DialogDescription>{t('settings.security.totp.recoveryDescription')}</DialogDescription>
          </DialogHeader>

          <div className='flex flex-col gap-5 px-6 py-5'>
            <div>
              <p className='font-medium'>{t('settings.security.totp.recoveryCodesTitle')}</p>
              <p className='text-muted-foreground mt-1 text-sm'>
                {t('settings.security.totp.recoveryCodesDescription')}
              </p>
            </div>

            <div className='bg-muted/40 rounded-xl border p-6'>
              <div className='grid gap-3 sm:grid-cols-2'>
                {recoveryCodes.map((code) => (
                  <div key={code} className='rounded-lg bg-background px-4 py-3 font-mono text-sm'>
                    {code}
                  </div>
                ))}
              </div>
            </div>

            <div className='grid gap-3 sm:grid-cols-2'>
              <Button type='button' variant='outline' onClick={downloadRecoveryCodes}>
                <Icons.download data-icon='inline-start' />
                {t('settings.security.totp.downloadCodes')}
              </Button>
              <Button
                type='button'
                variant='outline'
                onClick={() => void copyText(recoveryText, 'settings.security.totp.codesCopied')}
              >
                <Icons.copy data-icon='inline-start' />
                {t('settings.security.totp.copyCodes')}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmSavedOpen} onOpenChange={setConfirmSavedOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia>
              <Icons.key />
            </AlertDialogMedia>
            <AlertDialogTitle>{t('settings.security.totp.savedPromptTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('settings.security.totp.savedPromptDescription')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('settings.security.totp.goBack')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setConfirmSavedOpen(false);
                setRecoveryOpen(false);
                resetRecoveryState();
              }}
            >
              {t('settings.security.totp.savedPromptConfirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
