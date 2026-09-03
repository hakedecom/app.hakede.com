export type UserNotification = {
  id: string;
  title: string;
  body: string;
  href: string | null;
  isRead: boolean;
  createdAt: Date;
  sendMail: boolean;
  sentMail: boolean;
};
