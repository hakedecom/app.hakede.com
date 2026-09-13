'use server';

import { auth } from '@clerk/nextjs/server';
import { z } from 'zod';
import { markAllUserNotificationsRead, markUserNotificationRead } from './server';

const notificationIdSchema = z.string().uuid();

async function getCurrentUserId() {
  const { userId } = await auth();
  return userId;
}

export async function markNotificationAsRead(notificationId: string) {
  const parsed = notificationIdSchema.safeParse(notificationId);
  if (!parsed.success) return { success: false };

  try {
    const userId = await getCurrentUserId();
    if (!userId) return { success: false };

    await markUserNotificationRead('', parsed.data);
    return { success: true };
  } catch (error) {
    console.error('Failed to mark notification as read', error);
    return { success: false };
  }
}

export async function markAllNotificationsAsRead() {
  try {
    const userId = await getCurrentUserId();
    if (!userId) return { success: false };

    await markAllUserNotificationsRead('');
    return { success: true };
  } catch (error) {
    console.error('Failed to mark all notifications as read', error);
    return { success: false };
  }
}
