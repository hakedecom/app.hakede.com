'use client';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle
} from '@/components/ui/alert-dialog';
import { Icons } from '@/components/icons';
import { useI18n } from '@/i18n/provider';

type Props = {
  open: boolean;
  onKeepEditing: () => void;
  onDiscard: () => void;
};

export function VerificationUnsavedChangesDialog({ open, onKeepEditing, onDiscard }: Props) {
  const { locale } = useI18n();
  const isTurkish = locale === 'tr';

  return (
    <AlertDialog open={open} onOpenChange={(nextOpen) => !nextOpen && onKeepEditing()}>
      <AlertDialogContent className='!w-[calc(100%-2rem)] !max-w-[520px] gap-0 rounded-xl p-6'>
        <button
          type='button'
          aria-label={isTurkish ? 'Kapat' : 'Close'}
          className='absolute right-4 top-4 rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground'
          onClick={onKeepEditing}
        >
          <Icons.close className='size-4' />
        </button>
        <div className='mb-5 flex size-12 items-center justify-center rounded-full bg-orange-600 text-white'>
          <Icons.warning className='size-6' />
        </div>
        <AlertDialogTitle className='text-lg font-semibold'>
          {isTurkish ? 'Kaydedilmemiş değişiklikler silinsin mi?' : 'Discard unsaved changes?'}
        </AlertDialogTitle>
        <AlertDialogDescription className='mt-1 max-w-[400px]'>
          {isTurkish
            ? 'Kaydetmediğiniz değişiklikler kaybolacak. Formu korumak için taslak olarak kaydedin veya düzenlemeye devam edin.'
            : 'You have unsaved changes that will be lost. Save them as a draft or continue editing.'}
        </AlertDialogDescription>
        <div className='mt-6 grid grid-cols-2 gap-2'>
          <button
            type='button'
            className='h-9 whitespace-nowrap rounded-md bg-muted px-3 text-sm font-medium text-foreground hover:bg-muted/80'
            onClick={onKeepEditing}
          >
            {isTurkish ? 'Düzenlemeye devam et' : 'Keep editing'}
          </button>
          <AlertDialogAction
            className='h-9 whitespace-nowrap bg-foreground px-3 text-sm font-medium text-background hover:bg-foreground/90'
            onClick={onDiscard}
          >
            {isTurkish ? 'Değişiklikleri sil' : 'Discard changes'}
          </AlertDialogAction>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
