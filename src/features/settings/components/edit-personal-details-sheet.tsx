'use client';

import { CountryFlag } from '@/components/country-flag';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList
} from '@/components/ui/command';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { useI18n } from '@/i18n/provider';
import { updatePersonalDetails } from '@/features/settings/actions';
import { IconPhoto, IconTrash } from '@tabler/icons-react';
import Image from 'next/image';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AsYouType,
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
  type CountryCode
} from 'libphonenumber-js/max';
import { toast } from 'sonner';

const MAX_PROFILE_IMAGE_BYTES = 2 * 1024 * 1024;

function getPhoneState(phoneNumber: string) {
  const parsed = parsePhoneNumberFromString(phoneNumber);
  const countryCode = parsed?.country ?? 'TR';

  return {
    countryCode,
    phoneE164: parsed?.number ?? `+${getCountryCallingCode(countryCode)}`
  };
}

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
  const { t, locale } = useI18n();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [firstName, setFirstName] = useState(user.firstName ?? '');
  const [lastName, setLastName] = useState(user.lastName ?? '');
  const [phone, setPhone] = useState(() => getPhoneState(initialPhoneNumber));
  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [removeProfileImage, setRemoveProfileImage] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const countryNames = useMemo(
    () => new Intl.DisplayNames([locale === 'tr' ? 'tr' : 'en'], { type: 'region' }),
    [locale]
  );
  const countries = useMemo(
    () =>
      getCountries().map((code) => ({
        code,
        name: countryNames.of(code) ?? code,
        callingCode: getCountryCallingCode(code)
      })),
    [countryNames]
  );
  const selectedPhoneCountry =
    countries.find((country) => country.code === phone.countryCode) ??
    countries.find((country) => country.code === 'TR')!;
  const localPhoneNumber = formatLocalPhoneNumber(
    phone.phoneE164,
    selectedPhoneCountry.code,
    selectedPhoneCountry.callingCode
  );
  const parsedPhone = parsePhoneNumberFromString(phone.phoneE164);
  const phoneIsValid =
    phone.phoneE164 === `+${selectedPhoneCountry.callingCode}` ||
    (parsedPhone?.isValid() === true && parsedPhone.country === selectedPhoneCountry.code);

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  function resetForm() {
    setFirstName(user.firstName ?? '');
    setLastName(user.lastName ?? '');
    setPhone(getPhoneState(initialPhoneNumber));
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
    formData.set(
      'phoneNumber',
      phone.phoneE164 === `+${selectedPhoneCountry.callingCode}` ? '' : phone.phoneE164
    );
    formData.set('phoneCountryCode', selectedPhoneCountry.code);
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
      <SheetContent
        side='right'
        className='w-full gap-0 bg-background/85 p-0 backdrop-blur-xl sm:!max-w-xl'
      >
        <SheetHeader className='gap-1.5 border-b px-8 py-7'>
          <SheetTitle>{t('settings.personal.editTitle')}</SheetTitle>
          <SheetDescription>{t('settings.personal.description')}</SheetDescription>
        </SheetHeader>
        <div className='flex-1 space-y-9 overflow-y-auto px-8 py-10'>
          <div className='grid gap-5 md:grid-cols-2'>
            <label className='block space-y-2.5 text-sm font-medium'>
              {t('settings.personal.firstName')}
              <Input value={firstName} onChange={(event) => setFirstName(event.target.value)} />
            </label>
            <label className='block space-y-2.5 text-sm font-medium'>
              {t('settings.personal.lastName')}
              <Input value={lastName} onChange={(event) => setLastName(event.target.value)} />
            </label>
          </div>
          <label className='block space-y-2.5 text-sm font-medium'>
            {t('settings.personal.email')}
            <Input
              value={user.primaryEmailAddress?.emailAddress ?? ''}
              readOnly
              className='bg-muted/50'
            />
          </label>
          <label className='block space-y-2.5 text-sm font-medium'>
            {t('settings.personal.phone')}
            <div className='flex items-stretch'>
              <CountryDialCodePicker
                value={selectedPhoneCountry.code}
                countries={countries}
                searchPlaceholder={t('verification.bankForm.countryPicker.search')}
                emptyLabel={t('verification.bankForm.countryPicker.empty')}
                onChange={(countryCode, callingCode) => {
                  setPhone({ countryCode, phoneE164: `+${callingCode}` });
                }}
              />
              <Input
                name='profile-contact-number'
                value={localPhoneNumber}
                inputMode='tel'
                autoComplete='off'
                placeholder='545 544 44 55'
                className='rounded-l-none focus-visible:ring-0 focus-visible:outline focus-visible:outline-1 focus-visible:outline-foreground focus-visible:outline-offset-[-1px]'
                aria-invalid={
                  phone.phoneE164.length > selectedPhoneCountry.callingCode.length + 1 &&
                  !phoneIsValid
                }
                onChange={(event) => {
                  const nationalNumber = event.target.value.replace(/\D/g, '');
                  const formatter = new AsYouType(selectedPhoneCountry.code);
                  formatter.input(nationalNumber);
                  setPhone({
                    countryCode: selectedPhoneCountry.code,
                    phoneE164:
                      formatter.getNumberValue() ??
                      `+${selectedPhoneCountry.callingCode}${nationalNumber}`
                  });
                }}
              />
            </div>
            {phone.phoneE164.length > selectedPhoneCountry.callingCode.length + 1 &&
            !phoneIsValid ? (
              <p className='text-destructive text-xs'>{t('settings.personal.invalidPhone')}</p>
            ) : null}
          </label>
          <div className='space-y-2.5'>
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
              className='border-input hover:bg-muted/40 flex min-h-36 w-full items-center gap-5 rounded-lg border p-5 text-left'
            >
              <div className='bg-muted flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-lg'>
                {displayedImage ? (
                  <Image
                    src={displayedImage}
                    alt=''
                    width={80}
                    height={80}
                    loading='lazy'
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
        <SheetFooter className='border-t px-8 py-7'>
          <LoadingButton
            className='w-full'
            onClick={save}
            loading={isSaving}
            loadingLabel={t('settings.personal.saving')}
            disabled={!firstName.trim() || !lastName.trim()}
          >
            {t('settings.personal.save')}
          </LoadingButton>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

function CountryDialCodePicker({
  value,
  countries,
  onChange,
  searchPlaceholder,
  emptyLabel
}: {
  value: CountryCode;
  countries: { code: CountryCode; name: string; callingCode: string }[];
  onChange: (code: CountryCode, callingCode: string) => void;
  searchPlaceholder: string;
  emptyLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const selected =
    countries.find((country) => country.code === value) ??
    countries.find((country) => country.code === 'TR')!;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type='button'
            variant='outline'
            className='h-8 shrink-0 rounded-r-none border-r-0 px-2.5 font-normal'
          />
        }
      >
        <CountryFlag code={selected.code} />
        <span className='sr-only'>{selected.name}</span>
        <span>+{selected.callingCode}</span>
        <svg viewBox='0 0 24 24' aria-hidden className='ml-0.5 size-3.5 text-muted-foreground'>
          <path d='m7 10 5 5 5-5' fill='none' stroke='currentColor' strokeWidth='2' />
        </svg>
      </PopoverTrigger>
      <PopoverContent align='start' className='w-80 p-0'>
        <Command>
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList>
            <CommandEmpty>{emptyLabel}</CommandEmpty>
            <CommandGroup>
              {countries.map((country) => (
                <CommandItem
                  key={country.code}
                  value={`${country.name} ${country.code} +${country.callingCode}`}
                  onSelect={() => {
                    onChange(country.code, country.callingCode);
                    setOpen(false);
                  }}
                >
                  <CountryFlag code={country.code} />
                  <span className='min-w-0 flex-1 truncate'>{country.name}</span>
                  <span className='text-muted-foreground'>+{country.callingCode}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function formatLocalPhoneNumber(value: string, country: CountryCode, callingCode: string) {
  const internationalPrefix = `+${callingCode}`;
  const nationalNumber = value.startsWith(internationalPrefix)
    ? value.slice(internationalPrefix.length)
    : '';

  return new AsYouType(country).input(nationalNumber.replace(/\D/g, ''));
}
