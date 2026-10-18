'use client';

import { useEffect, useState } from 'react';
import { parsePhoneNumberFromString } from 'libphonenumber-js/max';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as z from 'zod';
import { toast } from 'sonner';
import { useAppForm } from '@/lib/form';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { Icons } from '@/components/icons';
import { useI18n } from '@/i18n/provider';
import { productsQueryOptions } from '@/features/products/api/queries';
import { createLicenseCustomer, createLicenseKey } from '../api/service';
import { licenseCustomersQueryOptions, licenseKeys } from '../api/queries';
import { licenseErrorMessage } from './license-error';

interface LicenseCreateSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function twoDigits(value: number): string {
  return String(value).padStart(2, '0');
}

function nextAvailableExpiry(): string {
  const date = new Date(Math.ceil(Date.now() / 60_000) * 60_000);
  return `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}T${twoDigits(date.getHours())}:${twoDigits(date.getMinutes())}`;
}

function customerSelectionLabel(name: string, email?: string | null): string {
  return email ? `${name} (${email})` : name;
}

export function LicenseCreateSheet({ open, onOpenChange }: LicenseCreateSheetProps) {
  const { t } = useI18n();
  const schema = z.object({
    key: z.string().trim().min(1, t('pages.licenseKeysPage.keyRequired')).max(255),
    product_id: z.string().min(1, t('pages.licenseKeysPage.productRequired')),
    customer_id: z.string().min(1, t('pages.licenseKeysPage.customerRequired')),
    activations_limit: z.number().int().min(1).nullable(),
    unlimited: z.boolean(),
    expires_at: z.string()
  });
  const queryClient = useQueryClient();
  const [customerDialogOpen, setCustomerDialogOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerPhoneError, setCustomerPhoneError] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [selectedCustomerLabel, setSelectedCustomerLabel] = useState('');
  const [selectedProductLabel, setSelectedProductLabel] = useState('');
  const [minExpiry, setMinExpiry] = useState('');

  useEffect(() => {
    if (!open) return;

    const updateMinExpiry = () => setMinExpiry(nextAvailableExpiry());
    updateMinExpiry();
    const interval = window.setInterval(updateMinExpiry, 30_000);

    return () => window.clearInterval(interval);
  }, [open]);

  const products = useQuery({
    ...productsQueryOptions({ page: 1, limit: 100, search: productSearch, status: 'active' }),
    enabled: open
  });
  const customers = useQuery({
    ...licenseCustomersQueryOptions(customerSearch),
    enabled: open
  });
  const mutation = useMutation({
    mutationFn: createLicenseKey,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: licenseKeys.all });
      toast.success(t('pages.licenseKeysPage.keyCreated'));
      onOpenChange(false);
      form.reset();
      setCustomerSearch('');
      setProductSearch('');
      setSelectedCustomerLabel('');
      setSelectedProductLabel('');
    },
    onError: (error) => toast.error(licenseErrorMessage(error, t))
  });
  const createCustomer = useMutation({
    mutationFn: createLicenseCustomer,
    onSuccess: (customer) => {
      void queryClient.invalidateQueries({
        queryKey: licenseKeys.customers(customerSearch)
      });
      form.setFieldValue('customer_id', customer.id);
      setSelectedCustomerLabel(customerSelectionLabel(customer.name, customer.email));
      setCustomerDialogOpen(false);
      setCustomerName('');
      setCustomerEmail('');
      setCustomerPhone('');
      setCustomerPhoneError('');
      toast.success(t('pages.licenseKeysPage.customerCreated'));
    },
    onError: (error) => toast.error(licenseErrorMessage(error, t))
  });
  const form = useAppForm({
    defaultValues: {
      key: '',
      product_id: '',
      customer_id: '',
      activations_limit: null as number | null,
      unlimited: true,
      expires_at: ''
    },
    validators: { onSubmit: schema },
    onSubmit: async ({ value }) => {
      const expiresAt = value.expires_at ? new Date(value.expires_at) : null;
      if (expiresAt && (!Number.isFinite(expiresAt.getTime()) || expiresAt <= new Date())) {
        toast.error(t('pages.licenseKeysPage.futureExpiry'));
        return;
      }
      if (!value.unlimited && !value.activations_limit) {
        toast.error(t('pages.licenseKeysPage.enterActivationLimit'));
        return;
      }
      await mutation.mutateAsync({
        key: value.key.trim(),
        product_id: value.product_id,
        customer_id: value.customer_id,
        activations_limit: value.unlimited ? null : (value.activations_limit ?? null),
        expires_at: expiresAt?.toISOString() ?? null
      });
    }
  });

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className='w-full sm:max-w-xl'>
          <SheetHeader className='border-b'>
            <SheetTitle>{t('pages.licenseKeysPage.newKey')}</SheetTitle>
            <SheetDescription>{t('pages.licenseKeysPage.createDescription')}</SheetDescription>
          </SheetHeader>
          <form
            id='license-create-form'
            className='min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-6'
            onSubmit={(event) => {
              event.preventDefault();
              void form.handleSubmit();
            }}
          >
            <FieldGroup>
              <form.AppField
                name='key'
                children={(field) => (
                  <field.TextField
                    label={t('pages.licenseKeysPage.key')}
                    required
                    placeholder={t('pages.licenseKeysPage.keyExample')}
                    autoComplete='off'
                  />
                )}
              />
              <form.AppField
                name='product_id'
                children={(field) => (
                  <field.ComboboxField
                    label={t('pages.licenseKeysPage.product')}
                    required
                    placeholder={
                      products.isLoading
                        ? t('pages.licenseKeysPage.loadingProducts')
                        : t('pages.licenseKeysPage.productRequired')
                    }
                    searchPlaceholder={t('pages.licenseKeysPage.searchProduct')}
                    emptyMessage={t('pages.licenseKeysPage.noProducts')}
                    onSearchChange={setProductSearch}
                    onOptionSelect={(option) => setSelectedProductLabel(option.label)}
                    selectedLabel={selectedProductLabel}
                    options={(products.data?.items ?? [])
                      .filter((product) => product.status === 'active')
                      .map((product) => ({
                        value: product.id,
                        label: product.name
                      }))}
                  />
                )}
              />
              <div className='flex items-end gap-2'>
                <div className='min-w-0 flex-1'>
                  <form.AppField
                    name='customer_id'
                    children={(field) => (
                      <field.ComboboxField
                        label={t('pages.licenseKeysPage.customer')}
                        required
                        placeholder={
                          customers.isLoading
                            ? t('pages.licenseKeysPage.loadingCustomers')
                            : t('pages.licenseKeysPage.customerRequired')
                        }
                        searchPlaceholder={t('pages.licenseKeysPage.searchCustomer')}
                        emptyMessage={t('pages.licenseKeysPage.noCustomers')}
                        onSearchChange={setCustomerSearch}
                        onOptionSelect={(option) => {
                          const customer = customers.data?.find((item) => item.id === option.value);
                          setSelectedCustomerLabel(
                            customerSelectionLabel(option.label, customer?.email)
                          );
                        }}
                        selectedLabel={selectedCustomerLabel}
                        options={(customers.data ?? []).map((customer) => ({
                          value: customer.id,
                          label: customer.name,
                          description: customer.email || customer.phoneNumber || undefined
                        }))}
                      />
                    )}
                  />
                </div>
                <Button
                  type='button'
                  variant='outline'
                  size='icon'
                  aria-label={t('pages.licenseKeysPage.addCustomer')}
                  onClick={() => setCustomerDialogOpen(true)}
                >
                  <Icons.add />
                </Button>
              </div>
              <form.Subscribe
                selector={(state) => state.values.unlimited}
                children={(unlimited) => (
                  <>
                    <form.AppField
                      name='activations_limit'
                      children={(field) => (
                        <field.TextField
                          label={t('pages.licenseKeysPage.activationsLimit')}
                          type='number'
                          min={1}
                          step={1}
                          placeholder={t('pages.licenseKeysPage.limitExample')}
                          disabled={unlimited}
                        />
                      )}
                    />
                    <form.AppField
                      name='unlimited'
                      children={(field) => (
                        <field.CheckboxField
                          label={t('pages.licenseKeysPage.unlimitedActivations')}
                        />
                      )}
                    />
                  </>
                )}
              />
              <form.AppField
                name='expires_at'
                children={(field) => (
                  <field.TextField
                    label={t('pages.licenseKeysPage.expiryDate')}
                    type='datetime-local'
                    min={minExpiry}
                    onFocus={() => setMinExpiry(nextAvailableExpiry())}
                  />
                )}
              />
            </FieldGroup>
          </form>
          <SheetFooter className='border-t p-4'>
            <Button
              type='submit'
              form='license-create-form'
              className='w-full'
              disabled={mutation.isPending}
            >
              {t('pages.licenseKeysPage.createKey')}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
      <Dialog open={customerDialogOpen} onOpenChange={setCustomerDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('pages.licenseKeysPage.newCustomer')}</DialogTitle>
            <DialogDescription>
              {t('pages.licenseKeysPage.newCustomerDescription')}
            </DialogDescription>
          </DialogHeader>
          <form
            className='space-y-4'
            onSubmit={(event) => {
              event.preventDefault();
              const phone = customerPhone.trim()
                ? parsePhoneNumberFromString(customerPhone.trim())
                : null;
              if (customerPhone.trim() && !phone?.isValid()) {
                setCustomerPhoneError(t('pages.licenseKeysPage.invalidPhone'));
                return;
              }
              setCustomerPhoneError('');
              createCustomer.mutate({
                name: customerName.trim(),
                email: customerEmail.trim() || undefined,
                phoneNumber: phone?.number
              });
            }}
          >
            <div className='space-y-2'>
              <Label htmlFor='license-customer-name'>{t('pages.licenseKeysPage.name')}</Label>
              <Input
                id='license-customer-name'
                required
                maxLength={255}
                value={customerName}
                onChange={(event) => setCustomerName(event.target.value)}
              />
            </div>
            <div className='space-y-2'>
              <Label htmlFor='license-customer-email'>{t('pages.licenseKeysPage.email')}</Label>
              <Input
                id='license-customer-email'
                type='email'
                maxLength={320}
                value={customerEmail}
                onChange={(event) => setCustomerEmail(event.target.value)}
              />
            </div>
            <div className='space-y-2'>
              <Label htmlFor='license-customer-phone'>
                {t('pages.licenseKeysPage.phoneNumber')}
              </Label>
              <Input
                id='license-customer-phone'
                type='tel'
                autoComplete='tel'
                placeholder='+123 4567890123'
                maxLength={32}
                aria-invalid={!!customerPhoneError}
                aria-describedby={customerPhoneError ? 'license-customer-phone-error' : undefined}
                value={customerPhone}
                onChange={(event) => {
                  setCustomerPhone(event.target.value);
                  setCustomerPhoneError('');
                }}
              />
              {customerPhoneError && (
                <p
                  id='license-customer-phone-error'
                  role='alert'
                  className='text-destructive text-sm'
                >
                  {customerPhoneError}
                </p>
              )}
            </div>
            <Button type='submit' className='w-full' disabled={createCustomer.isPending}>
              {t('pages.licenseKeysPage.createCustomer')}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
