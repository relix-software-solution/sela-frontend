export type NotificationType =
  | "BILLBOARD_SUBMITTED"
  | "BOOKING_REQUEST_CREATED"
  | "SYSTEM"
  | string;

export type Notification = {
  id: string;
  title?: string;
  message?: string;
  type?: NotificationType;
  isRead?: boolean;
  readAt?: string | null;
  createdAt?: string;
  updatedAt?: string;

  // مرونة لو الباك بيرجع resource أو metadata
  entityType?: string;
  entityId?: string;
  data?: Record<string, unknown> | null;
};

export type ListNotificationsParams = {
  page?: number;
  limit?: number;
  unreadOnly?: boolean;
};
