'use client';

import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Switch } from '@/components/ui/switch';
import { Icons } from '@/components/icons';
import { useI18n } from '@/i18n/provider';
import CreditForm from '@/features/credits/components/credit-form';
import type { CreditRecord } from '@/features/credits/credit-types';
import { creditCurrencyOptions } from '@/features/credits/currency-options';
import type { ProductCreditEntitlement } from '../api/types';

export type ProductCreditDraft = ProductCreditEntitlement;

type ProductCreditsSectionProps = {
  initialCredits?: ProductCreditDraft[];
  onChange: (credits: ProductCreditDraft[]) => void;
};

export default function ProductCreditsSection({
  initialCredits = [],
  onChange
}: ProductCreditsSectionProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [screen, setScreen] = useState<'select' | 'create' | 'update'>('select');
  const [credits, setCredits] = useState<CreditRecord[]>([]);
  const [committedCredits, setCommittedCredits] = useState<ProductCreditDraft[]>(initialCredits);
  const [draftCredits, setDraftCredits] = useState<ProductCreditDraft[]>(initialCredits);
  const [selectedCredit, setSelectedCredit] = useState<CreditRecord | null>(null);
  const [editingCredit, setEditingCredit] = useState<ProductCreditDraft | null>(null);
  const [amount, setAmount] = useState('');
  const [importDefaults, setImportDefaults] = useState(true);
  const [generalSettingsOpen, setGeneralSettingsOpen] = useState(false);
  const [subscriptionSettingsOpen, setSubscriptionSettingsOpen] = useState(false);
  const [expiry, setExpiry] = useState('30');
  const [customExpiry, setCustomExpiry] = useState('');
  const [rollover, setRollover] = useState(false);
  const [rolloverPercentage, setRolloverPercentage] = useState('100');
  const [rolloverTimeframeCount, setRolloverTimeframeCount] = useState('');
  const [rolloverTimeframe, setRolloverTimeframe] = useState('Month');
  const [rolloverCount, setRolloverCount] = useState('');
  const [overage, setOverage] = useState(false);
  const [overageLimit, setOverageLimit] = useState('');
  const [pricePerUnit, setPricePerUnit] = useState('');
  const [priceCurrency, setPriceCurrency] = useState('USD');
  const [overageBehavior, setOverageBehavior] = useState('forgive');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    void fetch('/api/credits', { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { items?: CreditRecord[] } | null) => {
        if (!cancelled) {
          setCredits(
            (data?.items ?? []).map((credit) => ({
              ...credit,
              type:
                credit.type === 'custom' ||
                (credit.type !== 'fiat' && credit.unitName !== credit.currency)
                  ? 'custom'
                  : 'fiat'
            }))
          );
        }
      })
      .catch(() => {
        if (!cancelled) toast.error(t('pages.products.creditLoadFailed'));
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [t]);

  const availableCredits = useMemo(
    () =>
      credits.filter(
        (credit) =>
          !credit.archived && !draftCredits.some((item) => item.credit_entitlement_id === credit.id)
      ),
    [credits, draftCredits]
  );

  function unitLabel(item: ProductCreditDraft): string {
    const linkedCredit = credits.find((credit) => credit.id === item.credit_entitlement_id);
    const isCustom = item.type === 'custom' || (!item.type && linkedCredit?.type === 'custom');

    return isCustom
      ? item.unit_name || linkedCredit?.unitName || ''
      : item.currency || linkedCredit?.currency || '';
  }

  function openSheet() {
    setDraftCredits(committedCredits);
    setScreen('select');
    setEditingCredit(null);
    setSelectedCredit(null);
    setOpen(true);
  }

  function startUpdate(credit: CreditRecord, existing?: ProductCreditDraft) {
    setSelectedCredit(credit);
    setEditingCredit(existing ?? null);
    setAmount(existing ? String(existing.credits_amount) : '');
    setImportDefaults(
      existing ? existing.type === credit.type && existing.unit_name === credit.unitName : true
    );
    setGeneralSettingsOpen(false);
    setSubscriptionSettingsOpen(false);
    const initialExpiry =
      existing?.expires_after_days == null
        ? credit.expiry === 'never'
          ? null
          : Number(credit.expiry)
        : existing.expires_after_days;
    const initialExpiryValue = initialExpiry == null ? 'never' : String(initialExpiry);
    setExpiry(
      ['never', '7', '30', '60', '90'].includes(initialExpiryValue) ? initialExpiryValue : 'custom'
    );
    setCustomExpiry(
      ['7', '30', '60', '90'].includes(initialExpiryValue) || initialExpiryValue === 'never'
        ? ''
        : initialExpiryValue
    );
    setRollover(existing?.rollover_enabled ?? Boolean(credit.rollover));
    setRolloverPercentage(
      String(existing?.rollover_percentage ?? credit.rolloverPercentage ?? 100)
    );
    setRolloverTimeframeCount(
      String(existing?.rollover_timeframe_count ?? credit.rolloverTimeframeCount ?? '')
    );
    setRolloverTimeframe(
      existing?.rollover_timeframe_interval ?? credit.rolloverTimeframe ?? 'Month'
    );
    setRolloverCount(String(existing?.max_rollover_count ?? credit.rolloverCount ?? ''));
    setOverage(existing?.overage_enabled ?? Boolean(credit.overage));
    setOverageLimit(String(existing?.overage_limit ?? credit.overageLimit ?? ''));
    setPricePerUnit(String(existing?.price_per_unit ?? credit.pricePerUnit ?? ''));
    setPriceCurrency(existing?.currency || credit.currency || 'USD');
    setOverageBehavior(existing?.overage_behavior ?? credit.overageBehavior ?? 'forgive');
    setScreen('update');
  }

  function saveCredit() {
    if (!selectedCredit) return;
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0 || numericAmount > 1_000_000_000) {
      toast.error(t('pages.products.productCreditAmountValidation'));
      return;
    }
    const customExpiryDays = Number(customExpiry);
    if (
      !importDefaults &&
      expiry === 'custom' &&
      (!Number.isInteger(customExpiryDays) || customExpiryDays < 1 || customExpiryDays > 36500)
    ) {
      toast.error(t('pages.products.creditValidationExpiry'));
      return;
    }

    if (!importDefaults && rollover) {
      const timeframeCount = Number(rolloverTimeframeCount);
      if (!Number.isInteger(timeframeCount) || timeframeCount < 1) {
        toast.error(t('pages.products.creditValidationRollover'));
        return;
      }
    }
    if (!importDefaults && overage) {
      const unitPrice = Number(pricePerUnit);
      if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
        toast.error(t('pages.products.creditValidationPrice'));
        return;
      }
    }

    const existing: Partial<ProductCreditDraft> = editingCredit ?? {};
    const nextCredit: ProductCreditDraft = {
      ...existing,
      credit_entitlement_id: selectedCredit.id,
      credit_name: selectedCredit.name,
      unit_name: selectedCredit.unitName,
      type: selectedCredit.type,
      credits_amount: numericAmount,
      currency: importDefaults ? selectedCredit.currency || priceCurrency || 'USD' : priceCurrency,
      expires_after_days: importDefaults
        ? selectedCredit.expiry === 'never'
          ? null
          : Number(selectedCredit.expiry)
        : expiry === 'never'
          ? null
          : expiry === 'custom'
            ? customExpiryDays
            : Number(expiry),
      rollover_enabled: importDefaults ? Boolean(selectedCredit.rollover) : rollover,
      max_rollover_count: importDefaults
        ? selectedCredit.rolloverCount || null
        : Number(rolloverCount) || null,
      overage_enabled: importDefaults ? Boolean(selectedCredit.overage) : overage,
      overage_behavior: importDefaults ? selectedCredit.overageBehavior || null : overageBehavior,
      overage_limit: importDefaults
        ? selectedCredit.overageLimit || null
        : Number(overageLimit) || null,
      price_per_unit:
        importDefaults && selectedCredit.pricePerUnit
          ? Number(selectedCredit.pricePerUnit)
          : Number(pricePerUnit) || null,
      rollover_percentage: importDefaults
        ? selectedCredit.rolloverPercentage || null
        : Number(rolloverPercentage),
      rollover_timeframe_count: importDefaults
        ? selectedCredit.rolloverTimeframeCount || null
        : Number(rolloverTimeframeCount) || null,
      rollover_timeframe_interval: importDefaults
        ? selectedCredit.rolloverTimeframe || null
        : rolloverTimeframe,
      trial_credits_expire_after_trial: existing.trial_credits_expire_after_trial ?? false,
      trial_credits: existing.trial_credits ?? null,
      proration_behavior: existing.proration_behavior ?? null,
      low_balance_threshold_percent: existing.low_balance_threshold_percent ?? null
    };

    setDraftCredits((current) => [
      ...current.filter((item) => item.credit_entitlement_id !== nextCredit.credit_entitlement_id),
      nextCredit
    ]);
    setScreen('select');
    setSelectedCredit(null);
    setEditingCredit(null);
  }

  function finish() {
    setCommittedCredits(draftCredits);
    onChange(draftCredits);
    setOpen(false);
  }

  return (
    <Card className='gap-3'>
      <CardHeader className='gap-1 px-5'>
        <CardTitle className='flex items-center gap-1.5 text-sm font-semibold'>
          {t('pages.products.productCreditsTitle')}
          <Icons.help className='text-muted-foreground size-3.5' />
        </CardTitle>
        <CardDescription className='text-sm'>
          {t('pages.products.productCreditsDescription')}
        </CardDescription>
      </CardHeader>
      <CardContent className='px-5 pb-1'>
        {draftCredits.length > 0 && (
          <div className='mb-3 space-y-2'>
            {draftCredits.map((item) => (
              <div
                key={item.credit_entitlement_id}
                className='flex items-center justify-between rounded-lg border px-3 py-3'
              >
                <div className='min-w-0'>
                  <p className='truncate text-sm font-medium'>
                    {item.credit_name ?? item.credit_entitlement_id}
                  </p>
                  <p className='text-muted-foreground mt-1 text-xs'>
                    {item.credits_amount} {unitLabel(item)}
                    {' · '}
                    {item.expires_after_days == null
                      ? t('pages.products.creditExpiryNever')
                      : `${item.expires_after_days} ${t('pages.products.creditExpiryDaysSuffix')}`}
                  </p>
                </div>
                <Button
                  type='button'
                  variant='ghost'
                  size='icon'
                  onClick={() =>
                    setDraftCredits((current) =>
                      current.filter(
                        (credit) => credit.credit_entitlement_id !== item.credit_entitlement_id
                      )
                    )
                  }
                >
                  <Icons.trash className='size-4' />
                </Button>
              </div>
            ))}
          </div>
        )}
        <Button
          type='button'
          variant='outline'
          className='h-16 w-full justify-between rounded-xl px-3 hover:bg-muted/30'
          onClick={openSheet}
        >
          <span className='flex items-center gap-2'>
            <span className='bg-primary/10 text-primary ring-primary/20 flex size-10 items-center justify-center rounded-lg ring-1'>
              <Icons.creditCard className='size-4.5' />
            </span>
            {t('pages.products.addCredits')}
          </span>
          <span className='bg-muted text-muted-foreground flex size-8 items-center justify-center rounded-lg'>
            <Icons.add className='size-4' />
          </span>
        </Button>
      </CardContent>

      <Sheet open={open} onOpenChange={(nextOpen) => !nextOpen && setOpen(false)}>
        <SheetContent
          className={`flex w-full max-w-none flex-col gap-0 p-0 transition-[max-width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${screen === 'select' ? 'sm:!max-w-sm' : 'sm:!max-w-2xl'}`}
        >
          <AnimatePresence mode='wait' initial={false}>
            <motion.div
              key={screen}
              className='flex min-h-0 flex-1 flex-col'
              initial={{ opacity: 0, x: 18, scale: 0.985 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: -18, scale: 0.985 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              {screen === 'select' && (
                <>
                  <SheetHeader className='flex h-12 flex-row items-center border-b px-4 py-2'>
                    <SheetTitle className='flex items-center gap-2 text-sm'>
                      <Button
                        type='button'
                        variant='secondary'
                        size='icon-sm'
                        className='size-9 rounded-xl'
                        onClick={() => setOpen(false)}
                      >
                        <Icons.chevronLeft />
                      </Button>
                      {t('pages.products.addCredits')}
                    </SheetTitle>
                  </SheetHeader>
                  <div className='flex-1 space-y-8 overflow-y-auto px-4 py-4'>
                    <Button
                      type='button'
                      variant='secondary'
                      className='h-9 w-full'
                      onClick={() => setScreen('create')}
                    >
                      {t('pages.products.createNewCredit')}
                    </Button>
                    <Select
                      disabled={isLoading || availableCredits.length === 0}
                      onValueChange={(value) => {
                        const credit = credits.find((item) => item.id === value);
                        if (credit) startUpdate(credit);
                      }}
                    >
                      <SelectTrigger className='h-10 w-full'>
                        <SelectValue
                          placeholder={
                            isLoading ? t('common.loading') : t('pages.products.selectCredit')
                          }
                        />
                      </SelectTrigger>
                      <SelectContent className='p-1'>
                        {availableCredits.map((credit) => (
                          <SelectItem key={credit.id} value={credit.id} className='px-3 py-2'>
                            {credit.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <div className='space-y-2'>
                      {draftCredits.map((item) => {
                        const credit = credits.find(
                          (candidate) => candidate.id === item.credit_entitlement_id
                        );
                        if (!credit) return null;
                        return (
                          <div
                            key={item.credit_entitlement_id}
                            className='flex items-center justify-between rounded-lg border px-3 py-3'
                          >
                            <div>
                              <p className='text-sm font-medium'>
                                {item.credit_name ?? credit.name}
                              </p>
                              <p className='text-muted-foreground mt-1 text-xs'>
                                {item.credits_amount}{' '}
                                {unitLabel(item) ||
                                  (item.type === 'custom' ? credit.unitName : credit.currency)}
                              </p>
                            </div>
                            <Button
                              type='button'
                              variant='ghost'
                              size='icon'
                              onClick={() => startUpdate(credit, item)}
                            >
                              <Icons.edit className='size-4' />
                            </Button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <SheetFooter className='border-t px-6 py-4'>
                    <Button type='button' className='w-full' onClick={finish}>
                      {t('common.done')}
                    </Button>
                  </SheetFooter>
                </>
              )}

              {screen === 'create' && (
                <>
                  <SheetHeader className='border-b px-6 py-5'>
                    <SheetTitle>{t('pages.products.creditNewTitle')}</SheetTitle>
                  </SheetHeader>
                  <CreditForm
                    onCancel={() => setScreen('select')}
                    onCreated={(credit) => {
                      setCredits((current) => [...current, credit]);
                      startUpdate(credit);
                    }}
                  />
                </>
              )}

              {screen === 'update' && selectedCredit && (
                <>
                  <SheetHeader className='border-b px-6 py-5'>
                    <SheetTitle className='flex items-center gap-2'>
                      <Button
                        type='button'
                        variant='ghost'
                        size='icon-sm'
                        onClick={() => setScreen('select')}
                      >
                        <Icons.chevronLeft />
                      </Button>
                      {selectedCredit.name}
                    </SheetTitle>
                  </SheetHeader>
                  <div className='flex-1 space-y-4 overflow-y-auto px-6 py-5'>
                    <div className='space-y-2'>
                      <label className='text-sm font-medium' htmlFor='product-credit-amount'>
                        {t('pages.products.creditsIssued')}{' '}
                        <span className='text-destructive'>*</span>
                      </label>
                      <Input
                        id='product-credit-amount'
                        type='number'
                        min='0.000001'
                        step='any'
                        value={amount}
                        onChange={(event) => setAmount(event.target.value)}
                        placeholder='Eg. 50'
                      />
                    </div>
                    <div className='flex items-center justify-between rounded-lg border p-4'>
                      <div>
                        <p className='text-sm font-medium'>
                          {t('pages.products.importDefaultCreditSettings')}
                        </p>
                        <p className='text-muted-foreground mt-1 text-xs'>
                          {t('pages.products.importDefaultCreditSettingsHint')}
                        </p>
                      </div>
                      <Switch checked={importDefaults} onCheckedChange={setImportDefaults} />
                    </div>

                    {!importDefaults && (
                      <div className='space-y-3'>
                        <section className='overflow-hidden rounded-lg border'>
                          <AccordionHeader
                            title={t('pages.products.creditGeneralSettings')}
                            open={generalSettingsOpen}
                            onClick={() => setGeneralSettingsOpen((current) => !current)}
                          />
                          {generalSettingsOpen && (
                            <div className='space-y-3 border-t p-4'>
                              <label className='text-sm font-medium'>
                                {t('pages.products.creditExpiry')}
                              </label>
                              <Select
                                value={expiry}
                                onValueChange={(value) =>
                                  typeof value === 'string' && setExpiry(value)
                                }
                              >
                                <SelectTrigger className='h-10 w-full'>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value='never'>
                                    {t('pages.products.creditExpiryNever')}
                                  </SelectItem>
                                  <SelectItem value='7'>
                                    {t('pages.products.creditExpiry7Days')}
                                  </SelectItem>
                                  <SelectItem value='30'>
                                    {t('pages.products.creditExpiry30Days')}
                                  </SelectItem>
                                  <SelectItem value='60'>
                                    {t('pages.products.creditExpiry60Days')}
                                  </SelectItem>
                                  <SelectItem value='90'>
                                    {t('pages.products.creditExpiry90Days')}
                                  </SelectItem>
                                  <SelectItem value='custom'>
                                    {t('pages.products.creditExpiryCustom')}
                                  </SelectItem>
                                </SelectContent>
                              </Select>
                              <p className='text-muted-foreground text-xs'>
                                {t('pages.products.creditExpiryHint')}
                              </p>
                              {expiry === 'custom' && (
                                <Input
                                  type='number'
                                  min='1'
                                  max='36500'
                                  value={customExpiry}
                                  onChange={(event) => setCustomExpiry(event.target.value)}
                                  placeholder={t('pages.products.creditExpiryCustomPlaceholder')}
                                />
                              )}
                            </div>
                          )}
                        </section>

                        <section className='overflow-hidden rounded-lg border'>
                          <AccordionHeader
                            title={t('pages.products.productCreditSubscriptionSettings')}
                            optional
                            open={subscriptionSettingsOpen}
                            onClick={() => setSubscriptionSettingsOpen((current) => !current)}
                          />
                          {subscriptionSettingsOpen && (
                            <div className='space-y-5 border-t p-4'>
                              <SettingRow
                                label={t('pages.products.creditRollover')}
                                hint={t('pages.products.creditRolloverHint')}
                                checked={rollover}
                                onCheckedChange={setRollover}
                              />
                              {rollover && (
                                <div className='space-y-5'>
                                  <div className='space-y-2'>
                                    <label className='text-sm font-medium'>
                                      {t('pages.products.creditRolloverPercentage')}
                                    </label>
                                    <input
                                      className='accent-primary w-full'
                                      type='range'
                                      aria-label={t('pages.products.creditRolloverPercentage')}
                                      min='0'
                                      max='100'
                                      value={rolloverPercentage}
                                      onChange={(event) =>
                                        setRolloverPercentage(event.target.value)
                                      }
                                    />
                                    <div className='text-muted-foreground flex justify-between text-xs'>
                                      <span>0%</span>
                                      <span>{rolloverPercentage}%</span>
                                      <span>100%</span>
                                    </div>
                                    <p className='text-muted-foreground text-xs'>
                                      {t('pages.products.creditRolloverPercentageHint')}
                                    </p>
                                  </div>
                                  <div className='grid gap-4 sm:grid-cols-2'>
                                    <div className='space-y-2'>
                                      <label className='text-sm font-medium'>
                                        {t('pages.products.creditRolloverTimeframe')}{' '}
                                        <span className='text-destructive'>*</span>
                                      </label>
                                      <div className='flex'>
                                        <Input
                                          className='rounded-r-none'
                                          value={rolloverTimeframeCount}
                                          onChange={(event) =>
                                            setRolloverTimeframeCount(event.target.value)
                                          }
                                          placeholder={t('pages.products.creditEnterCount')}
                                        />
                                        <select
                                          className='border-input bg-background h-10 w-24 rounded-r-md border border-l-0 px-2 text-sm'
                                          value={rolloverTimeframe}
                                          onChange={(event) =>
                                            setRolloverTimeframe(event.target.value)
                                          }
                                        >
                                          <option value='Day'>
                                            {t('pages.products.creditDay')}
                                          </option>
                                          <option value='Week'>
                                            {t('pages.products.creditWeek')}
                                          </option>
                                          <option value='Month'>
                                            {t('pages.products.creditMonth')}
                                          </option>
                                          <option value='Year'>
                                            {t('pages.products.creditYear')}
                                          </option>
                                        </select>
                                      </div>
                                      <p className='text-muted-foreground text-xs'>
                                        {t('pages.products.creditRolloverTimeframeHint')}
                                      </p>
                                    </div>
                                    <div className='space-y-2'>
                                      <label className='text-sm font-medium'>
                                        {t('pages.products.creditRolloverCount')}
                                      </label>
                                      <Input
                                        value={rolloverCount}
                                        onChange={(event) => setRolloverCount(event.target.value)}
                                        placeholder={t('pages.products.creditNoLimit')}
                                      />
                                      <p className='text-muted-foreground text-xs'>
                                        {t('pages.products.creditRolloverCountHint')}
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              )}

                              <div className='space-y-4 border-t pt-5'>
                                <p className='text-sm font-medium'>
                                  {t('pages.products.productCreditWhenOut')}
                                </p>
                                <SettingRow
                                  label={t('pages.products.creditAllowOverage')}
                                  hint={t('pages.products.creditAllowOverageHint')}
                                  checked={overage}
                                  onCheckedChange={setOverage}
                                />
                                {overage && (
                                  <div className='space-y-5'>
                                    <div className='grid gap-4 sm:grid-cols-2'>
                                      <div className='space-y-2'>
                                        <label className='text-sm font-medium'>
                                          {t('pages.products.creditOverageLimit')}
                                        </label>
                                        <Input
                                          type='number'
                                          min='0'
                                          value={overageLimit}
                                          onChange={(event) => setOverageLimit(event.target.value)}
                                          placeholder={t(
                                            'pages.products.creditOverageLimitPlaceholder'
                                          )}
                                        />
                                        <p className='text-muted-foreground text-xs'>
                                          {t('pages.products.creditOverageLimitHint')}
                                        </p>
                                      </div>
                                      <div className='space-y-2'>
                                        <label className='text-sm font-medium'>
                                          {t('pages.products.creditPricePerUnit')}{' '}
                                          <span className='text-destructive'>*</span>
                                        </label>
                                        <div className='flex'>
                                          <Input
                                            className='rounded-r-none'
                                            type='number'
                                            min='0'
                                            value={pricePerUnit}
                                            onChange={(event) =>
                                              setPricePerUnit(event.target.value)
                                            }
                                            placeholder='0.00'
                                          />
                                          <Select
                                            value={priceCurrency}
                                            onValueChange={(value) =>
                                              typeof value === 'string' && setPriceCurrency(value)
                                            }
                                          >
                                            <SelectTrigger className='h-10 w-24 rounded-l-none border-l-0'>
                                              <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                              {creditCurrencyOptions.map(([code]) => (
                                                <SelectItem key={code} value={code}>
                                                  {code}
                                                </SelectItem>
                                              ))}
                                            </SelectContent>
                                          </Select>
                                        </div>
                                        <p className='text-muted-foreground text-xs'>
                                          {t('pages.products.creditPricePerUnitHint')}
                                        </p>
                                      </div>
                                    </div>
                                    <div className='space-y-3'>
                                      <label className='text-sm font-medium'>
                                        {t('pages.products.creditOverageBehavior')}{' '}
                                        <span className='text-destructive'>*</span>
                                      </label>
                                      {[
                                        [
                                          'forgive',
                                          'creditForgiveOverage',
                                          'creditForgiveOverageHint'
                                        ],
                                        ['bill', 'creditBillOverage', 'creditBillOverageHint'],
                                        ['carry', 'creditCarryOverage', 'creditCarryOverageHint'],
                                        [
                                          'auto_repay',
                                          'creditAutoRepayOverage',
                                          'creditAutoRepayOverageHint'
                                        ]
                                      ].map(([value, title, hint]) => (
                                        <button
                                          type='button'
                                          key={value}
                                          aria-label={t(`pages.products.${title}`)}
                                          onClick={() => setOverageBehavior(value)}
                                          className={`flex w-full items-start gap-3 rounded-lg border p-3 text-left ${overageBehavior === value ? 'border-primary ring-1 ring-primary' : ''}`}
                                        >
                                          <span
                                            className={`mt-0.5 size-4 shrink-0 rounded-full border ${overageBehavior === value ? 'border-primary bg-primary ring-4 ring-primary/20' : ''}`}
                                          />
                                          <span>
                                            <span className='block text-sm font-medium'>
                                              {t(`pages.products.${title}`)}
                                            </span>
                                            <span className='text-muted-foreground mt-1 block text-xs'>
                                              {t(`pages.products.${hint}`)}
                                            </span>
                                          </span>
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </section>
                      </div>
                    )}
                  </div>
                  <SheetFooter className='border-t px-6 py-4'>
                    <Button type='button' className='w-full' onClick={saveCredit}>
                      {t('pages.products.updateCredit')}
                    </Button>
                  </SheetFooter>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </SheetContent>
      </Sheet>
    </Card>
  );
}

function AccordionHeader({
  title,
  optional = false,
  open,
  onClick
}: {
  title: string;
  optional?: boolean;
  open: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type='button'
      className='flex w-full items-center justify-between px-4 py-4 text-left'
      onClick={onClick}
    >
      <span className='text-sm font-medium'>
        {title}
        {optional && <span className='text-muted-foreground ml-1 text-xs'>(optional)</span>}
      </span>
      <span className='bg-muted flex size-10 items-center justify-center rounded-lg'>
        {open ? <Icons.chevronUp className='size-4' /> : <Icons.chevronDown className='size-4' />}
      </span>
    </button>
  );
}

function SettingRow({
  label,
  hint,
  checked,
  onCheckedChange
}: {
  label: string;
  hint: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className='flex items-center justify-between gap-4 rounded-lg border p-4'>
      <div>
        <p className='text-sm font-medium'>{label}</p>
        <p className='text-muted-foreground mt-1 text-xs'>{hint}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}
