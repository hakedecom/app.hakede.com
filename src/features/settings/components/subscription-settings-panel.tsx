'use client';

import { Icons } from '@/components/icons';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { updateBusinessSubscriptionToggle } from '@/features/settings/business-settings';
import { useI18n } from '@/i18n/provider';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { toast } from 'sonner';

const SUBSCRIPTION_SETTINGS = [
  'allowMultipleSubscriptions',
  'preventTrialMisuse',
  'allowSubscriptionUpdates',
  'collectPlanChangeByPaymentLink',
  'allowImmediateCancellation',
  'allowCancellationAtNextBillingDate',
  'allowSubscriptionPause',
  'billUsageAtPause',
  'subscriptionGracePeriod'
] as const;

type SubscriptionSettingKey = (typeof SUBSCRIPTION_SETTINGS)[number];
type SubscriptionSettings = Record<SubscriptionSettingKey, boolean>;

export function SubscriptionSettingsPanel({
  initialSettings,
  canManage
}: {
  initialSettings: SubscriptionSettings;
  canManage: boolean;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [settings, setSettings] = useState(initialSettings);
  const [isPending, startTransition] = useTransition();

  useEffect(() => setSettings(initialSettings), [initialSettings]);

  function updateSetting(key: SubscriptionSettingKey, enabled: boolean) {
    startTransition(async () => {
      const result = await updateBusinessSubscriptionToggle({ key, enabled });
      if (!result.ok) {
        toast.error(
          canManage ? t('settings.business.saveFailed') : t('settings.business.noPermission')
        );
        return;
      }

      setSettings((current) => ({ ...current, [key]: enabled }));
      toast.success(t('settings.business.saved'));
      router.refresh();
    });
  }

  return (
    <div className='space-y-5'>
      <Card className='border-primary/20 bg-gradient-to-r from-primary/8 via-card to-card'>
        <CardHeader>
          <CardTitle>{t('settings.subscriptions.title')}</CardTitle>
          <CardDescription>{t('settings.subscriptions.description')}</CardDescription>
        </CardHeader>
      </Card>

      <Card>
        <CardContent className='divide-y p-0'>
          {SUBSCRIPTION_SETTINGS.map((key) => (
            <div key={key} className='flex items-start gap-6 px-5 py-4 sm:px-6'>
              <div className='min-w-0 flex-1'>
                <p className='flex items-center gap-1.5 text-sm font-medium'>
                  {t(`settings.subscriptions.items.${key}.title`)}
                  <Icons.help className='text-muted-foreground size-3.5' />
                </p>
                <p className='text-muted-foreground mt-1 text-sm'>
                  {t(`settings.subscriptions.items.${key}.description`)}
                </p>
              </div>
              <Switch
                checked={settings[key]}
                disabled={!canManage || isPending}
                onCheckedChange={(enabled) => updateSetting(key, enabled)}
                aria-label={t(`settings.subscriptions.items.${key}.title`)}
              />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
