"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { getApiErrorMessage } from "@/lib/axios";
import type {
  CreateExhibitionBookingPayload,
  ListAdminExhibitionBookingsParams,
  ListCustomerExhibitionBookingsParams,
  ListPartnerExhibitionBookingItemsParams,
  RejectExhibitionBookingItemPayload,
  SetExhibitionBookingItemSetupQuotePayload,
} from "@/types/exhibition-booking";

import {
  acceptCustomerExhibitionSetupQuote,
  approvePartnerExhibitionBookingItem,
  cancelCustomerExhibitionBooking,
  createCustomerExhibitionBooking,
  getAdminExhibitionBooking,
  getCustomerExhibitionBooking,
  getPartnerExhibitionBookingItem,
  listAdminExhibitionBookings,
  listCustomerExhibitionBookings,
  listPartnerExhibitionBookingItems,
  rejectCustomerExhibitionSetupQuote,
  rejectPartnerExhibitionBookingItem,
  setPartnerExhibitionBookingItemSetupQuote,
} from "./exhibition-bookings.api";

export const exhibitionBookingsQueryKeys = {
  all: ["exhibition-bookings"] as const,
  customer: () => [...exhibitionBookingsQueryKeys.all, "customer"] as const,
  customerLists: () =>
    [...exhibitionBookingsQueryKeys.customer(), "list"] as const,
  customerList: (params: ListCustomerExhibitionBookingsParams = {}) =>
    [...exhibitionBookingsQueryKeys.customerLists(), params] as const,
  customerDetails: () =>
    [...exhibitionBookingsQueryKeys.customer(), "detail"] as const,
  customerDetail: (bookingId: string) =>
    [...exhibitionBookingsQueryKeys.customerDetails(), bookingId] as const,
  partner: () => [...exhibitionBookingsQueryKeys.all, "partner"] as const,
  partnerItemsRoot: () =>
    [...exhibitionBookingsQueryKeys.partner(), "items"] as const,
  partnerItems: (params: ListPartnerExhibitionBookingItemsParams = {}) =>
    [...exhibitionBookingsQueryKeys.partnerItemsRoot(), params] as const,
  partnerItemDetails: () =>
    [...exhibitionBookingsQueryKeys.partner(), "item"] as const,
  partnerItemDetail: (itemId: string) =>
    [...exhibitionBookingsQueryKeys.partnerItemDetails(), itemId] as const,
  admin: () => [...exhibitionBookingsQueryKeys.all, "admin"] as const,
  adminLists: () => [...exhibitionBookingsQueryKeys.admin(), "list"] as const,
  adminList: (params: ListAdminExhibitionBookingsParams = {}) =>
    [...exhibitionBookingsQueryKeys.adminLists(), params] as const,
  adminDetails: () =>
    [...exhibitionBookingsQueryKeys.admin(), "detail"] as const,
  adminDetail: (bookingId: string) =>
    [...exhibitionBookingsQueryKeys.adminDetails(), bookingId] as const,
};

/* ---------------- Customer ---------------- */

export function useCreateCustomerExhibitionBookingMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      exhibitionId,
      payload,
    }: {
      exhibitionId: string;
      payload: CreateExhibitionBookingPayload;
    }) => createCustomerExhibitionBooking({ exhibitionId, payload }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: exhibitionBookingsQueryKeys.customer(),
      });
      toast.success("Booking request sent successfully");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useCustomerExhibitionBookingsQuery(
  params: ListCustomerExhibitionBookingsParams = {},
) {
  return useQuery({
    queryKey: exhibitionBookingsQueryKeys.customerList(params),
    queryFn: () => listCustomerExhibitionBookings(params),
  });
}

export function useCustomerExhibitionBookingQuery(bookingId: string) {
  return useQuery({
    queryKey: exhibitionBookingsQueryKeys.customerDetail(bookingId),
    queryFn: () => getCustomerExhibitionBooking(bookingId),
    enabled: Boolean(bookingId),
  });
}

export function useCancelCustomerExhibitionBookingMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (bookingId: string) =>
      cancelCustomerExhibitionBooking(bookingId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: exhibitionBookingsQueryKeys.customer(),
      });
      toast.success("Booking cancelled successfully");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useAcceptCustomerExhibitionSetupQuoteMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (itemId: string) => acceptCustomerExhibitionSetupQuote(itemId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: exhibitionBookingsQueryKeys.customer(),
      });
      toast.success("Setup quote accepted");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useRejectCustomerExhibitionSetupQuoteMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (itemId: string) => rejectCustomerExhibitionSetupQuote(itemId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: exhibitionBookingsQueryKeys.customer(),
      });
      toast.success("Setup quote rejected");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

/* ---------------- Partner ---------------- */

export function usePartnerExhibitionBookingItemsQuery(
  params: ListPartnerExhibitionBookingItemsParams = {},
) {
  return useQuery({
    queryKey: exhibitionBookingsQueryKeys.partnerItems(params),
    queryFn: () => listPartnerExhibitionBookingItems(params),
  });
}

export function usePartnerExhibitionBookingItemQuery(itemId: string) {
  return useQuery({
    queryKey: exhibitionBookingsQueryKeys.partnerItemDetail(itemId),
    queryFn: () => getPartnerExhibitionBookingItem(itemId),
    enabled: Boolean(itemId),
  });
}

export function useSetPartnerExhibitionBookingItemSetupQuoteMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      itemId,
      payload,
    }: {
      itemId: string;
      payload: SetExhibitionBookingItemSetupQuotePayload;
    }) => setPartnerExhibitionBookingItemSetupQuote({ itemId, payload }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: exhibitionBookingsQueryKeys.partner(),
      });
      toast.success("Setup quote sent to customer");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useApprovePartnerExhibitionBookingItemMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (itemId: string) => approvePartnerExhibitionBookingItem(itemId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: exhibitionBookingsQueryKeys.partner(),
      });
      toast.success("Booking item approved");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useRejectPartnerExhibitionBookingItemMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      itemId,
      payload,
    }: {
      itemId: string;
      payload: RejectExhibitionBookingItemPayload;
    }) => rejectPartnerExhibitionBookingItem({ itemId, payload }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: exhibitionBookingsQueryKeys.partner(),
      });
      toast.success("Booking item rejected");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

/* ---------------- Admin ---------------- */

export function useAdminExhibitionBookingsQuery(
  params: ListAdminExhibitionBookingsParams = {},
) {
  return useQuery({
    queryKey: exhibitionBookingsQueryKeys.adminList(params),
    queryFn: () => listAdminExhibitionBookings(params),
  });
}

export function useAdminExhibitionBookingQuery(bookingId: string) {
  return useQuery({
    queryKey: exhibitionBookingsQueryKeys.adminDetail(bookingId),
    queryFn: () => getAdminExhibitionBooking(bookingId),
    enabled: Boolean(bookingId),
  });
}
