"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/axios";
import type { ListNotificationsParams } from "@/types/notification";
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "./notifications.api";

export const notificationsQueryKeys = {
  all: ["notifications"] as const,

  lists: () => [...notificationsQueryKeys.all, "list"] as const,
  list: (params: ListNotificationsParams) =>
    [...notificationsQueryKeys.lists(), params] as const,
};

export function useNotificationsQuery(params: ListNotificationsParams = {}) {
  return useQuery({
    queryKey: notificationsQueryKeys.list(params),
    queryFn: () => listNotifications(params),
  });
}

export function useMarkNotificationReadMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (notificationId: string) =>
      markNotificationRead(notificationId),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: notificationsQueryKeys.all,
      });

      toast.success("Notification marked as read");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useMarkAllNotificationsReadMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: markAllNotificationsRead,

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: notificationsQueryKeys.all,
      });

      toast.success("All notifications marked as read");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}
