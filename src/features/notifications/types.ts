export type UserNotification = {
  id: string;
  title: string;
  body: string;
  href: string | null;
  isRead: boolean;
  // Internal API serializes timestamps as RFC3339 JSON strings.
  createdAt: string;
  sendMail: boolean;
  sentMail: boolean;
};
