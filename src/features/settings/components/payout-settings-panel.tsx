'use client';

import { ActionButton } from '@/components/ui/action-button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useI18n } from '@/i18n/provider';
import { updateBusinessPayoutSettings } from '@/features/settings/business-settings';
import { useState, useTransition } from 'react';

type PayoutSettingsPanelProps = {
  initialSettings: {
    payoutFrequency: 'weekly' | 'bi-monthly' | 'monthly';
    minimumPayoutCents: number;
    payoutAccounts: Array<{
      id: string;
      name: string;
      lastFour: string;
      status: string;
      currency: string;
    }>;
  };
  canManage: boolean;
  canSelectWeekly: boolean;
};

export function PayoutSettingsPanel({
  initialSettings,
  canManage,
  canSelectWeekly
}: PayoutSettingsPanelProps) {
  const { locale } = useI18n();
  const initialFrequency =
    !canSelectWeekly && initialSettings.payoutFrequency === 'weekly'
      ? 'bi-monthly'
      : initialSettings.payoutFrequency;
  const [frequency, setFrequency] = useState(initialFrequency);
  const [draftFrequency, setDraftFrequency] = useState(initialFrequency);
  const [minimum, setMinimum] = useState(String(initialSettings.minimumPayoutCents / 100));
  const [savedField, setSavedField] = useState<'frequency' | 'minimum' | null>(null);
  const [error, setError] = useState(false);
  const [isPending, startTransition] = useTransition();
  const isTurkish = locale === 'tr';
  const activeAccount = initialSettings.payoutAccounts?.[0];

  const labels = isTurkish
    ? {
        customise: 'Hakedişleri özelleştir',
        description: 'Ne kadar ve ne sıklıkta ödeme alacağınızı belirleyin.',
        frequency: 'Hakediş sıklığı',
        frequencyDescription: 'Hakediş planını istediğiniz zaman değiştirebilirsiniz.',
        minimum: 'Minimum hakediş',
        minimumDescription: 'Bakiye bu tutara ulaştığında aktarım yapılır.',
        saved: 'Kaydedildi',
        save: 'Kaydet',
        linkedAccounts: 'Bağlı banka hesapları',
        activeAccount: 'Aktif banka hesabı',
        addAnother: 'Başka banka hesabı ekle',
        addDescription:
          'Hakedişlerinizin her zaman bir hedefi olması için en fazla 6 banka hesabı ekleyebilirsiniz.',
        addBank: '+ Banka hesabı ekle',
        biMonthly: 'İki ayda bir',
        weekly: 'Haftalık',
        monthly: 'Aylık',
        minimumError: 'Minimum eşik 50 $ olmalıdır'
      }
    : {
        customise: 'Customise Payouts',
        description: 'Set how much you get paid, how often, and what triggers a payout.',
        frequency: 'Payout Frequency',
        frequencyDescription:
          "You can move to a different schedule anytime but you can't go back to one you've already moved past.",
        minimum: 'Minimum Payout',
        minimumDescription: "We'll only transfer funds when your balance reaches this amount.",
        saved: 'Saved',
        save: 'Save',
        linkedAccounts: 'Linked Bank Accounts',
        activeAccount: 'Active Bank Account',
        addAnother: 'Add another bank account',
        addDescription:
          'You can add up to 6 bank accounts to ensure your payouts always have a destination.',
        addBank: '+ Add Bank Account',
        biMonthly: 'Bi-monthly',
        weekly: 'Weekly',
        monthly: 'Monthly',
        minimumError: 'Minimum threshold is $50'
      };

  function saveFrequency() {
    setFrequency(draftFrequency);
    setSavedField(null);
    startTransition(async () => {
      const result = await updateBusinessPayoutSettings({ frequency: draftFrequency });
      setSavedField(result.ok ? 'frequency' : null);
    });
  }

  function saveMinimum() {
    const amount = Number(minimum);
    if (!Number.isFinite(amount) || amount < 50) {
      setError(true);
      return;
    }
    setError(false);
    setSavedField(null);
    startTransition(async () => {
      const result = await updateBusinessPayoutSettings({
        minimumPayoutCents: Math.round(amount * 100)
      });
      setSavedField(result.ok ? 'minimum' : null);
    });
  }

  return (
    <div className='grid min-w-0 max-w-full gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(320px,0.7fr)]'>
      <Card className='min-w-0 max-w-full'>
        <CardHeader>
          <CardTitle className='text-base'>{labels.customise}</CardTitle>
          <p className='text-muted-foreground text-sm'>{labels.description}</p>
        </CardHeader>
        <CardContent className='space-y-4'>
          <div className='border-b pb-4'>
            <p className='text-sm font-medium'>{labels.frequency}</p>
            <p className='text-muted-foreground mt-1 text-sm'>{labels.frequencyDescription}</p>
            <div className='mt-3 flex items-center gap-2'>
              <select
                value={draftFrequency}
                disabled={isPending || !canManage}
                onChange={(event) => {
                  setDraftFrequency(event.target.value as typeof draftFrequency);
                  setSavedField(null);
                }}
                className='border-input bg-background h-10 w-full max-w-xs rounded-md border px-3 text-sm outline-none focus:ring-2 focus:ring-ring'
              >
                {canSelectWeekly && <option value='weekly'>{labels.weekly}</option>}
                <option value='bi-monthly'>{labels.biMonthly}</option>
                <option value='monthly'>{labels.monthly}</option>
              </select>
              <ActionButton
                size='sm'
                className='h-8 min-w-[60px]'
                onClick={saveFrequency}
                disabled={isPending || !canManage || draftFrequency === frequency}
              >
                {savedField === 'frequency' ? labels.saved : labels.save}
              </ActionButton>
            </div>
          </div>
          <div>
            <p className='text-sm font-medium'>{labels.minimum}</p>
            <p className='text-muted-foreground mt-1 text-sm'>{labels.minimumDescription}</p>
            <div className='mt-3 flex items-start gap-2'>
              <div className='w-full max-w-xs'>
                <div className='relative'>
                  <span className='text-muted-foreground pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm'>
                    $
                  </span>
                  <Input
                    disabled={!canManage}
                    value={minimum}
                    onChange={(event) => setMinimum(event.target.value)}
                    className='pl-7'
                    aria-invalid={error}
                  />
                </div>
                {error && <p className='mt-2 text-sm text-destructive'>{labels.minimumError}</p>}
              </div>
              <ActionButton
                size='sm'
                className='h-8 min-w-[60px]'
                onClick={saveMinimum}
                disabled={isPending || !canManage}
              >
                {savedField === 'minimum' ? labels.saved : labels.save}
              </ActionButton>
            </div>
          </div>
        </CardContent>
      </Card>
      <Card className='min-w-0 max-w-full'>
        <CardHeader>
          <CardTitle className='text-base'>{labels.linkedAccounts}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className='overflow-hidden rounded-lg border'>
            <div className='bg-muted/50 border-b px-4 py-3 text-xs font-semibold uppercase tracking-wide'>
              {labels.activeAccount}
            </div>
            <div className='flex items-center gap-3 px-4 py-3'>
              <span className='bg-muted flex size-8 items-center justify-center rounded-md'>⌂</span>
              <span className='flex-1 text-sm font-medium'>{activeAccount?.name ?? '—'}</span>
              <span className='rounded-md border border-emerald-300 px-2 py-1 text-xs text-emerald-700'>
                {activeAccount?.status ?? '—'}
              </span>
            </div>
          </div>
          <div className='pt-10 text-center'>
            <p className='text-sm font-medium'>{labels.addAnother}</p>
            <p className='text-muted-foreground mt-2 text-sm leading-5'>{labels.addDescription}</p>
            <button
              type='button'
              disabled={!canManage}
              className='mt-4 rounded-md bg-foreground px-3 py-2 text-xs font-medium text-background disabled:pointer-events-none disabled:opacity-50'
            >
              {labels.addBank}
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
