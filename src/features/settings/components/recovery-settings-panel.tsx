'use client';

import { Icons } from '@/components/icons';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { saveBusinessRecoverySettings } from '@/features/settings/business-settings';
import type {
  RecoveryEmailSettings,
  RecoverySettings
} from '@/features/settings/recovery-settings.types';
import { useI18n } from '@/i18n/provider';
import { useEffect, useState, useTransition } from 'react';
import { toast } from 'sonner';

const DEFAULT_EMAILS: RecoveryEmailSettings[] = [
  {
    id: 'payment-failed-1',
    group: 'paymentFailed',
    delayHours: 1,
    enabled: true,
    replyTo: '',
    subject: 'Ödemeniz tamamlanamadı, sepetiniz saklandı',
    body: 'Son satın alma işleminizin ödemesi tamamlanamadı. Sepetinizi 24 saat boyunca sakladık.'
  },
  {
    id: 'payment-failed-2',
    group: 'paymentFailed',
    delayHours: 24,
    enabled: true,
    replyTo: '',
    subject: 'Ödemeniz başarısız oldu, siparişiniz hâlâ bekliyor',
    body: 'Siparişinizi tamamlamaya hazır olduğunuzda ödeme yönteminizi güncelleyebilirsiniz.'
  },
  {
    id: 'payment-failed-3',
    group: 'paymentFailed',
    delayHours: 72,
    enabled: true,
    replyTo: '',
    subject: 'Son hatırlatma: sepetinizin süresi dolmak üzere',
    body: 'Son satın alma denemeniz için saklanan sepetinizin süresi yakında dolacak.'
  },
  {
    id: 'checkout-incomplete-1',
    group: 'checkoutIncomplete',
    delayHours: 1,
    enabled: true,
    replyTo: '',
    subject: 'Sepetinizde bir ürün kaldı',
    body: 'Sepetinizdeki ürünleri tamamlamak için ödeme sayfasına geri dönebilirsiniz.'
  },
  {
    id: 'checkout-incomplete-2',
    group: 'checkoutIncomplete',
    delayHours: 24,
    enabled: true,
    replyTo: '',
    subject: 'Siparişiniz hâlâ bekliyor',
    body: 'Hazır olduğunuzda siparişinizi tamamlayabilirsiniz.'
  },
  {
    id: 'checkout-incomplete-3',
    group: 'checkoutIncomplete',
    delayHours: 72,
    enabled: true,
    replyTo: '',
    subject: 'Son hatırlatma: sepetinizin süresi dolmak üzere',
    body: 'Sepetinizi kaybetmeden önce satın alma işleminizi tamamlayın.'
  },
  {
    id: 'subscription-hold-1',
    group: 'subscriptionOnHold',
    delayHours: 24,
    enabled: true,
    replyTo: '',
    subject: 'İşlem gerekli: aboneliğiniz beklemede',
    body: 'Son ödemeniz işlenemediği için aboneliğiniz beklemede.'
  },
  {
    id: 'subscription-hold-2',
    group: 'subscriptionOnHold',
    delayHours: 72,
    enabled: true,
    replyTo: '',
    subject: 'Aboneliğiniz beklemede, ödeme yönteminizi güncelleyin',
    body: 'Aboneliğinizi yeniden etkinleştirmek için ödeme yönteminizi güncelleyin.'
  },
  {
    id: 'subscription-hold-3',
    group: 'subscriptionOnHold',
    delayHours: 120,
    enabled: true,
    replyTo: '',
    subject: 'Son hatırlatma: aboneliğiniz iptal edilebilir',
    body: 'Hizmet kesintisini önlemek için ödeme yönteminizi güncelleyin.'
  },
  {
    id: 'subscription-hold-4',
    group: 'subscriptionOnHold',
    delayHours: 168,
    enabled: true,
    replyTo: '',
    subject: 'Hemen işlem gerekli: aboneliğiniz risk altında',
    body: 'Aboneliğinize erişimi korumak için ödeme bilgilerinizi güncelleyin.'
  },
  {
    id: 'subscription-cancelled-1',
    group: 'subscriptionCancelled',
    delayHours: 24,
    enabled: true,
    replyTo: '',
    subject: 'Aboneliğiniz iptal edildi',
    body: 'Aboneliğinizi dilediğiniz zaman yeniden etkinleştirebilirsiniz.'
  },
  {
    id: 'subscription-cancelled-2',
    group: 'subscriptionCancelled',
    delayHours: 72,
    enabled: true,
    replyTo: '',
    subject: 'Aboneliğinizi tek adımda yeniden etkinleştirin',
    body: 'Ödeme yönteminizi güncelleyerek aboneliğinizi yeniden başlatın.'
  },
  {
    id: 'subscription-cancelled-3',
    group: 'subscriptionCancelled',
    delayHours: 120,
    enabled: true,
    replyTo: '',
    subject: 'Erişiminizi kaybetmeyin, aboneliğinizi yeniden etkinleştirin',
    body: 'Aboneliğinizi yeniden başlatarak hesabınıza erişmeye devam edin.'
  },
  {
    id: 'subscription-cancelled-4',
    group: 'subscriptionCancelled',
    delayHours: 168,
    enabled: true,
    replyTo: '',
    subject: 'Son hatırlatma: aboneliğinizi yeniden etkinleştirin',
    body: 'Aboneliğinizi sürdürmek için ödeme yönteminizi güncelleyin.'
  }
];

const DEFAULT_SETTINGS: RecoverySettings = {
  abandonedCartEnabled: true,
  dunningEnabled: true,
  paymentRetriesEnabled: true,
  discountEnabled: true,
  discountPercentage: 10,
  discountValidDays: 5,
  recoveryWindowDays: 13,
  emails: DEFAULT_EMAILS
};

function formatDelay(hours: number, t: ReturnType<typeof useI18n>['t']) {
  if (hours < 24) return t('settings.recovery.sentAfterHours', { count: hours });
  return t('settings.recovery.sentAfterDays', { count: Math.floor(hours / 24) });
}

export function RecoverySettingsPanel({
  initialSettings
}: {
  initialSettings: RecoverySettings | null;
}) {
  const { t } = useI18n();
  const [settings, setSettings] = useState<RecoverySettings>(initialSettings ?? DEFAULT_SETTINGS);
  const [, startTransition] = useTransition();
  const [editingEmailId, setEditingEmailId] = useState<string | null>(null);

  useEffect(() => {
    setSettings(initialSettings ?? DEFAULT_SETTINGS);
  }, [initialSettings]);

  const editingEmail = settings.emails.find((email) => email.id === editingEmailId) ?? null;

  function saveSettings(next: RecoverySettings) {
    setSettings(next);
    startTransition(async () => {
      const result = await saveBusinessRecoverySettings(next);
      toast[result.ok ? 'success' : 'error'](
        result.ok ? t('settings.recovery.saved') : t('settings.recovery.saveFailed')
      );
    });
  }

  return (
    <div className='space-y-5'>
      <Card className='border-primary/20 bg-gradient-to-r from-primary/8 via-card to-card'>
        <CardHeader>
          <div className='flex items-start justify-between gap-4'>
            <div>
              <CardTitle>{t('settings.recovery.title')}</CardTitle>
              <CardDescription>{t('settings.recovery.description')}</CardDescription>
            </div>
          </div>
        </CardHeader>
      </Card>

      <RecoverySection
        title={t('settings.recovery.abandonedCart.title')}
        description={t('settings.recovery.abandonedCart.description')}
        checked={settings.abandonedCartEnabled}
        onCheckedChange={(abandonedCartEnabled) =>
          saveSettings({ ...settings, abandonedCartEnabled })
        }
      >
        <div className='space-y-4 rounded-lg border p-4'>
          <div className='flex items-center justify-between gap-4'>
            <div>
              <div className='flex items-center gap-2'>
                <p className='text-sm font-medium'>{t('settings.recovery.discount.title')}</p>
                <Badge variant='outline'>{t('settings.recovery.draft')}</Badge>
              </div>
              <p className='text-muted-foreground mt-1 text-xs'>
                {t('settings.recovery.discount.description')}
              </p>
            </div>
            <Switch
              checked={settings.discountEnabled}
              onCheckedChange={(discountEnabled) => saveSettings({ ...settings, discountEnabled })}
            />
          </div>
          {settings.discountEnabled && (
            <div className='grid gap-3 sm:grid-cols-2'>
              <Field label={t('settings.recovery.discount.percentage')}>
                <Input
                  type='number'
                  min='1'
                  max='100'
                  value={settings.discountPercentage}
                  onChange={(event) =>
                    setSettings((current) => ({
                      ...current,
                      discountPercentage: Number(event.target.value || 1)
                    }))
                  }
                />
              </Field>
              <Field label={t('settings.recovery.discount.validDays')}>
                <Input
                  type='number'
                  min='1'
                  value={settings.discountValidDays}
                  onChange={(event) =>
                    setSettings((current) => ({
                      ...current,
                      discountValidDays: Number(event.target.value || 1)
                    }))
                  }
                />
              </Field>
            </div>
          )}
          <div className='flex justify-end'>
            <Button size='sm' onClick={() => saveSettings(settings)}>
              {t('settings.recovery.save')}
            </Button>
          </div>
        </div>
        <EmailSeries
          emails={settings.emails.filter((email) => email.group === 'paymentFailed')}
          title={t('settings.recovery.groups.paymentFailed')}
          onEdit={setEditingEmailId}
          t={t}
        />
        <EmailSeries
          emails={settings.emails.filter((email) => email.group === 'checkoutIncomplete')}
          title={t('settings.recovery.groups.checkoutIncomplete')}
          onEdit={setEditingEmailId}
          t={t}
        />
      </RecoverySection>

      <RecoverySection
        title={t('settings.recovery.dunning.title')}
        description={t('settings.recovery.dunning.description')}
        checked={settings.dunningEnabled}
        onCheckedChange={(dunningEnabled) => saveSettings({ ...settings, dunningEnabled })}
      >
        <EmailSeries
          emails={settings.emails.filter((email) => email.group === 'subscriptionOnHold')}
          title={t('settings.recovery.groups.subscriptionOnHold')}
          onEdit={setEditingEmailId}
          t={t}
        />
        <EmailSeries
          emails={settings.emails.filter((email) => email.group === 'subscriptionCancelled')}
          title={t('settings.recovery.groups.subscriptionCancelled')}
          onEdit={setEditingEmailId}
          t={t}
        />
      </RecoverySection>

      <RecoverySection
        title={t('settings.recovery.paymentRetries.title')}
        description={t('settings.recovery.paymentRetries.description')}
        checked={settings.paymentRetriesEnabled}
        onCheckedChange={(paymentRetriesEnabled) =>
          saveSettings({ ...settings, paymentRetriesEnabled })
        }
      >
        <div className='flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-end'>
          <Field label={t('settings.recovery.paymentRetries.windowDays')} className='flex-1'>
            <Input
              type='number'
              min='1'
              value={settings.recoveryWindowDays}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  recoveryWindowDays: Number(event.target.value || 1)
                }))
              }
            />
          </Field>
          <Button onClick={() => saveSettings(settings)}>{t('settings.recovery.save')}</Button>
        </div>
      </RecoverySection>

      <EmailEditorSheet
        email={editingEmail}
        open={Boolean(editingEmail)}
        onOpenChange={(open) => !open && setEditingEmailId(null)}
        onSave={(email) => {
          saveSettings({
            ...settings,
            emails: settings.emails.map((item) => (item.id === email.id ? email : item))
          });
          setEditingEmailId(null);
        }}
      />
    </div>
  );
}

function RecoverySection({
  title,
  description,
  checked,
  onCheckedChange,
  children
}: {
  title: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <Card className='overflow-hidden py-0'>
      <CardHeader className='!flex flex-row items-center justify-between gap-5 border-b py-4'>
        <div className='min-w-0'>
          <CardTitle className='text-sm'>{title}</CardTitle>
          <CardDescription className='mt-1 text-xs'>{description}</CardDescription>
        </div>
        <Switch className='shrink-0' checked={checked} onCheckedChange={onCheckedChange} />
      </CardHeader>
      {checked && <CardContent className='space-y-3 p-4'>{children}</CardContent>}
    </Card>
  );
}

function EmailSeries({
  title,
  emails,
  onEdit,
  t
}: {
  title: string;
  emails: RecoveryEmailSettings[];
  onEdit: (id: string) => void;
  t: ReturnType<typeof useI18n>['t'];
}) {
  return (
    <Accordion className='rounded-lg border'>
      <AccordionItem value={title}>
        <AccordionTrigger className='px-4 py-3 hover:no-underline'>{title}</AccordionTrigger>
        <AccordionContent className='pb-0'>
          <div className='space-y-2 border-t p-3'>
            {emails.map((email) => (
              <div key={email.id} className='flex items-center gap-3 rounded-lg border px-3 py-2.5'>
                <div className='bg-muted flex size-8 shrink-0 items-center justify-center rounded-md'>
                  <Icons.mail className='text-muted-foreground size-4' />
                </div>
                <div className='min-w-0 flex-1'>
                  <p className='mb-0! truncate text-sm font-medium'>{email.subject}</p>
                  <p className='text-muted-foreground mt-0.5 text-xs'>
                    {formatDelay(email.delayHours, t)}
                  </p>
                </div>
                <Button
                  variant='ghost'
                  size='icon-sm'
                  aria-label={t('settings.recovery.editEmail')}
                  onClick={() => onEdit(email.id)}
                >
                  <Icons.moreHorizontal />
                </Button>
              </div>
            ))}
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

function Field({
  label,
  children,
  className
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={className}>
      <span className='mb-1.5 block text-xs font-medium'>{label}</span>
      {children}
    </label>
  );
}

function EmailEditorSheet({
  email,
  open,
  onOpenChange,
  onSave
}: {
  email: RecoveryEmailSettings | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (email: RecoveryEmailSettings) => void;
}) {
  const { t } = useI18n();
  const [draft, setDraft] = useState<RecoveryEmailSettings | null>(null);
  const visibleEmail = draft ?? email;

  function updateDraft(patch: Partial<RecoveryEmailSettings>) {
    if (!visibleEmail) return;
    setDraft({ ...visibleEmail, ...patch });
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) setDraft(null);
        onOpenChange(nextOpen);
      }}
    >
      <SheetContent className='w-full gap-0 p-0 sm:!w-[min(100vw,34rem)] sm:!max-w-[34rem]'>
        <SheetHeader className='border-b px-5 py-4'>
          <SheetTitle>{t('settings.recovery.editEmail')}</SheetTitle>
          <SheetDescription>{t('settings.recovery.editEmailDescription')}</SheetDescription>
        </SheetHeader>
        {visibleEmail && (
          <div className='flex flex-1 flex-col gap-4 overflow-y-auto px-5 py-5'>
            <div className='flex items-center justify-between gap-4'>
              <span className='text-sm font-medium'>{t('settings.recovery.enableEmail')}</span>
              <Switch
                checked={visibleEmail.enabled}
                onCheckedChange={(enabled) => updateDraft({ enabled })}
              />
            </div>
            <div className='grid grid-cols-2 gap-3'>
              <Field label={t('settings.recovery.sendAfterDays')}>
                <Input
                  type='number'
                  min='0'
                  value={Math.floor(visibleEmail.delayHours / 24)}
                  onChange={(event) =>
                    updateDraft({
                      delayHours:
                        Number(event.target.value || 0) * 24 + (visibleEmail.delayHours % 24)
                    })
                  }
                />
              </Field>
              <Field label={t('settings.recovery.sendAfterHours')}>
                <Input
                  type='number'
                  min='0'
                  max='23'
                  value={visibleEmail.delayHours % 24}
                  onChange={(event) =>
                    updateDraft({
                      delayHours:
                        Math.floor(visibleEmail.delayHours / 24) * 24 +
                        Number(event.target.value || 0)
                    })
                  }
                />
              </Field>
            </div>
            <Field label={t('settings.recovery.replyTo')}>
              <Input
                type='email'
                value={visibleEmail.replyTo}
                placeholder={t('settings.recovery.replyToPlaceholder')}
                onChange={(event) => updateDraft({ replyTo: event.target.value })}
              />
            </Field>
            <Field label={t('settings.recovery.subject')}>
              <Input
                value={visibleEmail.subject}
                onChange={(event) => updateDraft({ subject: event.target.value })}
              />
            </Field>
            <Field label={t('settings.recovery.body')}>
              <Textarea
                className='min-h-44 resize-y'
                value={visibleEmail.body}
                onChange={(event) => updateDraft({ body: event.target.value })}
              />
            </Field>
          </div>
        )}
        <SheetFooter className='border-t px-5 py-4'>
          <Button className='w-full' onClick={() => visibleEmail && onSave(visibleEmail)}>
            {t('settings.recovery.saveEmail')}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
