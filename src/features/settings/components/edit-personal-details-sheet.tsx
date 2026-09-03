'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useI18n } from '@/i18n/provider';
import { updatePersonalDetails } from '@/features/settings/actions';
import { IconPhoto, IconTrash } from '@tabler/icons-react';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { parsePhoneNumberFromString } from 'libphonenumber-js/max';
import { toast } from 'sonner';

const MAX_PROFILE_IMAGE_BYTES = 2 * 1024 * 1024;

type SettingsUser = {
  firstName: string | null;
  lastName: string | null;
  imageUrl: string;
  primaryEmailAddress: { emailAddress: string } | null;
  primaryPhoneNumber: { phoneNumber: string } | null;
  reload: () => Promise<unknown>;
};

export function EditPersonalDetailsSheet({
  user,
  initialPhoneNumber,
  onPhoneNumberSaved
}: {
  user: SettingsUser;
  initialPhoneNumber: string;
  onPhoneNumberSaved: (phoneNumber: string | null) => void;
}) {
  const { t } = useI18n();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [firstName, setFirstName] = useState(user.firstName ?? '');
  const [lastName, setLastName] = useState(user.lastName ?? '');
  const [phoneNumber, setPhoneNumber] = useState(initialPhoneNumber);
  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [removeProfileImage, setRemoveProfileImage] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const phoneIsValid = !phoneNumber || Boolean(parsePhoneNumberFromString(phoneNumber)?.isValid());

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  function resetForm() {
    setFirstName(user.firstName ?? '');
    setLastName(user.lastName ?? '');
    setPhoneNumber(initialPhoneNumber);
    setImage(null);
    setImagePreview(null);
    setRemoveProfileImage(false);
  }

  function handleImageChange(file: File | undefined) {
    if (!file) return;
    if (
      !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
      file.size > MAX_PROFILE_IMAGE_BYTES
    ) {
      toast.error(t('settings.personal.invalidImage'));
      return;
    }
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImage(file);
    setImagePreview(URL.createObjectURL(file));
    setRemoveProfileImage(false);
  }

  async function save() {
    if (!phoneIsValid) {
      toast.error(t('settings.personal.invalidPhone'));
      return;
    }

    setIsSaving(true);
    const formData = new FormData();
    formData.set('firstName', firstName);
    formData.set('lastName', lastName);
    formData.set('phoneNumber', phoneNumber);
    formData.set('removeProfileImage', String(removeProfileImage));
    if (image) formData.set('profileImage', image);

    try {
      const result = await updatePersonalDetails(formData);
      if (!result.ok) {
        toast.error(t(`settings.personal.errors.${result.code}`));
        return;
      }
      await user.reload();
      onPhoneNumberSaved(result.phoneNumber ?? null);
      setOpen(false);
      toast.success(t('settings.personal.updated'));
    } catch {
      toast.error(t('settings.personal.errors.UNKNOWN'));
    } finally {
      setIsSaving(false);
    }
  }

  const displayedImage = removeProfileImage ? null : (imagePreview ?? user.imageUrl);

  return (
    <Sheet
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) resetForm();
      }}
    >
      <Button
        type='button'
        variant='outline'
        size='icon-sm'
        onClick={() => setOpen(true)}
        aria-label={t('settings.personal.edit')}
      >
        <IconPhoto className='hidden' />
        <span className='sr-only'>{t('settings.personal.edit')}</span>
        <svg
          viewBox='0 0 24 24'
          aria-hidden
          className='size-4'
          fill='none'
          stroke='currentColor'
          strokeWidth='1.8'
        >
          <path d='M12 20h9' />
          <path d='M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z' />
        </svg>
      </Button>
      <SheetContent side='left' className='w-full gap-0 p-0 sm:max-w-sm'>
        <SheetHeader className='border-b px-5 py-4'>
          <SheetTitle>{t('settings.personal.editTitle')}</SheetTitle>
        </SheetHeader>
        <div className='flex-1 space-y-5 overflow-y-auto px-5 py-6'>
          <div className='grid grid-cols-2 gap-3'>
            <label className='space-y-2 text-sm font-medium'>
              {t('settings.personal.firstName')}
              <Input value={firstName} onChange={(event) => setFirstName(event.target.value)} />
            </label>
            <label className='space-y-2 text-sm font-medium'>
              {t('settings.personal.lastName')}
              <Input value={lastName} onChange={(event) => setLastName(event.target.value)} />
            </label>
          </div>
          <label className='space-y-2 text-sm font-medium'>
            {t('settings.personal.email')}
            <Input
              value={user.primaryEmailAddress?.emailAddress ?? ''}
              readOnly
              className='bg-muted/50'
            />
          </label>
          <label className='space-y-2 text-sm font-medium'>
            {t('settings.personal.phone')}
            <div className='flex'>
              <span className='border-input bg-muted flex h-9 items-center rounded-l-lg border px-3 text-sm'>
                🇹🇷
              </span>
              <Input
                value={phoneNumber}
                onChange={(event) => setPhoneNumber(event.target.value)}
                placeholder='+90 545 780 12 18'
                className='rounded-l-none'
                aria-invalid={phoneNumber.length > 0 && !phoneIsValid}
              />
            </div>
            {phoneNumber.length > 0 && !phoneIsValid ? (
              <p className='text-destructive text-xs'>{t('settings.personal.invalidPhone')}</p>
            ) : null}
          </label>
          <div className='space-y-2'>
            <p className='text-sm font-medium'>{t('settings.personal.profileImage')}</p>
            <input
              ref={fileInputRef}
              type='file'
                accept='image/jpeg,image/png,image/webp'
                className='sr-only'
                aria-label={t('settings.personal.profileImage')}
              onChange={(event) => handleImageChange(event.target.files?.[0])}
            />
            <button
              type='button'
              onClick={() => fileInputRef.current?.click()}
              className='border-input hover:bg-muted/40 flex w-full items-center gap-4 rounded-lg border p-4 text-left'
            >
              <div className='bg-muted flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-lg'>
                {displayedImage ? (
                  <Image
                    src={displayedImage}
                    alt=''
                    width={80}
                    height={80}
                    unoptimized
                    className='size-full object-cover'
                  />
                ) : (
                  <IconPhoto className='text-muted-foreground size-6' />
                )}
              </div>
              <span className='flex-1 text-sm font-medium'>
                {image ? image.name : t('settings.personal.currentImage')}
              </span>
              {displayedImage ? (
                <span
                  role='button'
                  tabIndex={0}
                  onClick={(event) => {
                    event.stopPropagation();
                    setImage(null);
                    setImagePreview(null);
                    setRemoveProfileImage(true);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') setRemoveProfileImage(true);
                  }}
                  className='bg-muted hover:bg-destructive/10 hover:text-destructive flex size-8 items-center justify-center rounded-full'
                >
                  <IconTrash className='size-4' />
                </span>
              ) : null}
            </button>
          </div>
        </div>
        <SheetFooter className='border-t px-5 py-4'>
          <Button
            className='w-full'
            onClick={save}
            disabled={isSaving || !firstName.trim() || !lastName.trim()}
          >
            {isSaving ? t('settings.personal.saving') : t('settings.personal.save')}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
