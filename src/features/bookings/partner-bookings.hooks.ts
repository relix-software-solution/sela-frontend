"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/axios";
import type {
  ListPartnerBookingItemsParams,
  RejectBookingItemPayload,
} from "@/types/booking";
import {
  approvePartnerBookingItem,
  getPartnerBookingItem,
  listPartnerBookingItems,
  rejectPartnerBookingItem,
} from "./partner-bookings.api";

export const partnerBookingsQueryKeys = {
  all: ["partner-booking-items"] as const,

  lists: () => [...partnerBookingsQueryKeys.all, "list"] as const,
  list: (params: ListPartnerBookingItemsParams) =>
    [...partnerBookingsQueryKeys.lists(), params] as const,

  details: () => [...partnerBookingsQueryKeys.all, "detail"] as const,
  detail: (bookingItemId: string) =>
    [...partnerBookingsQueryKeys.details(), bookingItemId] as const,
};

export function usePartnerBookingItemsQuery(
  params: ListPartnerBookingItemsParams = {},
) {
  return useQuery({
    queryKey: partnerBookingsQueryKeys.list(params),
    queryFn: () => listPartnerBookingItems(params),
  });
}

export function usePartnerBookingItemQuery(bookingItemId: string) {
  return useQuery({
    queryKey: partnerBookingsQueryKeys.detail(bookingItemId),
    queryFn: () => getPartnerBookingItem(bookingItemId),
    enabled: Boolean(bookingItemId),
  });
}

export function useApprovePartnerBookingItemMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (bookingItemId: string) =>
      approvePartnerBookingItem(bookingItemId),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: partnerBookingsQueryKeys.all,
      });

      toast.success("Booking item approved successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useRejectPartnerBookingItemMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      bookingItemId,
      payload,
    }: {
      bookingItemId: string;
      payload: RejectBookingItemPayload;
    }) => rejectPartnerBookingItem(bookingItemId, payload),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: partnerBookingsQueryKeys.all,
      });

      toast.success("Booking item rejected successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

/**
 * Backward-compatible alias. الصفحات القديمة لازم تتعدل لاحقًا، بس هذا يمنع كسر الاستيرادات مؤقتًا.
 */
export const usePartnerBookingRequestsQuery = usePartnerBookingItemsQuery;
export const usePartnerBookingRequestQuery = usePartnerBookingItemQuery;
