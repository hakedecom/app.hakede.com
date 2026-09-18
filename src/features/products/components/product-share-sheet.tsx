'use client';

import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList
} from '@/components/ui/command';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Switch } from '@/components/ui/switch';
import { Icons } from '@/components/icons';
import { CountryFlag } from '@/components/country-flag';
import { DEFAULT_PPP_PRICES } from '@/features/settings/ppp-defaults';
import { useI18n } from '@/i18n/provider';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { Product } from '../api/types';

interface ProductShareSheetProps {
  product: Product;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ProductShareSheet({ product, open, onOpenChange }: ProductShareSheetProps) {
  const { t } = useI18n();
  const [quantity, setQuantity] = useState('1');
  const [redirectUrl, setRedirectUrl] = useState('');
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [showDiscounts, setShowDiscounts] = useState(true);
  const [disabledFields, setDisabledFields] = useState<Record<string, boolean>>({});
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [country, setCountry] = useState('');
  const [countryOpen, setCountryOpen] = useState(false);
  const [qrCode, setQrCode] = useState('');

  const paymentUrl = useMemo(() => {
    const url = new URL(`https://checkout.hakede.com/buy/${product.id}`);
    const parsedQuantity = Number.parseInt(quantity, 10);
    if (parsedQuantity > 0) url.searchParams.set('quantity', String(parsedQuantity));
    if (redirectUrl.trim()) url.searchParams.set('redirect_url', redirectUrl.trim());
    const queryFields: Record<string, string> = {
      fullName: fieldValues.fullName ?? '',
      email: fieldValues.email ?? '',
      country,
      addressLine: fieldValues.address ?? '',
      city: fieldValues.city ?? '',
      zipCode: fieldValues.postalCode ?? '',
      state: fieldValues.state ?? ''
    };
    Object.entries(queryFields).forEach(([key, value]) => {
      if (value.trim()) url.searchParams.set(key, value.trim());
    });
    const disabledQueryFields: Record<string, string> = {
      fullName: 'disabledfullname',
      email: 'disabledemail',
      country: 'disabledcountry',
      address: 'disabledaddressline',
      city: 'disabledcity',
      postalCode: 'disabledzipcode',
      state: 'disabledstate'
    };
    Object.entries(disabledQueryFields).forEach(([field, key]) => {
      if (disabledFields[field]) url.searchParams.set(key, 'true');
    });
    return url.toString();
  }, [product.id, quantity, redirectUrl, fieldValues, country, disabledFields]);
  const email = fieldValues.email ?? '';
  const emailIsValid = !email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  useEffect(() => {
    if (!qrOpen) return;
    void QRCode.toDataURL(paymentUrl, { width: 240, margin: 1 }).then(setQrCode);
  }, [paymentUrl, qrOpen]);

  async function copyPaymentUrl() {
    if (!emailIsValid) {
      toast.error(t('pages.products.share.invalidEmail'));
      return;
    }
    await navigator.clipboard.writeText(paymentUrl);
    toast.success(t('pages.products.share.copied'));
  }

  function toggleField(field: string, checked: boolean) {
    setDisabledFields((current) => ({ ...current, [field]: checked }));
  }

  function setFieldValue(field: string, value: string) {
    setFieldValues((current) => ({ ...current, [field]: value }));
    if (!value.trim()) {
      setDisabledFields((current) => ({ ...current, [field]: false }));
    }
  }

  function setCountryValue(value: string) {
    setCountry(value);
    if (!value) {
      setDisabledFields((current) => ({ ...current, country: false }));
    }
  }

  const countryName = (code: string) => {
    try {
      return (
        new Intl.DisplayNames([t('pages.products.share.locale')], { type: 'region' }).of(code) ??
        code
      );
    } catch {
      return code;
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side='right' className='w-full gap-0 overflow-hidden p-0 sm:max-w-[520px]'>
        <SheetHeader className='border-b px-6 py-5 pr-14'>
          <SheetTitle className='text-base'>
            {product.name}: {t('pages.products.share.title')}
          </SheetTitle>
          <p className='text-muted-foreground text-sm'>{t('pages.products.share.description')}</p>
        </SheetHeader>

        <div className='min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5'>
          <div className='space-y-2'>
            <Label htmlFor='product-quantity'>{t('pages.products.share.quantity')}</Label>
            <Input
              id='product-quantity'
              type='number'
              min={1}
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
            />
          </div>

          <div className='space-y-2'>
            <Label>{t('pages.products.share.redirectUrl')}</Label>
            <div className='flex'>
              <span className='bg-muted text-muted-foreground flex items-center rounded-l-lg border border-r-0 px-3 text-sm'>
                https://
              </span>
              <Input
                className='rounded-l-none'
                placeholder='www.example.com'
                value={redirectUrl.replace(/^https?:\/\//, '')}
                onChange={(event) =>
                  setRedirectUrl(
                    event.target.value
                      ? `https://${event.target.value.replace(/^https?:\/\//, '')}`
                      : ''
                  )
                }
              />
            </div>
          </div>

          <button
            type='button'
            className='text-muted-foreground flex items-center gap-2 text-sm'
            onClick={() => setAdvancedOpen((value) => !value)}
          >
            {advancedOpen ? (
              <Icons.chevronUp className='size-4' />
            ) : (
              <Icons.chevronDown className='size-4' />
            )}
            {t('pages.products.share.advancedSettings')}
          </button>

          {advancedOpen && (
            <div className='space-y-5 border-t pt-4'>
              <div className='grid grid-cols-2 gap-x-4 gap-y-5'>
                {['fullName', 'email', 'country', 'state', 'city', 'postalCode', 'address'].map(
                  (field) => (
                    <div
                      key={field}
                      className={field === 'address' ? 'col-span-2 space-y-2' : 'space-y-2'}
                    >
                      <Label>{t(`pages.products.share.fields.${field}`)}</Label>
                      {field === 'country' ? (
                        <Popover open={countryOpen} onOpenChange={setCountryOpen} modal={false}>
                          <PopoverTrigger
                            render={
                              <Button
                                type='button'
                                variant='outline'
                                className='h-8 w-full justify-between px-2.5 font-normal'
                              />
                            }
                          >
                            {country ? (
                              <span className='flex min-w-0 items-center gap-2'>
                                <CountryFlag code={country} />
                                <span className='truncate'>{countryName(country)}</span>
                              </span>
                            ) : (
                              <span className='text-muted-foreground'>
                                {t('pages.products.share.selectCountry')}
                              </span>
                            )}
                            <Icons.chevronDown className='size-4 shrink-0' />
                          </PopoverTrigger>
                          <PopoverContent
                            align='start'
                            className='w-[min(24rem,calc(100vw-3rem))] p-0'
                          >
                            <Command>
                              <CommandInput placeholder={t('pages.products.share.searchCountry')} />
                              <CommandList>
                                <CommandEmpty>
                                  {t('pages.products.share.countryNotFound')}
                                </CommandEmpty>
                                <CommandGroup>
                                  {Object.keys(DEFAULT_PPP_PRICES).map((code) => (
                                    <CommandItem
                                      key={code}
                                      value={`${code} ${countryName(code)}`}
                                      onSelect={() => {
                                        setCountryValue(code);
                                        setCountryOpen(false);
                                      }}
                                    >
                                      <CountryFlag code={code} />
                                      <span>{countryName(code)}</span>
                                    </CommandItem>
                                  ))}
                                </CommandGroup>
                              </CommandList>
                            </Command>
                          </PopoverContent>
                        </Popover>
                      ) : (
                        <>
                          <Input
                            type={field === 'email' ? 'email' : 'text'}
                            value={fieldValues[field] ?? ''}
                            aria-invalid={field === 'email' && !emailIsValid}
                            onChange={(event) => setFieldValue(field, event.target.value)}
                          />
                          {field === 'email' && !emailIsValid && (
                            <p className='text-destructive text-xs'>
                              {t('pages.products.share.invalidEmail')}
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  )
                )}
              </div>
              <div className='space-y-1'>
                <p className='text-sm font-medium'>{t('pages.products.share.disableEditing')}</p>
                <p className='text-muted-foreground text-xs leading-4'>
                  {t('pages.products.share.disableEditingDescription')}
                </p>
              </div>
              <div className='grid grid-cols-2 gap-x-4 gap-y-4'>
                {['fullName', 'country', 'email', 'address', 'state', 'city', 'postalCode'].map(
                  (field) => (
                    <div key={field} className='flex items-center justify-between gap-3'>
                      <Label>{t(`pages.products.share.fields.${field}`)}</Label>
                      <Switch
                        size='sm'
                        checked={disabledFields[field] ?? false}
                        disabled={field === 'country' ? !country : !fieldValues[field]?.trim()}
                        onCheckedChange={(checked) => toggleField(field, checked)}
                        aria-label={t('pages.products.share.disableField')}
                      />
                    </div>
                  )
                )}
              </div>
              <div className='flex items-center justify-between border-t pt-4'>
                <Label>{t('pages.products.share.showDiscounts')}</Label>
                <Switch checked={showDiscounts} onCheckedChange={setShowDiscounts} />
              </div>
            </div>
          )}

          <div className='space-y-2'>
            <Label>{t('pages.products.share.paymentLink')}</Label>
            <Input readOnly value={paymentUrl} />
          </div>

          <button
            type='button'
            className='text-muted-foreground flex items-center gap-2 text-sm'
            onClick={() => setQrOpen((value) => !value)}
          >
            {qrOpen ? (
              <Icons.chevronUp className='size-4' />
            ) : (
              <Icons.chevronDown className='size-4' />
            )}
            {t('pages.products.share.qrCode')}
          </button>
          {qrOpen && (
            <div className='space-y-4 rounded-lg border p-4 text-center'>
              {qrCode && (
                <img
                  src={qrCode}
                  alt={t('pages.products.share.qrAlt')}
                  className='mx-auto size-48 rounded border p-2'
                />
              )}
              <div className='flex justify-center gap-2'>
                <Button
                  variant='outline'
                  size='sm'
                  onClick={() => toast.info(t('pages.products.share.downloadComingSoon'))}
                >
                  <Icons.download className='mr-2 size-4' />
                  {t('pages.products.share.download')}
                </Button>
                <Button variant='outline' size='sm' onClick={() => void copyPaymentUrl()}>
                  <Icons.copy className='mr-2 size-4' />
                  {t('pages.products.share.copy')}
                </Button>
              </div>
            </div>
          )}
        </div>

        <Separator />
        <SheetFooter className='grid grid-cols-2 gap-2 px-6 py-4 sm:flex-row'>
          <Button variant='outline' onClick={() => onOpenChange(false)}>
            {t('common.close')}
          </Button>
          <Button onClick={() => void copyPaymentUrl()}>
            <Icons.copy className='mr-2 size-4' />
            {t('pages.products.share.copyPaymentLink')}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
