'use client';

import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import {
  updateBusinessBrand,
  updatePrimaryBusinessBrand
} from '@/features/settings/business-settings';
import { useI18n } from '@/i18n/provider';
import Image from 'next/image';
import { useEffect, useRef, useState, useTransition } from 'react';
import type React from 'react';
import { toast } from 'sonner';

export interface EditableBrand {
  id: string;
  name: string;
  supportEmail: string | null;
  description: string | null;
  logoDataUrl: string | null;
  primary: boolean;
}

interface BrandEditorSheetProps {
  brand: EditableBrand | null;
  canManage: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

export function BrandEditorSheet({
  brand,
  canManage,
  onOpenChange,
  onSaved
}: BrandEditorSheetProps) {
  const { t } = useI18n();
  const formRef = useRef<HTMLFormElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [isPending, startTransition] = useTransition();
  const [logoPreview, setLogoPreview] = useState<string | null>(brand?.logoDataUrl ?? null);
  const [removeLogo, setRemoveLogo] = useState(false);

  useEffect(() => {
    setLogoPreview(brand?.logoDataUrl ?? null);
    setRemoveLogo(false);
  }, [brand]);

  function close() {
    onOpenChange(false);
  }

  function handleLogoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const [file] = Array.from(event.target.files ?? []);
    if (!file) return;
    setRemoveLogo(false);
    const reader = new FileReader();
    reader.addEventListener('load', () =>
      setLogoPreview(typeof reader.result === 'string' ? reader.result : null)
    );
    reader.readAsDataURL(file);
  }

  function removeCurrentLogo() {
    setLogoPreview(null);
    setRemoveLogo(true);
    if (logoInputRef.current) logoInputRef.current.value = '';
  }

  function save() {
    if (!brand || !formRef.current) return;
    const formData = new FormData(formRef.current);
    startTransition(async () => {
      const result = brand.primary
        ? await updatePrimaryBusinessBrand(formData)
        : await updateBusinessBrand(brand.id, formData);
      if (!result.ok) {
        toast.error(t('settings.business.saveFailed'));
        return;
      }
      toast.success(t('settings.business.updated'));
      onSaved();
      close();
    });
  }

  return (
    <Sheet open={brand !== null} onOpenChange={(open) => !open && close()}>
      <SheetContent className='w-full gap-0 p-0 sm:max-w-md'>
        <SheetHeader className='border-b px-6 py-5'>
          <SheetTitle>
            {brand?.primary
              ? t('settings.business.editPrimaryBrand')
              : t('settings.business.editBrand')}
          </SheetTitle>
        </SheetHeader>

        {brand && (
          <form ref={formRef} className='flex min-h-0 flex-1 flex-col'>
            <div className='flex-1 space-y-5 overflow-y-auto px-6 py-5'>
              {brand.primary && (
                <div className='bg-muted text-muted-foreground flex items-center gap-2 rounded-lg px-3 py-2 text-xs'>
                  <Icons.info className='size-4 shrink-0' />
                  {t('settings.business.primaryBrandNote')}
                </div>
              )}
              <Field label={t('settings.business.brandName')} required>
                <Input
                  name='name'
                  required
                  minLength={2}
                  maxLength={120}
                  defaultValue={brand.name}
                />
              </Field>
              <Field label={t('settings.business.supportEmail')}>
                <Input
                  name='supportEmail'
                  type='email'
                  maxLength={255}
                  defaultValue={brand.supportEmail ?? ''}
                  placeholder='support@example.com'
                />
              </Field>
              <Field label={t('settings.business.brandDescription')}>
                <Textarea
                  name='description'
                  maxLength={2000}
                  defaultValue={brand.description ?? ''}
                  className='min-h-28 resize-y'
                />
              </Field>
              <Field label={t('settings.business.brandId')}>
                <Input value={brand.id} readOnly className='bg-muted font-mono text-xs' />
              </Field>
              <div className='grid gap-2 text-sm font-medium'>
                <span>{t('settings.business.brandLogo')}</span>
                <Input
                  ref={logoInputRef}
                  name='logo'
                  type='file'
                  accept='image/png,image/jpeg,image/webp'
                  onChange={handleLogoChange}
                  className='sr-only'
                />
                <input type='hidden' name='removeLogo' value={removeLogo ? 'true' : 'false'} />
                <div className='relative'>
                  <button
                    type='button'
                    className='flex min-h-24 w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors hover:bg-muted/50 focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none'
                    onClick={() => logoInputRef.current?.click()}
                  >
                    {logoPreview ? (
                      <Image
                        src={logoPreview}
                        alt=''
                        width={48}
                        height={48}
                        loading='lazy'
                        unoptimized
                        className='size-12 rounded-md object-cover'
                      />
                    ) : (
                      <div className='bg-muted text-muted-foreground flex size-12 items-center justify-center rounded-md'>
                        <Icons.upload className='size-5' />
                      </div>
                    )}
                    <span className='text-muted-foreground text-xs'>
                      {logoPreview
                        ? t('settings.personal.currentImage')
                        : t('settings.business.selectLogo')}
                    </span>
                  </button>
                  {logoPreview && (
                    <Button
                      type='button'
                      variant='ghost'
                      size='icon-sm'
                      className='absolute top-2 right-2'
                      onClick={removeCurrentLogo}
                      aria-label={t('common.delete')}
                    >
                      <Icons.trash />
                    </Button>
                  )}
                </div>
                <p className='text-muted-foreground text-xs'>{t('settings.business.logoHint')}</p>
              </div>
            </div>
            <SheetFooter className='border-t px-6 py-4 sm:flex-row'>
              <Button variant='outline' className='flex-1' type='button' onClick={close}>
                {t('common.cancel')}
              </Button>
              <Button
                className='flex-1'
                type='button'
                disabled={!canManage || isPending}
                onClick={save}
              >
                {t('settings.personal.save')}
              </Button>
            </SheetFooter>
          </form>
        )}
      </SheetContent>
    </Sheet>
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
    <div className='grid gap-2 text-sm font-medium'>
      {label} {required && <span className='text-destructive'>*</span>}
      {children}
    </div>
  );
}
