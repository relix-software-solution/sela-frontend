"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { getApiErrorMessage } from "@/lib/axios";
import {
  approveAdminExhibition,
  archiveAdminExhibition,
  deleteAdminExhibition,
  getAdminExhibition,
  listAdminExhibitionBooths,
  listAdminExhibitions,
  rejectAdminExhibition,
  type ListAdminExhibitionsParams,
  type RejectAdminExhibitionPayload,
} from "./admin-exhibitions.api";

export const adminExhibitionsQueryKeys = {
  all: ["admin-exhibitions"] as const,

  lists: () => [...adminExhibitionsQueryKeys.all, "list"] as const,
  list: (params: ListAdminExhibitionsParams) =>
    [...adminExhibitionsQueryKeys.lists(), params] as const,

  details: () => [...adminExhibitionsQueryKeys.all, "detail"] as const,
  detail: (exhibitionId: string) =>
    [...adminExhibitionsQueryKeys.details(), exhibitionId] as const,

  booths: () => [...adminExhibitionsQueryKeys.all, "booths"] as const,
  boothList: (
    exhibitionId: string,
    params: { page?: number; limit?: number; sectorId?: string } = {},
  ) => [...adminExhibitionsQueryKeys.booths(), exhibitionId, params] as const,
};

function invalidateAdminExhibitionQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  exhibitionId?: string,
) {
  queryClient.invalidateQueries({
    queryKey: adminExhibitionsQueryKeys.all,
  });

  if (exhibitionId) {
    queryClient.invalidateQueries({
      queryKey: adminExhibitionsQueryKeys.detail(exhibitionId),
    });
  }
}

export function useAdminExhibitionsQuery(
  params: ListAdminExhibitionsParams = {},
) {
  return useQuery({
    queryKey: adminExhibitionsQueryKeys.list(params),
    queryFn: () => listAdminExhibitions(params),
  });
}

export function useAdminExhibitionQuery(exhibitionId?: string | null) {
  return useQuery({
    queryKey: adminExhibitionsQueryKeys.detail(exhibitionId || ""),
    queryFn: () => getAdminExhibition(exhibitionId as string),
    enabled: Boolean(exhibitionId),
  });
}

export function useAdminExhibitionBoothsQuery(
  exhibitionId?: string | null,
  params: { page?: number; limit?: number; sectorId?: string } = {},
) {
  return useQuery({
    queryKey: adminExhibitionsQueryKeys.boothList(exhibitionId || "", params),
    queryFn: () => listAdminExhibitionBooths(exhibitionId as string, params),
    enabled: Boolean(exhibitionId),
  });
}

export function useApproveAdminExhibitionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (exhibitionId: string) => approveAdminExhibition(exhibitionId),

    onSuccess: (_data, exhibitionId) => {
      invalidateAdminExhibitionQueries(queryClient, exhibitionId);
      toast.success("Exhibition approved successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useRejectAdminExhibitionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      exhibitionId,
      payload,
    }: {
      exhibitionId: string;
      payload: RejectAdminExhibitionPayload;
    }) => rejectAdminExhibition(exhibitionId, payload),

    onSuccess: (_data, variables) => {
      invalidateAdminExhibitionQueries(queryClient, variables.exhibitionId);
      toast.success("Exhibition rejected");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useArchiveAdminExhibitionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (exhibitionId: string) => archiveAdminExhibition(exhibitionId),

    onSuccess: (_data, exhibitionId) => {
      invalidateAdminExhibitionQueries(queryClient, exhibitionId);
      toast.success("Exhibition archived");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useDeleteAdminExhibitionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (exhibitionId: string) => deleteAdminExhibition(exhibitionId),

    onSuccess: () => {
      invalidateAdminExhibitionQueries(queryClient);
      toast.success("Exhibition deleted");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}
