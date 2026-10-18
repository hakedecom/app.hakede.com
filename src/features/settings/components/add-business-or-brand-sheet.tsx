'use client';

import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import {
  createBusinessBrand,
  createIndependentBusiness
} from '@/features/settings/business-settings';
import { requestOrganizationSwitch } from '@/features/auth/client/organization-switch';
import { useI18n } from '@/i18n/provider';
import { useRef, useState, useTransition } from 'react';
import type React from 'react';
import { toast } from 'sonner';

type Flow = 'choice' | 'brand' | 'business';

export function AddBusinessOrBrandSheet({
  open,
  onOpenChange
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useI18n();
  const [flow, setFlow] = useState<Flow>('choice');
  const [isPending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  function close() {
    setFlow('choice');
    onOpenChange(false);
  }

  function createBrand() {
    if (!formRef.current) return;
    const formData = new FormData(formRef.current);
    startTransition(async () => {
      const result = await createBusinessBrand(formData);
      if (!result.ok) {
        toast.error(
          result.code === 'BUSINESS_NOT_APPROVED'
            ? t('settings.business.brandRequiresApproval')
            : t('settings.business.saveFailed')
        );
        return;
      }
      toast.success(t('settings.business.created'));
      close();
      try {
        await requestOrganizationSwitch(result.brand.clerkOrgId, result.brand.name);
      } catch (error) {
        console.error('Failed to activate newly created brand:', error);
        toast.error(t('settings.business.saveFailed'));
      }
    });
  }

  function createBusiness() {
    if (!formRef.current) return;
    const name = new FormData(formRef.current).get('name');
    const businessName = typeof name === 'string' ? name.trim() : '';
    startTransition(async () => {
      const result = await createIndependentBusiness(businessName);
      if (!result.ok) {
        toast.error(t('settings.business.saveFailed'));
        return;
      }
      toast.success(t('settings.business.created'));
      close();
      try {
        await requestOrganizationSwitch(result.organizationId, businessName);
      } catch (error) {
        console.error('Failed to activate newly created business:', error);
        toast.error(t('settings.business.saveFailed'));
      }
    });
  }

  return (
    <Sheet open={open} onOpenChange={(nextOpen) => (nextOpen ? onOpenChange(true) : close())}>
      <SheetContent className='w-full gap-0 p-0 sm:max-w-md'>
        <SheetHeader className='border-b px-6 py-5'>
          <SheetTitle>
            {flow === 'brand'
              ? t('settings.business.brandDetails')
              : flow === 'business'
                ? t('settings.business.businessDetails')
                : t('settings.business.addBusinessOrBrand')}
          </SheetTitle>
          {flow === 'choice' && (
            <SheetDescription>{t('settings.business.addBusinessOrBrand')}</SheetDescription>
          )}
        </SheetHeader>

        {flow === 'choice' && (
          <div className='space-y-4 px-6 py-5'>
            <ChoiceCard
              icon={Icons.product}
              title={t('settings.business.addBrand')}
              description={t('settings.business.addBrandDescription')}
              onClick={() => setFlow('brand')}
            />
            <ChoiceCard
              icon={Icons.workspace}
              title={t('settings.business.addBusiness')}
              description={t('settings.business.addBusinessDescription')}
              onClick={() => setFlow('business')}
            />
          </div>
        )}

        {flow === 'brand' && (
          <form ref={formRef} className='flex min-h-0 flex-1 flex-col'>
            <div className='flex-1 space-y-5 overflow-y-auto px-6 py-5'>
              <Field label={t('settings.business.brandName')} required>
                <Input name='name' required minLength={2} maxLength={120} placeholder='Acme' />
              </Field>
              <Field label={t('settings.business.brandDescription')}>
                <Textarea name='description' maxLength={2000} className='min-h-28 resize-y' />
              </Field>
              <Field label={t('settings.business.brandLogo')}>
                <Input name='logo' type='file' accept='image/png,image/jpeg,image/webp' />
                <p className='text-muted-foreground mt-2 text-xs'>
                  {t('settings.business.logoHint')}
                </p>
              </Field>
            </div>
            <SheetFooter className='border-t px-6 py-4 sm:flex-row'>
              <Button
                variant='outline'
                className='flex-1'
                type='button'
                onClick={() => setFlow('choice')}
              >
                {t('common.back')}
              </Button>
              <Button className='flex-1' type='button' disabled={isPending} onClick={createBrand}>
                {t('settings.business.addBrand')}
              </Button>
            </SheetFooter>
          </form>
        )}

        {flow === 'business' && (
          <form ref={formRef} className='flex min-h-0 flex-1 flex-col'>
            <div className='flex-1 space-y-5 px-6 py-5'>
              <Field label={t('settings.business.businessName')} required>
                <Input name='name' required minLength={2} maxLength={120} placeholder='Acme Ltd.' />
              </Field>
            </div>
            <SheetFooter className='border-t px-6 py-4 sm:flex-row'>
              <Button
                variant='outline'
                className='flex-1'
                type='button'
                onClick={() => setFlow('choice')}
              >
                {t('common.back')}
              </Button>
              <Button
                className='flex-1'
                type='button'
                disabled={isPending}
                onClick={createBusiness}
              >
                {t('settings.business.addBusiness')}
              </Button>
            </SheetFooter>
          </form>
        )}
      </SheetContent>
    </Sheet>
  );
}

function ChoiceCard({
  icon: Icon,
  title,
  description,
  onClick
}: {
  icon: typeof Icons.product;
  title: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <div className='rounded-xl border p-4'>
      <div className='bg-muted mb-4 flex size-10 items-center justify-center rounded-lg'>
        <Icon className='size-5' />
      </div>
      <p className='text-sm font-semibold'>{title}</p>
      <p className='text-muted-foreground mt-1 text-sm leading-5'>{description}</p>
      <Button className='mt-4' size='sm' onClick={onClick}>
        {title}
      </Button>
    </div>
  );
}

function Field({
  label,
  required,
  children
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className='grid gap-2 text-sm font-medium'>
      <span>
        {label} {required && <span className='text-destructive'>*</span>}
      </span>
      {children}
    </label>
  );
}
