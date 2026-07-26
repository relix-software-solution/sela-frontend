"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/axios";
import type {
  CreateCustomerBookingMultipartPayload,
  CreateCustomerBookingPayload,
  ListCustomerBookingsParams,
  UploadInstallationUnitCreativePayload,
} from "@/types/booking";
import {
  cancelCustomerBooking,
  createCustomerBooking,
  createCustomerBookingMultipart,
  createCustomerBookingRequest,
  getCustomerBooking,
  getCustomerBookingState,
  listCustomerBookings,
  uploadCustomerInstallationUnitCreativeFromBooking,
  type CreateCustomerBookingRequestPayload,
} from "./customer-bookings.api";

export const customerBookingsQueryKeys = {
  all: ["customer-bookings"] as const,
  lists: () => [...customerBookingsQueryKeys.all, "list"] as const,
  list: (params: ListCustomerBookingsParams) =>
    [...customerBookingsQueryKeys.lists(), params] as const,
  details: () => [...customerBookingsQueryKeys.all, "detail"] as const,
  detail: (bookingRequestId: string) =>
    [...customerBookingsQueryKeys.details(), bookingRequestId] as const,
  states: () => [...customerBookingsQueryKeys.all, "state"] as const,
  state: (bookingRequestId: string) =>
    [...customerBookingsQueryKeys.states(), bookingRequestId] as const,
};

export function useCustomerBookingsQuery(
  params: ListCustomerBookingsParams = {},
) {
  return useQuery({
    queryKey: customerBookingsQueryKeys.list(params),
    queryFn: () => listCustomerBookings(params),
  });
}

export function useCustomerBookingQuery(bookingRequestId: string) {
  return useQuery({
    queryKey: customerBookingsQueryKeys.detail(bookingRequestId),
    queryFn: () => getCustomerBooking(bookingRequestId),
    enabled: Boolean(bookingRequestId),
  });
}

export function useCustomerBookingStateQuery(bookingRequestId: string) {
  return useQuery({
    queryKey: customerBookingsQueryKeys.state(bookingRequestId),
    queryFn: () => getCustomerBookingState(bookingRequestId),
    enabled: Boolean(bookingRequestId),
    refetchOnWindowFocus: true,
  });
}

export function useUploadCustomerInstallationUnitCreativeFromBookingMutation(
  bookingRequestId?: string,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UploadInstallationUnitCreativePayload) =>
      uploadCustomerInstallationUnitCreativeFromBooking(payload),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: customerBookingsQueryKeys.all,
      });

      queryClient.invalidateQueries({
        queryKey: customerBookingsQueryKeys.states(),
      });

      if (bookingRequestId) {
        queryClient.invalidateQueries({
          queryKey: customerBookingsQueryKeys.state(bookingRequestId),
        });
      }

      toast.success("Creative updated successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useCreateCustomerBookingMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateCustomerBookingPayload) =>
      createCustomerBooking(payload),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: customerBookingsQueryKeys.all,
      });

      toast.success("Booking request submitted successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useCreateCustomerBookingMultipartMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateCustomerBookingMultipartPayload) =>
      createCustomerBookingMultipart(payload),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: customerBookingsQueryKeys.all,
      });

      toast.success("Booking request submitted successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

/**
 * Backward-compatible old hook.
 */
export function useCreateCustomerBookingRequestMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      billboardId,
      payload,
    }: {
      billboardId: string;
      payload: CreateCustomerBookingRequestPayload;
    }) => createCustomerBookingRequest(billboardId, payload),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: customerBookingsQueryKeys.all,
      });

      toast.success("Booking request submitted successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useCancelCustomerBookingMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (bookingRequestId: string) =>
      cancelCustomerBooking(bookingRequestId),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: customerBookingsQueryKeys.all,
      });

      queryClient.invalidateQueries({
        queryKey: customerBookingsQueryKeys.states(),
      });

      toast.success("Booking request cancelled successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}
