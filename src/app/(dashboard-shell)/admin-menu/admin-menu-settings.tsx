'use client';

import { Switch } from '@/components/ui/switch';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { setElementsNavVisibility } from './actions';

export default function AdminMenuSettings({ showElementsNav }: { showElementsNav: boolean }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleChange(nextValue: boolean) {
    startTransition(async () => {
      await setElementsNavVisibility(nextValue);
      router.refresh();
    });
  }

  return (
    <section className='max-w-2xl rounded-xl border bg-card p-5 shadow-xs'>
      <div className='flex items-center justify-between gap-6'>
        <div>
          <h2 className='text-base font-medium'>Elements navigation</h2>
          <p className='text-muted-foreground mt-1 text-sm'>
            Show or hide the Elements category in the left navigation.
          </p>
        </div>
        <Switch
          checked={showElementsNav}
          disabled={isPending}
          onCheckedChange={handleChange}
          aria-label='Show Elements navigation'
        />
      </div>
    </section>
  );
}
