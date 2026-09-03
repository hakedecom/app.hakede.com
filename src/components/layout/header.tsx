import { NotificationCenter } from '@/features/notifications/components/notification-center';
import type { UserNotification } from '@/features/notifications/types';
import React from 'react';
import { Breadcrumbs } from '../breadcrumbs';
import { LanguageSwitcher } from '../language-switcher';
import SearchInput from '../search-input';
import { Separator } from '../ui/separator';
import { SidebarTrigger } from '../ui/sidebar';
import { ThemeModeToggle } from '../themes/theme-mode-toggle';

type HeaderProps = {
  initialNotifications: UserNotification[];
  initialUnreadCount: number;
};

export default function Header({ initialNotifications, initialUnreadCount }: HeaderProps) {
  return (
    <header className='bg-background/60 sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-2 backdrop-blur-md md:h-14'>
      <div className='flex items-center gap-2 px-4'>
        <SidebarTrigger className='-ml-1' />
        <Separator orientation='vertical' className='mr-2 h-4 data-vertical:self-center' />
        <Breadcrumbs />
      </div>

      <div className='flex items-center gap-2 px-4'>
        <div className='hidden md:flex'>
          <SearchInput />
        </div>
        <LanguageSwitcher className='hidden min-w-[120px] sm:flex' />
        <ThemeModeToggle />
        <NotificationCenter
          initialNotifications={initialNotifications}
          initialUnreadCount={initialUnreadCount}
        />
      </div>
    </header>
  );
}
