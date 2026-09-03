'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { LoadingButton } from '@/components/ui/loading-button';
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
import { useAppForm } from '@/lib/form';
import { createUserMutation, updateUserMutation } from '../api/mutations';
import type { User } from '../api/types';
import { userSchema, type UserFormValues } from '../schemas/user';
import { ROLE_OPTIONS } from './users-table/options';

interface UserFormSheetProps {
  user?: User;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function UserFormSheet({ user, open, onOpenChange }: UserFormSheetProps) {
  const isEdit = !!user;
  const { t } = useI18n();

  const statusOptions = [
    { value: 'Active', label: t('forms.userSheet.status.active') },
    { value: 'Inactive', label: t('forms.userSheet.status.inactive') },
    { value: 'Invited', label: t('forms.userSheet.status.invited') }
  ];

  const createMutation = useMutation({
    ...createUserMutation,
    onSuccess: () => {
      toast.success(t('forms.userSheet.createSuccess'));
      onOpenChange(false);
      form.reset();
    },
    onError: () => toast.error(t('forms.userSheet.createError'))
  });

  const updateMutation = useMutation({
    ...updateUserMutation,
    onSuccess: () => {
      toast.success(t('forms.userSheet.updateSuccess'));
      onOpenChange(false);
    },
    onError: () => toast.error(t('forms.userSheet.updateError'))
  });

  const form = useAppForm({
    defaultValues: {
      first_name: user?.first_name ?? '',
      last_name: user?.last_name ?? '',
      email: user?.email ?? '',
      phone: user?.phone ?? '',
      role: user?.role ?? '',
      status: user?.status ?? 'Active'
    } as UserFormValues,
    validators: {
      onSubmit: userSchema
    },
    onSubmit: async ({ value }) => {
      if (isEdit) {
        await updateMutation.mutateAsync({ id: user.id, values: value });
      } else {
        await createMutation.mutateAsync(value);
      }
    }
  });

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className='flex flex-col'>
        <SheetHeader>
          <SheetTitle>
            {isEdit ? t('forms.userSheet.editTitle') : t('forms.userSheet.createTitle')}
          </SheetTitle>
          <SheetDescription>
            {isEdit ? t('forms.userSheet.editDescription') : t('forms.userSheet.createDescription')}
          </SheetDescription>
        </SheetHeader>

        <div className='flex-1 overflow-auto'>
          <form
            id='user-form-sheet'
            className='space-y-4 p-4 md:p-4'
            onSubmit={(e) => {
              e.preventDefault();
              form.handleSubmit();
            }}
          >
            <FieldGroup>
              <div className='grid grid-cols-2 gap-4'>
                <form.AppField
                  name='first_name'
                  children={(field) => (
                    <field.TextField
                      label={t('forms.userSheet.firstName')}
                      required
                      placeholder='John'
                    />
                  )}
                />
                <form.AppField
                  name='last_name'
                  children={(field) => (
                    <field.TextField
                      label={t('forms.userSheet.lastName')}
                      required
                      placeholder='Doe'
                    />
                  )}
                />
              </div>

              <form.AppField
                name='email'
                children={(field) => (
                  <field.TextField
                    label={t('forms.userSheet.email')}
                    required
                    type='email'
                    placeholder='john@example.com'
                  />
                )}
              />

              <form.AppField
                name='phone'
                children={(field) => (
                  <field.TextField
                    label={t('forms.userSheet.phone')}
                    required
                    type='tel'
                    placeholder='(555) 123-4567'
                  />
                )}
              />

              <form.AppField
                name='role'
                children={(field) => (
                  <field.SelectField
                    label={t('forms.userSheet.role')}
                    required
                    options={ROLE_OPTIONS}
                    placeholder={t('forms.userSheet.selectRole')}
                  />
                )}
              />

              <form.AppField
                name='status'
                children={(field) => (
                  <field.SelectField
                    label={t('forms.userSheet.statusLabel')}
                    required
                    options={statusOptions}
                    placeholder={t('forms.userSheet.selectStatus')}
                  />
                )}
              />
            </FieldGroup>
          </form>
        </div>

        <SheetFooter>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <LoadingButton loading={isPending} type='submit' form='user-form-sheet'>
            {isEdit ? t('forms.userSheet.updateButton') : t('forms.userSheet.createButton')}
          </LoadingButton>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

export function UserFormSheetTrigger() {
  const [open, setOpen] = useState(false);
  const { t } = useI18n();

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Icons.add className='mr-2 h-4 w-4' /> {t('pages.users.addUser')}
      </Button>
      <UserFormSheet open={open} onOpenChange={setOpen} />
    </>
  );
}
