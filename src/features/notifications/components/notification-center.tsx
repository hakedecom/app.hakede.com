'use client';

import Link from 'next/link';
import { startTransition, useEffect, useState } from 'react';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { NotificationCard } from '@/components/ui/notification-card';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { useI18n } from '@/i18n/provider';
import { toast } from 'sonner';
import { markAllNotificationsAsRead, markNotificationAsRead } from '../actions';
import type { UserNotification } from '../types';

const MAX_VISIBLE = 5;

type NotificationCenterProps = {
  initialNotifications: UserNotification[];
  initialUnreadCount: number;
};

export function NotificationCenter({
  initialNotifications,
  initialUnreadCount
}: NotificationCenterProps) {
  const { t } = useI18n();
  const [notifications, setNotifications] = useState(initialNotifications);
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount);

  useEffect(() => {
    setNotifications(initialNotifications);
    setUnreadCount(initialUnreadCount);
  }, [initialNotifications, initialUnreadCount]);

  const markAsRead = (id: string) => {
    const current = notifications.find((notification) => notification.id === id);
    if (!current || current.isRead) return;

    setNotifications((items) =>
      items.map((notification) =>
        notification.id === id ? { ...notification, isRead: true } : notification
      )
    );
    setUnreadCount((count) => Math.max(0, count - 1));

    startTransition(async () => {
      const result = await markNotificationAsRead(id);
      if (!result.success) {
        setNotifications((items) =>
          items.map((notification) =>
            notification.id === id ? { ...notification, isRead: false } : notification
          )
        );
        setUnreadCount((count) => count + 1);
        toast.error(t('pages.notifications.markAsReadError'));
      }
    });
  };

  const markAllAsRead = () => {
    if (unreadCount === 0) return;

    const previous = notifications;
    const previousCount = unreadCount;
    setNotifications((items) => items.map((notification) => ({ ...notification, isRead: true })));
    setUnreadCount(0);

    startTransition(async () => {
      const result = await markAllNotificationsAsRead();
      if (!result.success) {
        setNotifications(previous);
        setUnreadCount(previousCount);
        toast.error(t('pages.notifications.markAllAsReadError'));
      }
    });
  };

  const visibleNotifications = notifications.slice(0, MAX_VISIBLE);

  return (
    <Popover>
      <PopoverTrigger render={<Button variant='ghost' size='icon' className='relative h-8 w-8' />}>
        <Icons.notification className='h-4 w-4' />
        {unreadCount > 0 && (
          <span className='bg-destructive text-destructive-foreground absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-medium'>
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
        <span className='sr-only'>{t('common.notifications')}</span>
      </PopoverTrigger>
      <PopoverContent align='end' className='w-[calc(100vw-2rem)] p-0 sm:w-[380px]' sideOffset={8}>
        <div className='flex items-center justify-between px-4 pt-3'>
          <Link href='/dashboard/notifications' className='group flex items-center gap-1'>
            <h4 className='text-sm font-semibold group-hover:underline'>
              {t('pages.notifications.title')}
            </h4>
            <Icons.chevronRight className='text-muted-foreground h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5' />
          </Link>
          <div className='flex items-center gap-2'>
            {unreadCount > 0 && (
              <span className='bg-muted text-muted-foreground rounded-full px-2 py-0.5 text-xs'>
                {t('pages.notifications.newCount', { count: unreadCount })}
              </span>
            )}
            {unreadCount > 0 && (
              <Button
                variant='outline'
                size='sm'
                className='h-7 gap-1.5 px-2 text-xs'
                onClick={markAllAsRead}
              >
                <Icons.check className='h-3.5 w-3.5' />
                {t('pages.notifications.markAllAsRead')}
              </Button>
            )}
          </div>
        </div>
        <Separator />
        <ScrollArea className='h-[400px]'>
          {notifications.length === 0 ? (
            <div className='flex flex-col items-center justify-center py-12'>
              <Icons.notification className='text-muted-foreground/40 mb-2 h-8 w-8' />
              <p className='text-muted-foreground text-sm'>{t('pages.notifications.emptyYet')}</p>
            </div>
          ) : (
            <div className='flex flex-col gap-1 p-2'>
              {visibleNotifications.map((notification) => (
                <NotificationCard
                  key={notification.id}
                  id={notification.id}
                  title={notification.title}
                  body={notification.body}
                  status={notification.isRead ? 'read' : 'unread'}
                  createdAt={notification.createdAt}
                  onMarkAsRead={markAsRead}
                />
              ))}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
