import 'server-only';

import { internalApiRequest } from '@/lib/internal-api';
import type { UserNotification } from './types';

export type { UserNotification } from './types';

export async function getUserNotifications(
  clerkUserId: string,
  limit = 50
): Promise<{ notifications: UserNotification[]; unreadCount: number }> {
  const response = await internalApiRequest(
    `/notifications?limit=${Math.min(Math.max(limit, 1), 100)}`
  );
  if (!response.ok) throw new Error(`Could not load notifications (HTTP ${response.status})`);
  return (await response.json()) as { notifications: UserNotification[]; unreadCount: number };
}

/** Server-only entry point for trusted system events and future mail workers. */
export async function createSystemNotification(input: {
  userId: string;
  title: string;
  body: string;
  href?: string;
  sendMail?: boolean;
}) {
  const response = await internalApiRequest('/notifications/system', {
    method: 'POST',
    body: JSON.stringify({
      title: input.title,
      body: input.body,
      href: input.href ?? null,
      sendMail: input.sendMail ?? false
    })
  });
  if (!response.ok) throw new Error(`Could not create notification (HTTP ${response.status})`);
  return response.json();
}

export async function markUserNotificationRead(userId: string, notificationId: string) {
  const response = await internalApiRequest(`/notifications/${notificationId}/read`, {
    method: 'PATCH'
  });
  if (!response.ok) throw new Error(`Could not update notification (HTTP ${response.status})`);
}

export async function markAllUserNotificationsRead(userId: string) {
  const response = await internalApiRequest('/notifications/read-all', { method: 'POST' });
  if (!response.ok) throw new Error(`Could not update notifications (HTTP ${response.status})`);
}
