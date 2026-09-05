export type NotificationType = "employee_request.created" | string;

export interface AdminNotification {
  _id: string;
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
  requiredPermission?: string;
  recipientUserIds?: string[];
  entityType?: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
  readAt: string | null;
}

export interface NotificationListPayload {
  notifications: AdminNotification[];
  unreadCount: number;
}
