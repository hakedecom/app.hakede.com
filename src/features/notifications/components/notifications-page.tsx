'use client';

import { startTransition, useEffect, useState } from 'react';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { NotificationCard } from '@/components/ui/notification-card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useI18n } from '@/i18n/provider';
import { toast } from 'sonner';
import { markAllNotificationsAsRead, markNotificationAsRead } from '../actions';
import type { UserNotification } from '../types';

type NotificationsPageProps = {
  initialNotifications: UserNotification[];
  initialUnreadCount: number;
};

export default function NotificationsPage({
  initialNotifications,
  initialUnreadCount
}: NotificationsPageProps) {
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

  const unreadNotifications = notifications.filter((notification) => !notification.isRead);
  const readNotifications = notifications.filter((notification) => notification.isRead);

  const renderList = (items: UserNotification[]) => {
    if (items.length === 0) {
      return (
        <div className='flex flex-col items-center justify-center py-16'>
          <Icons.notification className='text-muted-foreground/40 mb-3 h-10 w-10' />
          <p className='text-muted-foreground text-sm'>{t('pages.notifications.empty')}</p>
        </div>
      );
    }

    return (
      <div className='flex flex-col gap-2'>
        {items.map((notification) => (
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
    );
  };

  return (
    <PageContainer
      pageTitle={t('pages.notifications.title')}
      pageDescription={t('pages.notifications.description')}
      pageHeaderAction={
        unreadCount > 0 ? (
          <Button variant='outline' size='sm' onClick={markAllAsRead}>
            {t('pages.notifications.markAllAsRead')}
          </Button>
        ) : undefined
      }
    >
      <Tabs defaultValue='all'>
        <TabsList>
          <TabsTrigger value='all'>
            {t('common.all')} ({notifications.length})
          </TabsTrigger>
          <TabsTrigger value='unread'>
            {t('common.unread')} ({unreadNotifications.length})
          </TabsTrigger>
          <TabsTrigger value='read'>
            {t('common.read')} ({readNotifications.length})
          </TabsTrigger>
        </TabsList>
        <TabsContent value='all' className='mt-4'>
          {renderList(notifications)}
        </TabsContent>
        <TabsContent value='unread' className='mt-4'>
          {renderList(unreadNotifications)}
        </TabsContent>
        <TabsContent value='read' className='mt-4'>
          {renderList(readNotifications)}
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}
