'use client';

import { UserAvatarProfile } from '@/components/user-avatar-profile';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { EditPersonalDetailsSheet } from './edit-personal-details-sheet';
import { useI18n } from '@/i18n/provider';
import { useClerk, useUser } from '@clerk/nextjs';
import {
  IconAlertTriangle,
  IconCheck,
  IconCopy,
  IconKey,
  IconMail,
  IconPhone,
  IconShieldLock
} from '@tabler/icons-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';

const SETTING_TABS = [
  'business',
  'account',
  'subscriptions',
  'paymentMethods',
  'team',
  'communication',
  'recovery',
  'design',
  'promotions',
  'byop'
] as const;

type SettingTab = (typeof SETTING_TABS)[number];

function CopyableField({
  label,
  value,
  icon: Icon
}: {
  label: string;
  value: string;
  icon: typeof IconMail;
}) {
  const { t } = useI18n();

  async function copyValue() {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(t('settings.copied'));
    } catch {
      toast.error(t('settings.copyFailed'));
    }
  }

  return (
    <div className='space-y-1.5'>
      <p className='text-muted-foreground flex items-center gap-1.5 text-xs font-medium'>
        <Icon className='size-3.5' />
        {label}
      </p>
      <div className='relative'>
        <Input value={value} readOnly className='bg-muted/50 pr-10' />
        <Button
          type='button'
          variant='ghost'
          size='icon-sm'
          className='text-muted-foreground absolute top-1/2 right-1 -translate-y-1/2'
          onClick={copyValue}
          aria-label={t('settings.copyValue', { label })}
        >
          <IconCopy />
        </Button>
      </div>
    </div>
  );
}

export default function AccountSettingsPage({ initialPhoneNumber }: { initialPhoneNumber: string | null }) {
  const { t } = useI18n();
  const router = useRouter();
  const { signOut } = useClerk();
  const { isLoaded, user } = useUser();
  const [activeTab, setActiveTab] = useState<SettingTab>('account');
  const [phoneNumber, setPhoneNumber] = useState(initialPhoneNumber);

  if (!isLoaded || !user) {
    return <div className='h-96 animate-pulse bg-muted/30' />;
  }

  const email = user.primaryEmailAddress?.emailAddress ?? user.emailAddresses[0]?.emailAddress ?? '-';
  const phone = phoneNumber ?? user.primaryPhoneNumber?.phoneNumber ?? t('settings.noPhone');
  const isTwoFactorEnabled = user.twoFactorEnabled;

  async function startPasswordReset() {
    await signOut({ redirectUrl: '/forgot-password' });
  }

  return (
    <div className='mx-auto w-full max-w-6xl px-4 py-6 md:px-6 md:py-8'>
      <div className='mb-6 flex flex-col gap-1'>
        <h1 className='text-2xl font-semibold tracking-tight'>{t('settings.title')}</h1>
        <p className='text-muted-foreground text-sm'>{t('settings.description')}</p>
      </div>

      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as SettingTab)}>
        <TabsList
          variant='line'
          className='mb-6 flex h-auto w-full justify-start gap-5 overflow-x-auto border-b px-0 pb-2'
        >
          {SETTING_TABS.map((tab) => (
            <TabsTrigger key={tab} value={tab} className='shrink-0 px-1.5 pb-2'>
              {t(`settings.tabs.${tab}`)}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value='account' className='space-y-5'>
          <Card className='border-primary/20 bg-gradient-to-r from-primary/8 via-card to-card'>
            <CardHeader>
              <CardTitle>{t('settings.account.title')}</CardTitle>
              <CardDescription>{t('settings.account.description')}</CardDescription>
            </CardHeader>
          </Card>

          <div className='grid gap-5 lg:grid-cols-2'>
            <Card className='relative'>
              <CardHeader>
                <div className='space-y-1'>
                  <CardTitle className='text-base'>{t('settings.personal.title')}</CardTitle>
                  <CardDescription>{t('settings.personal.description')}</CardDescription>
                </div>
              </CardHeader>
              <div className='absolute top-6 right-6'>
                <EditPersonalDetailsSheet
                  user={user}
                  initialPhoneNumber={phoneNumber ?? user.primaryPhoneNumber?.phoneNumber ?? ''}
                  onPhoneNumberSaved={setPhoneNumber}
                />
              </div>
              <CardContent className='space-y-6'>
                <div className='flex items-center gap-3'>
                  <UserAvatarProfile className='size-12 rounded-xl' user={user} />
                  <div className='min-w-0'>
                    <p className='truncate font-semibold'>{user.fullName || t('settings.personal.unnamed')}</p>
                    <span className='mt-1 inline-flex rounded border border-primary/30 bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary'>
                      {t('settings.personal.accountHolder')}
                    </span>
                  </div>
                </div>
                <div className='grid gap-4 sm:grid-cols-2'>
                  <CopyableField label={t('settings.personal.email')} value={email} icon={IconMail} />
                  <CopyableField label={t('settings.personal.phone')} value={phone} icon={IconPhone} />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className='text-base'>{t('settings.security.title')}</CardTitle>
                <CardDescription>{t('settings.security.description')}</CardDescription>
              </CardHeader>
              <CardContent className='space-y-1'>
                <div className='flex items-center gap-3 rounded-lg px-1 py-3'>
                  <div className='bg-muted flex size-9 shrink-0 items-center justify-center rounded-lg'>
                    <IconKey className='text-muted-foreground size-4' />
                  </div>
                  <div className='min-w-0 flex-1'>
                    <p className='text-sm font-medium'>{t('settings.security.password')}</p>
                    <p className='text-muted-foreground text-sm'>{t('settings.security.passwordDescription')}</p>
                  </div>
                  <Button variant='outline' size='sm' onClick={startPasswordReset}>
                    {t('settings.security.manage')}
                  </Button>
                </div>
                <div className='border-border border-t' />
                <div className='flex items-center gap-3 rounded-lg px-1 py-3'>
                  <div className='bg-muted flex size-9 shrink-0 items-center justify-center rounded-lg'>
                    <IconShieldLock className='text-muted-foreground size-4' />
                  </div>
                  <div className='min-w-0 flex-1'>
                    <p className='text-sm font-medium'>{t('settings.security.twoFactor')}</p>
                    <p className='text-muted-foreground text-sm'>{t('settings.security.twoFactorDescription')}</p>
                  </div>
                  <span
                    className={
                      isTwoFactorEnabled
                        ? 'border-primary/30 bg-primary/10 text-primary inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs font-medium'
                        : 'border-border bg-muted text-muted-foreground inline-flex rounded-full border px-2 py-1 text-xs font-medium'
                    }
                  >
                    {isTwoFactorEnabled ? <IconCheck className='size-3' /> : null}
                    {isTwoFactorEnabled
                      ? t('settings.security.active')
                      : t('settings.security.inactive')}
                  </span>
                  <Button variant='outline' size='sm' onClick={() => router.push('/dashboard/profile')}>
                    {t('settings.security.manage')}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className='border-destructive/50 bg-destructive/3'>
            <CardContent className='flex flex-col gap-4 py-5 sm:flex-row sm:items-center'>
              <IconAlertTriangle className='text-destructive size-5 shrink-0' />
              <div className='min-w-0 flex-1'>
                <p className='text-destructive text-sm font-semibold'>{t('settings.emailChange.title')}</p>
                <p className='text-muted-foreground text-sm'>{t('settings.emailChange.description')}</p>
              </div>
              <Button variant='outline' onClick={() => router.push('/dashboard/profile')}>
                {t('settings.emailChange.action')}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {SETTING_TABS.filter((tab) => tab !== 'account').map((tab) => (
          <TabsContent key={tab} value={tab}>
            <Card className='border-dashed'>
              <CardContent className='py-14 text-center'>
                <p className='font-medium'>{t(`settings.tabs.${tab}`)}</p>
                <p className='text-muted-foreground mt-1 text-sm'>{t('settings.comingSoon')}</p>
              </CardContent>
            </Card>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
