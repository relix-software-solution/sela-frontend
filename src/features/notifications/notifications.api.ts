import { api, unwrapApiData } from "@/lib/axios";
import type { PaginatedResponse } from "@/types/api";
import type {
  ListNotificationsParams,
  Notification,
} from "@/types/notification";

export async function listNotifications(params: ListNotificationsParams = {}) {
  const response = await api.get<
    | PaginatedResponse<Notification>
    | Notification[]
    | { data: PaginatedResponse<Notification> | Notification[] }
  >("/notifications", {
    params: {
      page: params.page ?? 1,
      limit: params.limit ?? 20,
      unreadOnly: params.unreadOnly || undefined,
    },
  });

  const data = unwrapApiData<PaginatedResponse<Notification> | Notification[]>(
    response,
  );

  if (Array.isArray(data)) {
    return {
      data,
      meta: {
        page: params.page ?? 1,
        limit: params.limit ?? 20,
        total: data.length,
        totalPages: 1,
      },
    };
  }

  return data;
}

export async function markNotificationRead(notificationId: string) {
  const response = await api.patch<Notification | { data: Notification }>(
    `/notifications/${notificationId}/read`,
  );

  return unwrapApiData<Notification>(response);
}

export async function markAllNotificationsRead() {
  const response = await api.patch("/notifications/read-all");
  return response.data;
}
