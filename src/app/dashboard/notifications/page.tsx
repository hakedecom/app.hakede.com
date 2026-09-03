import NotificationsPage from '@/features/notifications/components/notifications-page';
import { getUserNotifications } from '@/features/notifications/server';
import type { UserNotification } from '@/features/notifications/types';
import { auth } from '@clerk/nextjs/server';
import type { Metadata } from 'next';

export async function generateMetadata(): Promise<Metadata> {
  return { title: 'Hakede' };
}

export default async function Page() {
  const { userId } = await auth();
  let notificationState: { notifications: UserNotification[]; unreadCount: number } = {
    notifications: [],
    unreadCount: 0
  };

  if (userId) {
    try {
      notificationState = await getUserNotifications(userId);
    } catch (error) {
      console.error('Failed to load user notifications', error);
    }
  }

  return (
    <NotificationsPage
      initialNotifications={notificationState.notifications}
      initialUnreadCount={notificationState.unreadCount}
    />
  );
}
