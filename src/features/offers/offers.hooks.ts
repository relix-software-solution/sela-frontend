"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/axios";
import type {
  CreateOfferPayload,
  ListOffersParams,
  RejectOfferPayload,
  UpdateOfferPayload,
} from "@/types/offer";
import {
  approveAdminOffer,
  archiveAdminOffer,
  createPartnerOffer,
  deletePartnerOffer,
  getAdminOffer,
  getPartnerOffer,
  getPublicOffer,
  listAdminOffers,
  listPartnerOffers,
  listPublicOffers,
  rejectAdminOffer,
  submitPartnerOffer,
  updatePartnerOffer,
} from "./offers.api";

export const offersQueryKeys = {
  all: ["offers"] as const,

  partner: () => [...offersQueryKeys.all, "partner"] as const,
  partnerList: (params: ListOffersParams) =>
    [...offersQueryKeys.partner(), "list", params] as const,
  partnerDetail: (offerId: string) =>
    [...offersQueryKeys.partner(), "detail", offerId] as const,

  admin: () => [...offersQueryKeys.all, "admin"] as const,
  adminList: (params: ListOffersParams) =>
    [...offersQueryKeys.admin(), "list", params] as const,
  adminDetail: (offerId: string) =>
    [...offersQueryKeys.admin(), "detail", offerId] as const,

  public: () => [...offersQueryKeys.all, "public"] as const,
  publicList: (params: ListOffersParams) =>
    [...offersQueryKeys.public(), "list", params] as const,
  publicDetail: (offerId: string) =>
    [...offersQueryKeys.public(), "detail", offerId] as const,
};

/* Partner */

export function usePartnerOffersQuery(params: ListOffersParams = {}) {
  return useQuery({
    queryKey: offersQueryKeys.partnerList(params),
    queryFn: () => listPartnerOffers(params),
  });
}

export function usePartnerOfferQuery(offerId: string) {
  return useQuery({
    queryKey: offersQueryKeys.partnerDetail(offerId),
    queryFn: () => getPartnerOffer(offerId),
    enabled: Boolean(offerId),
  });
}

export function useCreatePartnerOfferMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateOfferPayload) => createPartnerOffer(payload),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: offersQueryKeys.partner() });
      toast.success("Offer created successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useUpdatePartnerOfferMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      offerId,
      payload,
    }: {
      offerId: string;
      payload: UpdateOfferPayload;
    }) => updatePartnerOffer(offerId, payload),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: offersQueryKeys.partner() });
      toast.success("Offer updated successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useSubmitPartnerOfferMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (offerId: string) => submitPartnerOffer(offerId),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: offersQueryKeys.partner() });
      queryClient.invalidateQueries({ queryKey: offersQueryKeys.admin() });
      toast.success("Offer submitted for approval");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useDeletePartnerOfferMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (offerId: string) => deletePartnerOffer(offerId),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: offersQueryKeys.partner() });
      toast.success("Offer deleted successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

/* Admin */

export function useAdminOffersQuery(params: ListOffersParams = {}) {
  return useQuery({
    queryKey: offersQueryKeys.adminList(params),
    queryFn: () => listAdminOffers(params),
  });
}

export function useAdminOfferQuery(offerId: string) {
  return useQuery({
    queryKey: offersQueryKeys.adminDetail(offerId),
    queryFn: () => getAdminOffer(offerId),
    enabled: Boolean(offerId),
  });
}

export function useApproveAdminOfferMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (offerId: string) => approveAdminOffer(offerId),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: offersQueryKeys.admin() });
      queryClient.invalidateQueries({ queryKey: offersQueryKeys.public() });
      toast.success("Offer approved successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useRejectAdminOfferMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      offerId,
      payload,
    }: {
      offerId: string;
      payload: RejectOfferPayload;
    }) => rejectAdminOffer(offerId, payload),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: offersQueryKeys.admin() });
      toast.success("Offer rejected successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useArchiveAdminOfferMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (offerId: string) => archiveAdminOffer(offerId),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: offersQueryKeys.admin() });
      queryClient.invalidateQueries({ queryKey: offersQueryKeys.public() });
      toast.success("Offer archived successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

/* Public */

export function usePublicOffersQuery(params: ListOffersParams = {}) {
  return useQuery({
    queryKey: offersQueryKeys.publicList(params),
    queryFn: () => listPublicOffers(params),
  });
}

export function usePublicOfferQuery(offerId: string) {
  return useQuery({
    queryKey: offersQueryKeys.publicDetail(offerId),
    queryFn: () => getPublicOffer(offerId),
    enabled: Boolean(offerId),
  });
}
