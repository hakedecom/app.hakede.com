import 'server-only';

import { and, count, desc, eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { userNotifications, users } from '@/lib/db/schema';
import type { UserNotification } from './types';

export type { UserNotification } from './types';

export async function getUserNotifications(
  clerkUserId: string,
  limit = 50
): Promise<{ notifications: UserNotification[]; unreadCount: number }> {
  const [notifications, unreadRows] = await Promise.all([
    db
      .select({
        id: userNotifications.id,
        title: userNotifications.title,
        body: userNotifications.body,
        href: userNotifications.href,
        isRead: userNotifications.isRead,
        createdAt: userNotifications.createdAt,
        sendMail: userNotifications.sendMail,
        sentMail: userNotifications.sentMail
      })
      .from(userNotifications)
      .innerJoin(users, eq(users.id, userNotifications.userId))
      .where(eq(users.clerkId, clerkUserId))
      .orderBy(desc(userNotifications.createdAt))
      .limit(limit),
    db
      .select({ unreadCount: count() })
      .from(userNotifications)
      .innerJoin(users, eq(users.id, userNotifications.userId))
      .where(and(eq(users.clerkId, clerkUserId), eq(userNotifications.isRead, false)))
  ]);

  return {
    notifications,
    unreadCount: Number(unreadRows[0]?.unreadCount ?? 0)
  };
}

/** Server-only entry point for trusted system events and future mail workers. */
export async function createSystemNotification(input: {
  userId: string;
  title: string;
  body: string;
  href?: string;
  sendMail?: boolean;
}) {
  const [notification] = await db
    .insert(userNotifications)
    .values({
      userId: input.userId,
      title: input.title,
      body: input.body,
      href: input.href ?? null,
      sendMail: input.sendMail ?? false
    })
    .returning();

  return notification;
}

export async function markUserNotificationRead(userId: string, notificationId: string) {
  await db
    .update(userNotifications)
    .set({ isRead: true, readAt: new Date() })
    .where(and(eq(userNotifications.id, notificationId), eq(userNotifications.userId, userId)));
}

export async function markAllUserNotificationsRead(userId: string) {
  await db
    .update(userNotifications)
    .set({ isRead: true, readAt: new Date() })
    .where(and(eq(userNotifications.userId, userId), eq(userNotifications.isRead, false)));
}
