"use client";

import { useQuery } from "@tanstack/react-query";
import type { ListAdminBookingRequestsParams } from "@/types/booking";
import {
  getAdminBookingRequest,
  listAdminBookingRequests,
} from "./admin-bookings.api";

export const adminBookingsQueryKeys = {
  all: ["admin-bookings"] as const,

  lists: () => [...adminBookingsQueryKeys.all, "list"] as const,
  list: (params: ListAdminBookingRequestsParams) =>
    [...adminBookingsQueryKeys.lists(), params] as const,

  details: () => [...adminBookingsQueryKeys.all, "detail"] as const,
  detail: (bookingRequestId: string) =>
    [...adminBookingsQueryKeys.details(), bookingRequestId] as const,
};

export function useAdminBookingRequestsQuery(
  params: ListAdminBookingRequestsParams = {},
) {
  return useQuery({
    queryKey: adminBookingsQueryKeys.list(params),
    queryFn: () => listAdminBookingRequests(params),
  });
}

export function useAdminBookingRequestQuery(bookingRequestId: string) {
  return useQuery({
    queryKey: adminBookingsQueryKeys.detail(bookingRequestId),
    queryFn: () => getAdminBookingRequest(bookingRequestId),
    enabled: Boolean(bookingRequestId),
  });
}

/**
 * Deprecated: السوبر أدمن لم يعد يغير حالة الحجز بالفلو الجديد.
 * خليته يرمي خطأ واضح إذا في صفحة قديمة لسه عم تستخدمه.
 */
export function useUpdateBookingStatusMutation() {
  throw new Error(
    "useUpdateBookingStatusMutation is deprecated. Admin bookings are view-only in the new multi-item booking workflow.",
  );
}
