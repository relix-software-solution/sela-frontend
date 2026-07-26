"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/axios";
import type {
  ListAdminBillboardsParams,
  RejectBillboardPayload,
} from "@/types/billboard";
import {
  approveBillboard,
  archiveBillboard,
  getAdminBillboard,
  listAdminBillboardMedia,
  listAdminBillboards,
  rejectBillboard,
} from "./admin-billboards.api";

export const adminBillboardsQueryKeys = {
  all: ["admin-billboards"] as const,

  lists: () => [...adminBillboardsQueryKeys.all, "list"] as const,
  list: (params: ListAdminBillboardsParams) =>
    [...adminBillboardsQueryKeys.lists(), params] as const,

  details: () => [...adminBillboardsQueryKeys.all, "detail"] as const,
  detail: (billboardId: string) =>
    [...adminBillboardsQueryKeys.details(), billboardId] as const,

  media: (billboardId: string) =>
    [...adminBillboardsQueryKeys.detail(billboardId), "media"] as const,
};

export function useAdminBillboardsQuery(
  params: ListAdminBillboardsParams = {},
) {
  return useQuery({
    queryKey: adminBillboardsQueryKeys.list(params),
    queryFn: () => listAdminBillboards(params),
  });
}

export function useAdminBillboardQuery(billboardId: string) {
  return useQuery({
    queryKey: adminBillboardsQueryKeys.detail(billboardId),
    queryFn: () => getAdminBillboard(billboardId),
    enabled: Boolean(billboardId),
  });
}

export function useAdminBillboardMediaQuery(billboardId: string) {
  return useQuery({
    queryKey: adminBillboardsQueryKeys.media(billboardId),
    queryFn: () => listAdminBillboardMedia(billboardId),
    enabled: Boolean(billboardId),
  });
}

export function useApproveBillboardMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (billboardId: string) => approveBillboard(billboardId),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: adminBillboardsQueryKeys.all,
      });

      toast.success("Billboard approved successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useRejectBillboardMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      billboardId,
      payload,
    }: {
      billboardId: string;
      payload: RejectBillboardPayload;
    }) => rejectBillboard(billboardId, payload),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: adminBillboardsQueryKeys.all,
      });

      toast.success("Billboard rejected successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useArchiveBillboardMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (billboardId: string) => archiveBillboard(billboardId),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: adminBillboardsQueryKeys.all,
      });

      toast.success("Billboard archived successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}
