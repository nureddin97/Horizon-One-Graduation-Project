export interface AppNotification {
  id: number;
  recipientUserId: number;
  title: string;
  message: string;
  type: string;
  relatedEntityType?: string | null;
  relatedEntityId?: number | null;
  isRead: boolean;
  createdAt: string;
  actorUserId?: number | null;
}
