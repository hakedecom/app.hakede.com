'use client';

import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { LoadingButton } from '@/components/ui/loading-button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { useI18n } from '@/i18n/provider';
import { useUser } from '@clerk/nextjs';
import { useState } from 'react';
import { toast } from 'sonner';

type ChangeEmailStep = 'new-email' | 'verify-current' | 'verify-new';

interface EmailAddressVerification {
  verification: { status: string | null };
}

interface ManagedEmailAddress extends EmailAddressVerification {
  id: string;
  emailAddress: string;
  prepareVerification: (params: { strategy: 'email_code' }) => Promise<ManagedEmailAddress>;
  attemptVerification: (params: { code: string }) => Promise<EmailAddressVerification>;
  destroy: () => Promise<void>;
}

export function ChangeEmailCard() {
  const { t } = useI18n();
  const { isLoaded, user } = useUser();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<ChangeEmailStep>('new-email');
  const [newEmail, setNewEmail] = useState('');
  const [code, setCode] = useState('');
  const [currentEmail, setCurrentEmail] = useState<ManagedEmailAddress | null>(null);
  const [pendingEmail, setPendingEmail] = useState<ManagedEmailAddress | null>(null);
  const [isPending, setIsPending] = useState(false);

  function reset() {
    setStep('new-email');
    setNewEmail('');
    setCode('');
    setCurrentEmail(null);
    setPendingEmail(null);
  }

  function close(nextOpen: boolean, preservePendingEmail = false) {
    if (!nextOpen && pendingEmail && !preservePendingEmail) {
      void pendingEmail.destroy().catch(() => undefined);
    }
    setOpen(nextOpen);
    if (!nextOpen) reset();
  }

  async function requestCurrentEmailVerification() {
    if (!user) return;

    const email = newEmail.trim().toLowerCase();
    const existingEmail = user.primaryEmailAddress;
    if (
      !email ||
      !/^\S+@\S+\.\S+$/.test(email) ||
      email === existingEmail?.emailAddress.toLowerCase()
    ) {
      toast.error(t('settings.emailChange.invalidEmail'));
      return;
    }
    if (!existingEmail) {
      toast.error(t('settings.emailChange.failed'));
      return;
    }

    setIsPending(true);
    try {
      await existingEmail.prepareVerification({ strategy: 'email_code' });
      setCurrentEmail(existingEmail as ManagedEmailAddress);
      setCode('');
      setStep('verify-current');
    } catch {
      toast.error(t('settings.emailChange.failed'));
    } finally {
      setIsPending(false);
    }
  }

  async function verifyCurrentEmail() {
    if (!currentEmail || code.length !== 6 || !user) return;

    setIsPending(true);
    try {
      const result = await currentEmail.attemptVerification({ code });
      if (result.verification.status !== 'verified') {
        toast.error(t('settings.emailChange.invalidCode'));
        return;
      }

      const createdEmail = await user.createEmailAddress({ email: newEmail.trim().toLowerCase() });
      await createdEmail.prepareVerification({ strategy: 'email_code' });
      setPendingEmail(createdEmail as ManagedEmailAddress);
      setCode('');
      setStep('verify-new');
    } catch {
      toast.error(t('settings.emailChange.failed'));
    } finally {
      setIsPending(false);
    }
  }

  async function verifyNewEmail() {
    if (!user || !pendingEmail || !currentEmail || code.length !== 6) return;

    setIsPending(true);
    try {
      const result = await pendingEmail.attemptVerification({ code });
      if (result.verification.status !== 'verified') {
        toast.error(t('settings.emailChange.invalidCode'));
        return;
      }

      await user.update({ primaryEmailAddressId: pendingEmail.id });
      await currentEmail.destroy();
      await user.reload();
      close(false, true);
      toast.success(t('settings.emailChange.success'));
    } catch {
      toast.error(t('settings.emailChange.failed'));
    } finally {
      setIsPending(false);
    }
  }

  const verifyingCurrent = step === 'verify-current';
  const emailForCode = verifyingCurrent ? currentEmail?.emailAddress : pendingEmail?.emailAddress;

  return (
    <>
      <div className='flex flex-wrap items-center gap-4 rounded-xl border border-destructive/60 px-6 py-5'>
        <div className='flex size-8 shrink-0 items-center justify-center text-destructive'>
          <Icons.warning className='size-5' />
        </div>
        <div className='min-w-0 flex-1'>
          <p className='font-medium text-destructive'>{t('settings.emailChange.title')}</p>
          <p className='mt-1 text-sm text-muted-foreground'>
            {t('settings.emailChange.description')}
          </p>
        </div>
        <Button variant='secondary' onClick={() => setOpen(true)} disabled={!isLoaded || !user}>
          {t('settings.emailChange.action')}
        </Button>
      </div>

      <Sheet open={open} onOpenChange={(nextOpen) => close(nextOpen)}>
        <SheetContent side='right' className='flex w-full flex-col gap-0 p-0 sm:!max-w-xl'>
          <SheetHeader className='border-b px-8 py-7'>
            <SheetTitle>{t('settings.emailChange.title')}</SheetTitle>
            <SheetDescription>{t('settings.emailChange.description')}</SheetDescription>
          </SheetHeader>
          <div className='flex-1 px-8 py-8'>
            {step === 'new-email' ? (
              <label className='block space-y-2 text-sm font-medium'>
                {t('settings.emailChange.newEmailLabel')}
                <Input
                  value={newEmail}
                  type='email'
                  autoComplete='email'
                  onChange={(event) => setNewEmail(event.target.value)}
                  placeholder='name@example.com'
                />
              </label>
            ) : (
              <div className='space-y-4'>
                <div>
                  <p className='text-sm font-medium'>
                    {verifyingCurrent
                      ? t('settings.emailChange.verifyCurrentTitle')
                      : t('settings.emailChange.verifyNewTitle')}
                  </p>
                  <p className='mt-1 text-sm text-muted-foreground'>
                    {t('settings.emailChange.codeDescription', { email: emailForCode ?? '' })}
                  </p>
                </div>
                <InputOTP
                  maxLength={6}
                  value={code}
                  onChange={setCode}
                  containerClassName='justify-center'
                  aria-label={t('settings.emailChange.codeLabel')}
                >
                  <InputOTPGroup>
                    {Array.from({ length: 6 }, (_, index) => (
                      <InputOTPSlot key={index} index={index} />
                    ))}
                  </InputOTPGroup>
                </InputOTP>
              </div>
            )}
          </div>
          <SheetFooter className='border-t px-8 py-7'>
            <Button variant='outline' onClick={() => close(false)}>
              {t('settings.emailChange.cancel')}
            </Button>
            <LoadingButton
              loading={isPending}
              disabled={step === 'new-email' ? !newEmail.trim() : code.length !== 6}
              onClick={() => {
                if (step === 'new-email') void requestCurrentEmailVerification();
                else if (step === 'verify-current') void verifyCurrentEmail();
                else void verifyNewEmail();
              }}
            >
              {step === 'new-email'
                ? t('settings.emailChange.continue')
                : t('settings.emailChange.verify')}
            </LoadingButton>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </>
  );
}
