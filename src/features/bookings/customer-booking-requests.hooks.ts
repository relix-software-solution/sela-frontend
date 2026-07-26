"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/axios";
import type { ListCustomerBookingRequestsParams } from "./customer-booking-requests.api";
import {
  cancelCustomerBookingRequest,
  getCustomerBookingRequest,
  listCustomerBookingRequests,
} from "./customer-booking-requests.api";

export const customerBookingRequestsQueryKeys = {
  all: ["customer-booking-requests"] as const,

  lists: () => [...customerBookingRequestsQueryKeys.all, "list"] as const,

  list: (params: ListCustomerBookingRequestsParams) =>
    [...customerBookingRequestsQueryKeys.lists(), params] as const,

  details: () => [...customerBookingRequestsQueryKeys.all, "detail"] as const,

  detail: (bookingRequestId: string) =>
    [...customerBookingRequestsQueryKeys.details(), bookingRequestId] as const,
};

export function useCustomerBookingRequestsQuery(
  params: ListCustomerBookingRequestsParams = {},
) {
  return useQuery({
    queryKey: customerBookingRequestsQueryKeys.list(params),
    queryFn: () => listCustomerBookingRequests(params),
  });
}

export function useCustomerBookingRequestQuery(bookingRequestId: string) {
  return useQuery({
    queryKey: customerBookingRequestsQueryKeys.detail(bookingRequestId),
    queryFn: () => getCustomerBookingRequest(bookingRequestId),
    enabled: Boolean(bookingRequestId),
  });
}

export function useCancelCustomerBookingRequestMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (bookingRequestId: string) =>
      cancelCustomerBookingRequest(bookingRequestId),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: customerBookingRequestsQueryKeys.all,
      });

      toast.success("Booking request cancelled");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}
