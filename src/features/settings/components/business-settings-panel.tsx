'use client';

import { CountryFlag } from '@/components/country-flag';
import Image from 'next/image';
import { Icons } from '@/components/icons';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList
} from '@/components/ui/command';
import { Input } from '@/components/ui/input';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot
} from '@/components/ui/input-otp';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { Switch } from '@/components/ui/switch';
import { AddBusinessOrBrandSheet } from './add-business-or-brand-sheet';
import { BrandEditorSheet, type EditableBrand } from './brand-editor-sheet';
import {
  archiveBusinessBrand,
  beginBusinessArchiveOtp,
  confirmBusinessArchiveOtp,
  saveBusinessCharmPricing,
  saveBusinessPppPrices,
  updateBusinessCheckoutToggle,
  updateBusinessIntegration,
  updateBusinessTimezone,
  updateVisaRapidDisputeThreshold
} from '@/features/settings/business-settings';
import { DEFAULT_PPP_PRICES, PPP_COUNTRY_CODES } from '@/features/settings/ppp-defaults';
import type { RecoverySettings } from '@/features/settings/recovery-settings.types';
import { useI18n } from '@/i18n/provider';
import { cn } from '@/lib/utils';
import { useClerk, useOrganization, useUser } from '@clerk/nextjs';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import type React from 'react';
import { toast } from 'sonner';

type ToggleKey =
  | 'adaptiveCurrencyEnabled'
  | 'adaptiveCurrencyFeesInclusive'
  | 'charmPricingEnabled'
  | 'threeDSecureEnabled'
  | 'visaRapidDisputeResolutionEnabled'
  | 'googleAnalyticsEnabled'
  | 'googleTagManagerEnabled'
  | 'metaPixelEnabled';

type IntegrationKey =
  | 'googleAnalyticsMeasurementId'
  | 'googleTagManagerContainerId'
  | 'metaPixelId'
  | 'customerPortalReturnUrl';

interface BusinessSettingsState {
  businessId: string | null;
  businessPublicId: string | null;
  primaryBrand: {
    supportEmail: string | null;
    description: string | null;
    logoDataUrl: string | null;
  };
  adaptiveCurrencyEnabled: boolean;
  adaptiveCurrencyFeesInclusive: boolean;
  charmPricingEnabled: boolean;
  charmPricingMode: 'nearest' | 'floor' | 'ceiling' | 'whole';
  charmPricingSteps: Record<string, number>;
  threeDSecureEnabled: boolean;
  visaRapidDisputeResolutionEnabled: boolean;
  visaRapidDisputeThresholdCents: number;
  googleAnalyticsEnabled: boolean;
  googleAnalyticsMeasurementId: string | null;
  googleTagManagerEnabled: boolean;
  googleTagManagerContainerId: string | null;
  metaPixelEnabled: boolean;
  metaPixelId: string | null;
  customerPortalReturnUrl: string | null;
  allowMultipleSubscriptions: boolean;
  preventTrialMisuse: boolean;
  allowSubscriptionUpdates: boolean;
  collectPlanChangeByPaymentLink: boolean;
  allowImmediateCancellation: boolean;
  allowCancellationAtNextBillingDate: boolean;
  allowSubscriptionPause: boolean;
  billUsageAtPause: boolean;
  subscriptionGracePeriod: boolean;
  paymentMethods: Record<string, boolean>;
  communicationRecipients: Array<{
    email: string;
    events: Record<string, boolean>;
  }>;
  recoverySettings: RecoverySettings | null;
  timezone: string;
  pppPrices: Record<string, number>;
  secondaryBrands: Array<{
    id: string;
    clerkOrgId: string | null;
    name: string;
    supportEmail: string | null;
    description: string | null;
    logoDataUrl: string | null;
  }>;
}

const CHARM_RANGES = [
  '1-9',
  '10-99',
  '100-999',
  '1000-9999',
  '10000-99999',
  '100000-999999',
  '1000000-9999999',
  '10000000+'
] as const;
const CHARM_STEP_LIMITS: Record<(typeof CHARM_RANGES)[number], number | null> = {
  '1-9': 9,
  '10-99': 99,
  '100-999': 999,
  '1000-9999': 9999,
  '10000-99999': 99999,
  '100000-999999': 999999,
  '1000000-9999999': 9999999,
  '10000000+': null
};

function getCharmStepInputs(steps: Record<string, number>): Record<string, string> {
  return Object.fromEntries(CHARM_RANGES.map((range) => [range, String(steps[range] ?? 1)]));
}

function getValidCharmStep(value: number | undefined, fallback: number): number {
  return value !== undefined && Number.isFinite(value) && value >= 1 ? value : fallback;
}

const countryCodes = PPP_COUNTRY_CODES;
const CHARM_CURRENCIES = [
  { code: 'USD', countryCode: 'US' },
  { code: 'EUR', countryCode: 'EU' },
  { code: 'TRY', countryCode: 'TR' },
  { code: 'GBP', countryCode: 'GB' }
] as const;
const ARCHIVE_CONDITION_KEYS = [
  'noRecentPayments',
  'zeroWalletBalances',
  'noPayoutsInProgress',
  'noOpenDisputes',
  'noPendingRefunds',
  'noLiveSubscriptions',
  'zeroCustomerBalances',
  'noSecondaryBrands'
] as const;

function getCharmRoundingStep(amount: number, steps: Record<string, number>) {
  if (amount < 10) return getValidCharmStep(steps['1-9'], 1);
  if (amount < 100) return getValidCharmStep(steps['10-99'], 10);
  if (amount < 1000) return getValidCharmStep(steps['100-999'], 100);
  if (amount < 10000) return getValidCharmStep(steps['1000-9999'], 1000);
  if (amount < 100000) return getValidCharmStep(steps['10000-99999'], 10000);
  if (amount < 1000000) return getValidCharmStep(steps['100000-999999'], 10000);
  if (amount < 10000000) return getValidCharmStep(steps['1000000-9999999'], 10000);
  return getValidCharmStep(steps['10000000+'], 10000);
}

function getCharmPrice(
  amount: number,
  step: number,
  mode: BusinessSettingsState['charmPricingMode']
) {
  const rounded =
    mode === 'floor'
      ? Math.floor(amount / step) * step
      : mode === 'ceiling'
        ? Math.ceil(amount / step) * step
        : Math.round(amount / step) * step;

  // A valid positive product price must never become free because its step is larger.
  if (amount > 0 && rounded <= 0) return amount;

  return mode === 'whole' ? rounded : Math.max(0, rounded - 0.01);
}

export function BusinessSettingsPanel({
  initialSettings,
  canManage,
  view = 'business'
}: {
  initialSettings: BusinessSettingsState;
  canManage: boolean;
  view?: 'business' | 'pricing' | 'tracking' | 'storefront' | 'disputes';
}) {
  const { t } = useI18n();
  const router = useRouter();
  const clerk = useClerk();
  const { user } = useUser();
  const { organization } = useOrganization();
  const [settings, setSettings] = useState(initialSettings);
  const [isPending, startTransition] = useTransition();
  const [pppOpen, setPppOpen] = useState(false);
  const [charmOpen, setCharmOpen] = useState(false);
  const [addSheetOpen, setAddSheetOpen] = useState(false);
  const [editingBrand, setEditingBrand] = useState<EditableBrand | null>(null);
  const [brandToArchive, setBrandToArchive] = useState<
    BusinessSettingsState['secondaryBrands'][number] | null
  >(null);
  const [archiveTargetBrandId, setArchiveTargetBrandId] = useState('');
  const [archiveConditionsOpen, setArchiveConditionsOpen] = useState(false);
  const [archiveDialogOpen, setArchiveDialogOpen] = useState(false);
  const [archiveOtpStep, setArchiveOtpStep] = useState<'confirm' | 'otp'>('confirm');
  const [archiveOtpCode, setArchiveOtpCode] = useState('');
  const [archiveOtpEmail, setArchiveOtpEmail] = useState('');
  const [visaThreshold, setVisaThreshold] = useState(
    String(initialSettings.visaRapidDisputeThresholdCents / 100)
  );
  const hasSecondaryBrands = settings.secondaryBrands.length > 0;
  const showBusiness = view === 'business';
  const showPricing = view === 'pricing';
  const showTracking = view === 'tracking';
  const showStorefront = view === 'storefront';
  const showDisputes = view === 'disputes';

  useEffect(() => {
    setSettings(initialSettings);
    setVisaThreshold(String(initialSettings.visaRapidDisputeThresholdCents / 100));
  }, [initialSettings]);

  function handleResult(result: { ok: boolean }) {
    if (!result.ok) {
      toast.error(
        canManage ? t('settings.business.saveFailed') : t('settings.business.noPermission')
      );
      return false;
    }
    toast.success(t('settings.business.saved'));
    router.refresh();
    return true;
  }

  function updateToggle(key: ToggleKey, enabled: boolean) {
    startTransition(async () => {
      const result = await updateBusinessCheckoutToggle({ key, enabled });
      if (!result.ok) {
        handleResult(result);
        return;
      }

      // PPP and Charm Pricing depend on Adaptive Currency. Turning the parent
      // Dependent Adaptive Currency settings must also be disabled when the
      // parent feature is turned off.
      if (key === 'adaptiveCurrencyEnabled' && !enabled) {
        for (const dependentKey of [
          'adaptiveCurrencyFeesInclusive',
          'charmPricingEnabled'
        ] as const) {
          const dependentResult = await updateBusinessCheckoutToggle({
            key: dependentKey,
            enabled: false
          });
          if (!dependentResult.ok) {
            handleResult(dependentResult);
            return;
          }
        }
      }

      if (handleResult({ ok: true })) {
        setSettings((current) => ({
          ...current,
          [key]: enabled,
          ...(key === 'adaptiveCurrencyEnabled' && !enabled
            ? {
                adaptiveCurrencyFeesInclusive: false,
                charmPricingEnabled: false
              }
            : {})
        }));
      }
    });
  }

  function saveIntegration(key: IntegrationKey, value: string) {
    startTransition(async () => {
      const result = await updateBusinessIntegration({ key, value });
      if (handleResult(result)) setSettings((current) => ({ ...current, [key]: value || null }));
    });
  }

  function saveVisaThreshold() {
    const amount = Number(visaThreshold);
    startTransition(async () => {
      const result = await updateVisaRapidDisputeThreshold(amount);
      if (handleResult(result)) {
        setSettings((current) => ({
          ...current,
          visaRapidDisputeThresholdCents: Math.round(amount * 100)
        }));
      }
    });
  }

  function archiveErrorMessage(code: string) {
    if (code === 'LAST_BUSINESS') return t('settings.business.archive.lastBusiness');
    if (code === 'HAS_ACTIVE_BRANDS') return t('settings.business.archive.activeBrands');
    if (code === 'RATE_LIMITED') return t('settings.business.archive.otpRateLimited');
    if (code === 'MAIL_NOT_CONFIGURED') return t('settings.business.archive.otpMailNotConfigured');
    if (code === 'MAIL_DELIVERY_FAILED') return t('settings.business.archive.otpMailFailed');
    if (code === 'EMAIL_UNAVAILABLE') return t('settings.business.archive.otpEmailUnavailable');
    if (code === 'NO_FALLBACK_ORGANIZATION') return t('settings.business.archive.lastBusiness');
    if (code === 'EXPIRED_CODE') return t('settings.business.archive.otpExpired');
    if (code === 'TOO_MANY_ATTEMPTS') return t('settings.business.archive.otpTooManyAttempts');
    if (code === 'INVALID_CODE') return t('settings.business.archive.otpInvalid');
    return t('settings.business.saveFailed');
  }

  function closeArchiveDialog(open: boolean) {
    if (isPending) return;
    setArchiveDialogOpen(open);
    if (!open) {
      setArchiveOtpStep('confirm');
      setArchiveOtpCode('');
      setArchiveOtpEmail('');
    }
  }

  function beginArchiveBusinessOtp() {
    startTransition(async () => {
      const result = await beginBusinessArchiveOtp();
      if (!result.ok) {
        toast.error(archiveErrorMessage(result.code));
        return;
      }
      setArchiveOtpEmail(result.email);
      setArchiveOtpStep('otp');
      toast.success(t('settings.business.archive.otpSent'));
    });
  }

  function confirmArchiveBusinessOtp() {
    startTransition(async () => {
      const result = await confirmBusinessArchiveOtp(archiveOtpCode);
      if (!result.ok) {
        toast.error(archiveErrorMessage(result.code));
        return;
      }
      toast.success(t('settings.business.archive.archived'));
      closeArchiveDialog(false);
      try {
        await clerk.setActive({ organization: result.fallbackOrganizationId });
        router.replace('/dashboard/overview');
      } catch {
        router.replace('/dashboard/overview');
      }
    });
  }

  function handleArchiveBrand() {
    if (!brandToArchive) return;
    startTransition(async () => {
      const result = await archiveBusinessBrand(brandToArchive.id, archiveTargetBrandId);
      if (!result.ok) {
        toast.error(t('settings.business.saveFailed'));
        return;
      }
      setSettings((current) => ({
        ...current,
        secondaryBrands: current.secondaryBrands.filter((brand) => brand.id !== brandToArchive.id)
      }));
      setBrandToArchive(null);
      setArchiveTargetBrandId('');
      toast.success(t('settings.business.brandArchived'));
      router.refresh();
    });
  }

  return (
    <div className='space-y-5'>
      {!canManage && (
        <div className='border-warning/30 bg-warning/10 text-warning-foreground flex items-center gap-2 rounded-lg border px-4 py-3 text-sm'>
          <Icons.lock className='size-4 shrink-0' />
          {t('settings.business.noPermission')}
        </div>
      )}

      <div
        className={cn(
          'space-y-5',
          showBusiness && 'grid items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(20rem,1fr)]'
        )}
      >
        {showBusiness && (
          <Card>
            <CardHeader>
              <CardTitle className='text-base'>{t('settings.business.info')}</CardTitle>
              <CardDescription>{t('settings.business.infoDescription')}</CardDescription>
            </CardHeader>
            <CardContent className='space-y-4'>
              <CopyableValue
                label={t('settings.personal.email')}
                value={user?.primaryEmailAddress?.emailAddress ?? '-'}
              />
              <CopyableValue
                label={t('settings.business.businessId')}
                value={settings.businessPublicId ?? '-'}
              />
            </CardContent>
          </Card>
        )}

        {showBusiness && (
          <Card className='h-fit xl:row-span-2 xl:sticky xl:top-20'>
            <CardHeader className='space-y-2'>
              <div className='flex items-center justify-between gap-4'>
                <CardTitle className='text-base'>{t('settings.business.brands')}</CardTitle>
                <Button
                  size='icon-sm'
                  disabled={!canManage}
                  onClick={() => setAddSheetOpen(true)}
                  aria-label={t('settings.business.addBusinessOrBrand')}
                >
                  <Icons.add />
                </Button>
              </div>
              <CardDescription>{t('settings.business.brandsDescription')}</CardDescription>
            </CardHeader>
            <CardContent className='space-y-4'>
              <BrandRow
                title={t('settings.business.primaryBrand')}
                name={organization?.name ?? '-'}
                logoDataUrl={settings.primaryBrand.logoDataUrl}
                description={settings.primaryBrand.description}
                canManage={canManage}
                onEdit={() =>
                  setEditingBrand({
                    id: settings.businessId ?? '',
                    name: organization?.name ?? '-',
                    supportEmail: settings.primaryBrand.supportEmail,
                    description: settings.primaryBrand.description,
                    logoDataUrl: settings.primaryBrand.logoDataUrl,
                    primary: true
                  })
                }
              />
              {settings.secondaryBrands.length > 0 && (
                <div className='border-t pt-4'>
                  <p className='text-muted-foreground mb-2 text-xs font-medium'>
                    {t('settings.business.secondaryBrands')}
                  </p>
                  <div className='space-y-2'>
                    {settings.secondaryBrands.map((brand) => (
                      <BrandRow
                        key={brand.id}
                        name={brand.name}
                        logoDataUrl={brand.logoDataUrl}
                        description={brand.description}
                        canManage={canManage}
                        onEdit={() => setEditingBrand({ ...brand, primary: false })}
                        onArchive={() => {
                          setArchiveTargetBrandId('');
                          setBrandToArchive(brand);
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <div className={cn('space-y-5', showBusiness && 'xl:col-start-1 xl:row-start-2')}>
          {showPricing && (
            <Card>
              <CardHeader>
                <CardTitle className='text-base'>{t('settings.business.payment')}</CardTitle>
              </CardHeader>
              <CardContent className='divide-y'>
                <SettingRow
                  title={t('settings.business.adaptiveCurrency')}
                  description={t('settings.business.adaptiveCurrencyDescription')}
                  control={
                    <SettingSwitch
                      checked={settings.adaptiveCurrencyEnabled}
                      disabled={!canManage || isPending}
                      onCheckedChange={(checked) =>
                        updateToggle('adaptiveCurrencyEnabled', checked)
                      }
                    />
                  }
                />
                {settings.adaptiveCurrencyEnabled && (
                  <SettingRow
                    title={t('settings.business.adaptiveCurrencyFeesInclusive')}
                    description={t('settings.business.adaptiveCurrencyFeesInclusiveDescription')}
                    control={
                      <SettingSwitch
                        checked={settings.adaptiveCurrencyFeesInclusive}
                        disabled={!canManage || isPending}
                        onCheckedChange={(checked) =>
                          updateToggle('adaptiveCurrencyFeesInclusive', checked)
                        }
                      />
                    }
                  />
                )}
                <SettingRow
                  title={t('settings.business.purchasingPowerParity')}
                  description={t('settings.business.purchasingPowerParityDescription')}
                  control={
                    <Button
                      variant='outline'
                      size='sm'
                      disabled={!canManage || isPending || !settings.adaptiveCurrencyEnabled}
                      onClick={() => setPppOpen(true)}
                    >
                      {t('settings.business.edit')}
                    </Button>
                  }
                  detail={
                    <p className='text-muted-foreground text-xs'>
                      {t('settings.business.ppp.configured', {
                        count: Object.keys(settings.pppPrices).length
                      })}
                    </p>
                  }
                />
                <SettingRow
                  title={t('settings.business.charmPricing')}
                  description={t('settings.business.charmPricingDescription')}
                  control={
                    <SettingSwitch
                      checked={settings.adaptiveCurrencyEnabled && settings.charmPricingEnabled}
                      disabled={!canManage || isPending || !settings.adaptiveCurrencyEnabled}
                      onCheckedChange={(checked) => updateToggle('charmPricingEnabled', checked)}
                    />
                  }
                  detail={
                    settings.adaptiveCurrencyEnabled && settings.charmPricingEnabled ? (
                      <Button
                        variant='outline'
                        size='sm'
                        disabled={!canManage || isPending}
                        onClick={() => setCharmOpen(true)}
                      >
                        {t('settings.business.edit')}
                      </Button>
                    ) : null
                  }
                />
                <SettingRow
                  title={t('settings.business.threeDSecure')}
                  description={t('settings.business.threeDSecureDescription')}
                  control={
                    <SettingSwitch
                      checked={settings.threeDSecureEnabled}
                      disabled={!canManage || isPending}
                      onCheckedChange={(checked) => updateToggle('threeDSecureEnabled', checked)}
                    />
                  }
                />
              </CardContent>
            </Card>
          )}

          {showDisputes && (
            <Card>
              <CardContent className='divide-y p-0'>
                <SettingRow
                  title={t('settings.business.visaRapidDispute')}
                  description={t('settings.business.visaRapidDisputeDescription')}
                  control={
                    <SettingSwitch
                      checked={settings.visaRapidDisputeResolutionEnabled}
                      disabled={!canManage || isPending}
                      onCheckedChange={(checked) =>
                        updateToggle('visaRapidDisputeResolutionEnabled', checked)
                      }
                    />
                  }
                  detail={
                    settings.visaRapidDisputeResolutionEnabled ? (
                      <div className='flex max-w-xs gap-2'>
                        <Input
                          aria-label={t('settings.business.visaThreshold')}
                          value={visaThreshold}
                          inputMode='decimal'
                          onChange={(event) => setVisaThreshold(event.target.value)}
                          disabled={!canManage || isPending}
                        />
                        <Button
                          size='sm'
                          variant='outline'
                          disabled={!canManage || isPending}
                          onClick={saveVisaThreshold}
                        >
                          {t('settings.business.save')}
                        </Button>
                      </div>
                    ) : undefined
                  }
                />
              </CardContent>
            </Card>
          )}

          {(showTracking || showStorefront) && (
            <Card>
              <CardHeader>
                <CardTitle className='text-base'>
                  {showTracking
                    ? t('settings.business.tracking')
                    : t('settings.business.customerPortalReturnUrl')}
                </CardTitle>
              </CardHeader>
              <CardContent className='divide-y'>
                {showTracking && (
                  <>
                    <IntegrationRow
                      title={t('settings.business.googleAnalytics')}
                      description={t('settings.business.googleAnalyticsDescription')}
                      checked={settings.googleAnalyticsEnabled}
                      toggle={() =>
                        updateToggle('googleAnalyticsEnabled', !settings.googleAnalyticsEnabled)
                      }
                      disabled={!canManage || isPending}
                      value={settings.googleAnalyticsMeasurementId ?? ''}
                      placeholder='G-XXXXXXXXXX'
                      save={(value) => saveIntegration('googleAnalyticsMeasurementId', value)}
                    />
                    <IntegrationRow
                      title={t('settings.business.googleTagManager')}
                      description={t('settings.business.googleTagManagerDescription')}
                      checked={settings.googleTagManagerEnabled}
                      toggle={() =>
                        updateToggle('googleTagManagerEnabled', !settings.googleTagManagerEnabled)
                      }
                      disabled={!canManage || isPending}
                      value={settings.googleTagManagerContainerId ?? ''}
                      placeholder='GTM-XXXXXXX'
                      save={(value) => saveIntegration('googleTagManagerContainerId', value)}
                    />
                    <IntegrationRow
                      title={t('settings.business.metaPixel')}
                      description={t('settings.business.metaPixelDescription')}
                      checked={settings.metaPixelEnabled}
                      toggle={() => updateToggle('metaPixelEnabled', !settings.metaPixelEnabled)}
                      disabled={!canManage || isPending}
                      value={settings.metaPixelId ?? ''}
                      placeholder='123456789012345'
                      save={(value) => saveIntegration('metaPixelId', value)}
                    />
                  </>
                )}
                {showStorefront && (
                  <IntegrationRow
                    title={t('settings.business.customerPortalReturnUrl')}
                    description={t('settings.business.customerPortalReturnUrlDescription')}
                    checked={Boolean(settings.customerPortalReturnUrl)}
                    toggle={() => undefined}
                    disabled={!canManage || isPending}
                    value={settings.customerPortalReturnUrl ?? ''}
                    placeholder='https://example.com/account'
                    save={(value) => saveIntegration('customerPortalReturnUrl', value)}
                    showToggle={false}
                  />
                )}
              </CardContent>
            </Card>
          )}

          {showBusiness && (
            <Card>
              <CardHeader>
                <CardTitle className='text-base'>{t('settings.business.localization')}</CardTitle>
                <CardDescription>{t('settings.business.timezoneDescription')}</CardDescription>
              </CardHeader>
              <CardContent>
                <TimezonePicker
                  value={settings.timezone}
                  disabled={!canManage || isPending}
                  onChange={(timezone) => {
                    startTransition(async () => {
                      const result = await updateBusinessTimezone(timezone);
                      if (handleResult(result))
                        setSettings((current) => ({ ...current, timezone }));
                    });
                  }}
                />
              </CardContent>
            </Card>
          )}

          {showBusiness && (
            <Card className='border-destructive/50 bg-destructive/3'>
              <CardHeader className='pb-3'>
                <div className='flex items-start gap-3'>
                  <div className='bg-destructive/10 text-destructive flex size-9 shrink-0 items-center justify-center rounded-lg'>
                    <Icons.warning className='size-4' />
                  </div>
                  <div className='space-y-1'>
                    <CardTitle className='text-destructive text-base'>
                      {t('settings.business.archive.title')}
                    </CardTitle>
                    <CardDescription>{t('settings.business.archive.description')}</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className='space-y-4'>
                <div className='flex flex-col gap-4 sm:flex-row sm:items-center'>
                  <div className='min-w-0 flex-1'>
                    <p className='text-sm font-medium'>
                      {t('settings.business.archive.archiveBusiness')}
                    </p>
                    <p className='text-muted-foreground mt-1 text-sm'>
                      {t('settings.business.archive.archiveDescription')}
                    </p>
                  </div>
                  <Dialog open={archiveDialogOpen} onOpenChange={closeArchiveDialog}>
                    <Button
                      variant='destructive'
                      disabled={!canManage || isPending || hasSecondaryBrands}
                      onClick={() => setArchiveDialogOpen(true)}
                    >
                      {t('settings.business.archive.archiveBusiness')}
                    </Button>
                    <DialogContent
                      showCloseButton={!isPending}
                      className='w-[calc(100%-2rem)] max-w-lg gap-4 p-5 sm:max-w-lg'
                    >
                      {archiveOtpStep === 'confirm' ? (
                        <>
                          <div className='bg-destructive/10 text-destructive flex size-8 items-center justify-center rounded-md'>
                            <Icons.warning className='size-4' />
                          </div>
                          <DialogHeader className='space-y-1.5'>
                            <DialogTitle className='font-semibold'>
                              {t('settings.business.archive.confirmTitle', {
                                name: organization?.name ?? '-'
                              })}
                            </DialogTitle>
                            <DialogDescription className='leading-5'>
                              {t('settings.business.archive.confirmDescription')}
                            </DialogDescription>
                          </DialogHeader>
                          <div className='border-destructive/70 bg-destructive/5 text-destructive flex items-center gap-2 rounded-lg border px-3 py-2.5 text-xs'>
                            <Icons.info className='size-4 shrink-0' />
                            {t('settings.business.archive.irreversible')}
                          </div>
                          <DialogFooter>
                            <Button
                              variant='outline'
                              onClick={() => closeArchiveDialog(false)}
                              disabled={isPending}
                            >
                              {t('common.cancel')}
                            </Button>
                            <Button
                              variant='destructive'
                              disabled={!canManage || hasSecondaryBrands || isPending}
                              onClick={beginArchiveBusinessOtp}
                            >
                              {isPending && <Icons.spinner className='animate-spin' />}
                              {t('settings.business.archive.continue')}
                            </Button>
                          </DialogFooter>
                        </>
                      ) : (
                        <>
                          <div className='bg-destructive/10 text-destructive flex size-8 items-center justify-center rounded-md'>
                            <Icons.warning className='size-4' />
                          </div>
                          <DialogHeader className='space-y-1.5'>
                            <DialogTitle className='font-semibold'>
                              {t('settings.business.archive.otpTitle')}
                            </DialogTitle>
                            <DialogDescription className='leading-5'>
                              {t('settings.business.archive.otpDescription', {
                                email: archiveOtpEmail
                              })}
                            </DialogDescription>
                          </DialogHeader>
                          <InputOTP
                            maxLength={6}
                            value={archiveOtpCode}
                            onChange={setArchiveOtpCode}
                            containerClassName='justify-center'
                            aria-label={t('settings.business.archive.otpInputLabel')}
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
                          <DialogFooter>
                            <Button
                              variant='outline'
                              onClick={() => closeArchiveDialog(false)}
                              disabled={isPending}
                            >
                              {t('common.cancel')}
                            </Button>
                            <Button
                              variant='destructive'
                              disabled={archiveOtpCode.length !== 6 || isPending}
                              onClick={confirmArchiveBusinessOtp}
                            >
                              {isPending && <Icons.spinner className='animate-spin' />}
                              {t('settings.business.archive.confirmArchive')}
                            </Button>
                          </DialogFooter>
                        </>
                      )}
                    </DialogContent>
                  </Dialog>
                </div>
                <div className='rounded-lg border bg-background/70 p-3'>
                  <div className='flex flex-wrap items-center gap-x-2 gap-y-1'>
                    <p className='text-muted-foreground flex items-center gap-2 text-xs'>
                      {hasSecondaryBrands ? (
                        <Icons.warning className='text-destructive size-4 shrink-0' />
                      ) : (
                        <Icons.circleCheck className='text-emerald-600 size-4 shrink-0' />
                      )}
                      {t(
                        hasSecondaryBrands
                          ? 'settings.business.archive.conditionsNotMet'
                          : 'settings.business.archive.conditionsMet'
                      )}
                    </p>
                    <Button
                      variant='link'
                      size='sm'
                      className='h-auto p-0 text-xs'
                      onClick={() => setArchiveConditionsOpen((open) => !open)}
                      aria-expanded={archiveConditionsOpen}
                    >
                      {t(
                        archiveConditionsOpen
                          ? 'settings.business.archive.hideDetails'
                          : 'settings.business.archive.seeDetails'
                      )}
                    </Button>
                  </div>
                  {archiveConditionsOpen && (
                    <>
                      <p className='text-muted-foreground mt-3 flex items-center gap-2 text-xs'>
                        <Icons.info className='size-4 shrink-0' />
                        {t('settings.business.archive.conditionsNote')}
                      </p>
                      <div className='mt-3 grid gap-2 sm:grid-cols-2'>
                        {ARCHIVE_CONDITION_KEYS.map((condition) => (
                          <p key={condition} className='flex items-center gap-2 text-xs'>
                            {condition === 'noSecondaryBrands' && hasSecondaryBrands ? (
                              <Icons.warning className='text-destructive size-4 shrink-0' />
                            ) : (
                              <Icons.circleCheck className='text-emerald-600 size-4 shrink-0' />
                            )}
                            {t(`settings.business.archive.conditions.${condition}`)}
                          </p>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <AlertDialog
        open={brandToArchive !== null}
        onOpenChange={(open) => !open && setBrandToArchive(null)}
      >
        <AlertDialogContent className='gap-4 p-5'>
          <AlertDialogCancel
            variant='ghost'
            size='icon-sm'
            className='absolute top-3 right-3'
            aria-label={t('common.cancel')}
          >
            <Icons.close />
          </AlertDialogCancel>
          <div className='bg-destructive/10 text-destructive flex size-8 items-center justify-center rounded-md'>
            <Icons.warning className='size-4' />
          </div>
          <div className='space-y-1.5'>
            <AlertDialogTitle className='text-base font-semibold'>
              {t('settings.business.archiveBrandTitle', {
                name: brandToArchive?.name ?? '-'
              })}
            </AlertDialogTitle>
            <AlertDialogDescription className='leading-5'>
              {t('settings.business.archiveBrandDescription')}
            </AlertDialogDescription>
          </div>
          <div className='space-y-2'>
            <label className='text-sm font-medium'>{t('settings.business.moveProductsTo')}</label>
            <Select
              value={archiveTargetBrandId}
              onValueChange={(value) => setArchiveTargetBrandId(value ?? '')}
            >
              <SelectTrigger className='w-full'>
                <SelectValue placeholder={t('settings.business.selectBrand')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={settings.businessId ?? ''}>
                  {organization?.name ?? '-'}
                </SelectItem>
                {settings.secondaryBrands
                  .filter((brand) => brand.id !== brandToArchive?.id)
                  .map((brand) => (
                    <SelectItem key={brand.id} value={brand.id}>
                      {brand.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
          <div className='flex justify-end gap-2'>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              variant='destructive'
              disabled={!canManage || isPending || !archiveTargetBrandId}
              onClick={handleArchiveBrand}
            >
              {t('settings.business.moveAndArchive')}
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>

      <BrandEditorSheet
        brand={editingBrand}
        canManage={canManage}
        onOpenChange={(open) => !open && setEditingBrand(null)}
        onSaved={() => {
          void organization?.reload();
          router.refresh();
        }}
      />

      <PppPricingSheet
        open={pppOpen}
        onOpenChange={setPppOpen}
        initialPrices={settings.pppPrices}
        disabled={!canManage}
        onSaved={(prices) => setSettings((current) => ({ ...current, pppPrices: prices }))}
      />
      <CharmPricingSheet
        open={charmOpen}
        onOpenChange={setCharmOpen}
        mode={settings.charmPricingMode}
        steps={settings.charmPricingSteps}
        disabled={!canManage}
        onSaved={(mode, steps) =>
          setSettings((current) => ({
            ...current,
            charmPricingMode: mode,
            charmPricingSteps: steps
          }))
        }
      />
      <AddBusinessOrBrandSheet open={addSheetOpen} onOpenChange={setAddSheetOpen} />
    </div>
  );
}

function CopyableValue({ label, value }: { label: string; value: string }) {
  const { t } = useI18n();
  return (
    <div className='space-y-1.5'>
      <p className='text-muted-foreground text-xs font-medium'>{label}</p>
      <div className='relative'>
        <Input value={value} readOnly className='bg-muted/50 pr-10' />
        <Button
          type='button'
          variant='ghost'
          size='icon-sm'
          className='text-muted-foreground absolute top-1/2 right-1 -translate-y-1/2'
          aria-label={t('settings.copyValue', { label })}
          onClick={() =>
            void navigator.clipboard
              .writeText(value)
              .then(() => toast.success(t('settings.copied')))
              .catch(() => toast.error(t('settings.copyFailed')))
          }
        >
          <Icons.copy />
        </Button>
      </div>
    </div>
  );
}

function BrandRow({
  title,
  name,
  logoDataUrl,
  description,
  canManage,
  onEdit,
  onArchive
}: {
  title?: string;
  name: string;
  logoDataUrl?: string | null;
  description?: string | null;
  canManage?: boolean;
  onEdit?: () => void;
  onArchive?: () => void;
}) {
  const { t } = useI18n();

  return (
    <div className='flex items-center gap-3 rounded-lg px-1 py-3'>
      <div className='bg-muted flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg'>
        {logoDataUrl ? (
          <Image
            src={logoDataUrl}
            alt=''
            width={36}
            height={36}
            loading='lazy'
            unoptimized
            className='size-full object-cover'
          />
        ) : (
          <Icons.product className='size-4 text-muted-foreground' />
        )}
      </div>
      <div className='min-w-0 flex-1'>
        <p className='text-muted-foreground text-xs font-medium'>{title}</p>
        <p className='truncate text-sm font-medium'>{name}</p>
        {description && (
          <p className='text-muted-foreground mt-0.5 line-clamp-1 text-xs'>{description}</p>
        )}
      </div>
      {onEdit && (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant='ghost'
                size='icon-sm'
                disabled={!canManage}
                aria-label={t('settings.business.edit')}
              />
            }
          >
            <Icons.ellipsis />
          </DropdownMenuTrigger>
          <DropdownMenuContent align='end' className='min-w-36'>
            <DropdownMenuItem onClick={onEdit}>
              <Icons.edit />
              {t('settings.business.edit')}
            </DropdownMenuItem>
            {onArchive && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant='destructive' onClick={onArchive}>
                  <Icons.trash />
                  {t('settings.business.archiveBrand')}
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}

function SettingSwitch(props: React.ComponentProps<typeof Switch>) {
  return <Switch {...props} size='default' />;
}

function SettingRow({
  title,
  description,
  control,
  detail
}: {
  title: string;
  description: string;
  control: React.ReactNode;
  detail?: React.ReactNode;
}) {
  return (
    <div className='space-y-3 py-4 first:pt-0 last:pb-0'>
      <div className='flex items-start gap-4'>
        <div className='min-w-0 flex-1'>
          <p className='text-sm font-medium'>{title}</p>
          <p className='text-muted-foreground mt-1 text-sm leading-5'>{description}</p>
        </div>
        <div className='shrink-0'>{control}</div>
      </div>
      {detail}
    </div>
  );
}

function IntegrationRow({
  title,
  description,
  checked,
  toggle,
  disabled,
  value,
  placeholder,
  save,
  showToggle = true
}: {
  title: string;
  description: string;
  checked: boolean;
  toggle: () => void;
  disabled: boolean;
  value: string;
  placeholder: string;
  save: (value: string) => void;
  showToggle?: boolean;
}) {
  const { t } = useI18n();
  const [input, setInput] = useState(value);
  useEffect(() => setInput(value), [value]);
  return (
    <div className='space-y-3 py-4 first:pt-0 last:pb-0'>
      <div className='flex items-start gap-4'>
        <div className='min-w-0 flex-1'>
          <p className='text-sm font-medium'>{title}</p>
          <p className='text-muted-foreground mt-1 text-sm leading-5'>{description}</p>
        </div>
        {showToggle && (
          <SettingSwitch checked={checked} disabled={disabled} onCheckedChange={toggle} />
        )}
      </div>
      {(checked || !showToggle) && (
        <div className='flex gap-2'>
          <Input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={placeholder}
            disabled={disabled}
          />
          <Button variant='outline' size='sm' disabled={disabled} onClick={() => save(input)}>
            {t('common.save')}
          </Button>
        </div>
      )}
    </div>
  );
}

function TimezonePicker({
  value,
  onChange,
  disabled
}: {
  value: string;
  onChange: (timezone: string) => void;
  disabled: boolean;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const zones = Intl.supportedValuesOf('timeZone');
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant='outline'
            className='w-full justify-between font-normal'
            disabled={disabled}
          />
        }
      >
        {value}
        <Icons.chevronsUpDown className='text-muted-foreground size-4' />
      </PopoverTrigger>
      <PopoverContent align='start' className='w-[var(--anchor-width)] p-0'>
        <Command>
          <CommandInput placeholder={t('localizedMisc.timezoneSearch')} />
          <CommandList>
            <CommandEmpty>{t('localizedMisc.timezoneEmpty')}</CommandEmpty>
            <CommandGroup>
              {zones.map((zone) => (
                <CommandItem
                  key={zone}
                  value={zone}
                  onSelect={() => {
                    onChange(zone);
                    setOpen(false);
                  }}
                >
                  <Icons.check
                    className={cn('size-4', value === zone ? 'opacity-100' : 'opacity-0')}
                  />
                  {zone}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function PppPricingSheet({
  open,
  onOpenChange,
  initialPrices,
  disabled,
  onSaved
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialPrices: Record<string, number>;
  disabled: boolean;
  onSaved: (prices: Record<string, number>) => void;
}) {
  const { locale, t } = useI18n();
  const [prices, setPrices] = useState(initialPrices);
  const [examplePrice, setExamplePrice] = useState('100');
  const [search, setSearch] = useState('');
  const [isPending, startTransition] = useTransition();
  const countryNames = new Intl.DisplayNames([locale], { type: 'region' });
  useEffect(() => {
    if (open) setPrices(initialPrices);
  }, [initialPrices, open]);
  function save() {
    const entries = countryCodes
      .filter((countryCode) => prices[countryCode] !== DEFAULT_PPP_PRICES[countryCode])
      .map((countryCode) => ({ countryCode, percentage: prices[countryCode] }));
    startTransition(async () => {
      const result = await saveBusinessPppPrices(entries);
      if (!result.ok) {
        toast.error(t('settings.business.saveFailed'));
        return;
      }
      onSaved(prices);
      toast.success(t('settings.business.saved'));
      onOpenChange(false);
    });
  }
  const amount = Number(examplePrice) || 0;
  const normalizedSearch = search.trim().toLocaleLowerCase(locale);
  const filteredCountryCodes = countryCodes.filter((code) => {
    const name = countryNames.of(code) ?? code;
    return (
      !normalizedSearch ||
      code.toLocaleLowerCase(locale).includes(normalizedSearch) ||
      name.toLocaleLowerCase(locale).includes(normalizedSearch)
    );
  });
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className='w-full gap-0 p-0 sm:!w-[min(100vw,52rem)] sm:!max-w-[52rem]'>
        <SheetHeader className='border-b px-6 py-5'>
          <SheetTitle>{t('settings.business.ppp.title')}</SheetTitle>
          <SheetDescription>{t('settings.business.ppp.description')}</SheetDescription>
        </SheetHeader>
        <div className='flex-1 overflow-y-auto px-6 py-5'>
          <div className='relative mb-4'>
            <Icons.search className='text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2' />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('settings.business.ppp.search')}
              className='pl-9'
            />
          </div>
          <div className='mb-4 flex max-w-xs items-center gap-2'>
            <span className='text-muted-foreground text-sm'>
              {t('settings.business.ppp.examplePrice')}
            </span>
            <Input
              value={examplePrice}
              inputMode='decimal'
              onChange={(event) => setExamplePrice(event.target.value)}
            />
          </div>
          <div className='overflow-hidden rounded-xl border'>
            <div className='grid grid-cols-[minmax(0,1fr)_100px_100px] gap-3 bg-muted/50 px-4 py-3 text-xs font-medium text-muted-foreground [&>span:not(:last-child)]:border-r [&>span:not(:last-child)]:border-border [&>span:not(:last-child)]:pr-3'>
              <span>{t('settings.business.ppp.country')}</span>
              <span>{t('settings.business.ppp.percentage')}</span>
              <span>{t('settings.business.ppp.price')}</span>
            </div>
            <div className='max-h-[calc(100vh-24rem)] overflow-y-auto'>
              {filteredCountryCodes.map((code) => {
                const percentage = prices[code] ?? 100;
                return (
                  <div
                    key={code}
                    className='grid grid-cols-[minmax(0,1fr)_100px_100px] items-center gap-3 border-t px-4 py-2.5'
                  >
                    <span className='flex min-w-0 items-center gap-2 text-sm'>
                      <CountryFlag code={code} />
                      <span className='truncate'>
                        {countryNames.of(code) ?? code} ({code})
                      </span>
                    </span>
                    <div className='relative'>
                      <Input
                        value={String(percentage)}
                        inputMode='numeric'
                        className='pr-7'
                        disabled={disabled || isPending}
                        onChange={(event) => {
                          const next = Math.min(
                            200,
                            Math.max(1, Number.parseInt(event.target.value, 10) || 1)
                          );
                          setPrices((current) => ({
                            ...current,
                            [code]: next
                          }));
                        }}
                      />
                      <span className='text-muted-foreground absolute top-1/2 right-2 -translate-y-1/2 text-xs'>
                        %
                      </span>
                    </div>
                    <span className='text-sm tabular-nums'>
                      ${((amount * percentage) / 100).toFixed(2)}
                    </span>
                  </div>
                );
              })}
              {filteredCountryCodes.length === 0 && (
                <p className='text-muted-foreground px-4 py-8 text-center text-sm'>
                  {t('settings.business.ppp.empty')}
                </p>
              )}
            </div>
          </div>
        </div>
        <SheetFooter className='border-t px-6 py-4 sm:flex-row sm:justify-between'>
          <Button
            variant='ghost'
            disabled={disabled || isPending}
            onClick={() => setPrices({ ...DEFAULT_PPP_PRICES })}
          >
            {t('settings.business.ppp.reset')}
          </Button>
          <div className='flex gap-2'>
            <Button variant='outline' onClick={() => onOpenChange(false)}>
              {t('common.cancel')}
            </Button>
            <Button disabled={disabled || isPending} onClick={save}>
              {t('settings.business.ppp.save')}
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

function CharmPricingSheet({
  open,
  onOpenChange,
  mode: initialMode,
  steps: initialSteps,
  disabled,
  onSaved
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: BusinessSettingsState['charmPricingMode'];
  steps: Record<string, number>;
  disabled: boolean;
  onSaved: (mode: BusinessSettingsState['charmPricingMode'], steps: Record<string, number>) => void;
}) {
  const { t } = useI18n();
  const [mode, setMode] = useState(initialMode);
  const [steps, setSteps] = useState(initialSteps);
  const [stepInputs, setStepInputs] = useState(() => getCharmStepInputs(initialSteps));
  const [previewAmount, setPreviewAmount] = useState('17');
  const [previewCurrency, setPreviewCurrency] =
    useState<(typeof CHARM_CURRENCIES)[number]['code']>('USD');
  const [isPending, startTransition] = useTransition();
  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setSteps(initialSteps);
      setStepInputs(getCharmStepInputs(initialSteps));
    }
  }, [initialMode, initialSteps, open]);
  const parsedPreviewAmount = Math.max(0, Number(previewAmount) || 0);
  const previewStep = getCharmRoundingStep(parsedPreviewAmount, steps);
  const previewPrice = getCharmPrice(parsedPreviewAmount, previewStep, mode);
  const invalidRanges = CHARM_RANGES.filter((range) => {
    const step = steps[range];
    const limit = CHARM_STEP_LIMITS[range];
    return !Number.isInteger(step) || step < 1 || (limit !== null && step > limit);
  });
  const hasInvalidSteps = invalidRanges.length > 0;
  const formattedPreviewPrice = new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: previewCurrency
  }).format(previewPrice);
  function save() {
    startTransition(async () => {
      const result = await saveBusinessCharmPricing({ mode, steps });
      if (!result.ok) {
        toast.error(t('settings.business.saveFailed'));
        return;
      }
      onSaved(mode, steps);
      toast.success(t('settings.business.saved'));
      onOpenChange(false);
    });
  }
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className='w-full gap-0 p-0 sm:!w-[min(100vw,40rem)] sm:!max-w-[40rem]'>
        <SheetHeader className='border-b px-6 py-5'>
          <SheetTitle>{t('settings.business.charm.title')}</SheetTitle>
          <SheetDescription>{t('settings.business.charm.description')}</SheetDescription>
        </SheetHeader>
        <div className='flex-1 space-y-6 overflow-y-auto px-6 py-5'>
          <label className='grid gap-2 text-sm font-medium'>
            {t('settings.business.charm.roundingType')}
            <Select
              value={mode}
              onValueChange={(value) => setMode(value as typeof mode)}
              disabled={disabled || isPending}
            >
              <SelectTrigger className='w-full'>
                <SelectValue>{t(`settings.business.charm.${mode}`)}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {(['nearest', 'floor', 'ceiling', 'whole'] as const).map((value) => (
                  <SelectItem key={value} value={value}>
                    {t(`settings.business.charm.${value}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
          <div className='space-y-2'>
            <p className='text-sm font-medium'>{t('settings.business.charm.preview')}</p>
            <div className='bg-muted/50 flex flex-wrap items-center gap-2 rounded-lg border p-2'>
              <Input
                aria-label={t('settings.business.charm.previewAmount')}
                value={previewAmount}
                inputMode='decimal'
                className='w-24 bg-background'
                onChange={(event) => setPreviewAmount(event.target.value)}
              />
              <Select
                value={previewCurrency}
                onValueChange={(value) =>
                  setPreviewCurrency(value as (typeof CHARM_CURRENCIES)[number]['code'])
                }
              >
                <SelectTrigger className='w-28 bg-background'>
                  <SelectValue>{previewCurrency}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {CHARM_CURRENCIES.map((currency) => (
                    <SelectItem key={currency.code} value={currency.code}>
                      <CountryFlag code={currency.countryCode} />
                      {currency.code}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Icons.arrowRight className='text-muted-foreground size-4' />
              <span className='text-sm font-medium tabular-nums'>{formattedPreviewPrice}</span>
              <span className='text-muted-foreground ml-auto text-xs'>
                {t(`settings.business.charm.${mode}`)} {previewStep}
              </span>
            </div>
          </div>
          <div className='rounded-xl border'>
            <div className='grid grid-cols-[minmax(0,1fr)_160px] gap-3 bg-muted/50 px-4 py-3 text-xs font-medium text-muted-foreground [&>span:not(:last-child)]:border-r [&>span:not(:last-child)]:border-border [&>span:not(:last-child)]:pr-3'>
              <span>{t('settings.business.charm.range')}</span>
              <span>{t('settings.business.charm.roundingStep')}</span>
            </div>
            {CHARM_RANGES.map((range) => (
              <div
                key={range}
                className='grid grid-cols-[minmax(0,1fr)_160px] items-start gap-3 border-t px-4 py-3'
              >
                <span className='text-sm font-medium'>{range}</span>
                <div className='space-y-1'>
                  <Input
                    value={stepInputs[range] ?? ''}
                    type='number'
                    min={0}
                    max={CHARM_STEP_LIMITS[range] ?? undefined}
                    step='any'
                    aria-label={range}
                    aria-invalid={invalidRanges.includes(range)}
                    disabled={disabled || isPending}
                    onChange={(event) => {
                      const value = event.target.value;
                      const parsedValue = Number(value);
                      setStepInputs((current) => ({
                        ...current,
                        [range]: value
                      }));
                      setSteps((current) => ({
                        ...current,
                        [range]: Number.isInteger(parsedValue) ? parsedValue : 0
                      }));
                    }}
                  />
                  {invalidRanges.includes(range) && (
                    <p className='text-destructive text-xs'>
                      {steps[range] < 1
                        ? t('settings.business.charm.roundingStepMinimum')
                        : CHARM_STEP_LIMITS[range] !== null
                          ? t('settings.business.charm.roundingStepLimit', {
                              max: CHARM_STEP_LIMITS[range]
                            })
                          : null}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
        <SheetFooter className='border-t px-6 py-4 sm:flex-row'>
          <Button variant='outline' className='flex-1' onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button
            className='flex-1'
            disabled={disabled || isPending || hasInvalidSteps}
            onClick={save}
          >
            {t('settings.business.charm.save')}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
