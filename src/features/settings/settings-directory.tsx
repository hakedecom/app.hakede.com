'use client';

import { Icons } from '@/components/icons';
import { useI18n } from '@/i18n/provider';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { useUser } from '@clerk/nextjs';
import { settingsDirectoryGroups } from './settings-directory-config';

export default function SettingsDirectory() {
  const { t } = useI18n();
  const { user } = useUser();
  const isHakedeUser = user?.primaryEmailAddress?.emailAddress
    .toLowerCase()
    .endsWith('@hakede.com');

  return (
    <div className='mx-auto w-full max-w-[100rem] px-4 py-6 md:px-6 md:py-8'>
      <div className='space-y-10'>
        {settingsDirectoryGroups.map((group, groupIndex) => (
          <section
            key={group.titleKey}
            className={cn(groupIndex > 0 && 'border-t pt-10')}
            aria-labelledby={`settings-group-${groupIndex}`}
          >
            <h2
              id={`settings-group-${groupIndex}`}
              className='mb-4 text-xl font-semibold tracking-tight'
            >
              {t(group.titleKey)}
            </h2>
            <div className='grid gap-4 md:grid-cols-2 xl:grid-cols-3'>
              {group.items
                .filter((item) => item.slug !== 'admin-menu' || isHakedeUser)
                .map((item) => {
                  const Icon = Icons[item.icon];
                  const href =
                    item.slug === 'verification'
                      ? '/dashboard/verification'
                      : item.slug === 'admin-menu'
                        ? '/admin-menu'
                        : item.slug === 'payouts'
                          ? '/settings?tab=payouts&from=payouts'
                          : `/settings/${item.slug}`;

                  return (
                    <Link
                      key={item.slug}
                      href={href}
                      className='group flex min-h-[72px] items-center gap-3 rounded-xl border bg-card px-4 py-3 transition-colors hover:bg-muted/45 focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none'
                    >
                      <span className='flex size-8 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary'>
                        <Icon className='size-4' />
                      </span>
                      <span className='min-w-0 flex-1'>
                        <span className='block text-sm font-medium text-foreground'>
                          {t(item.titleKey)}
                        </span>
                        <span className='mt-0.5 block text-sm text-muted-foreground'>
                          {t(item.descriptionKey)}
                        </span>
                      </span>
                      <span className='flex size-6 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground transition-colors group-hover:bg-background group-hover:text-foreground'>
                        <Icons.chevronRight className='size-3.5' />
                      </span>
                    </Link>
                  );
                })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
