"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/axios";
import type {
  AddBillboardMediaPayload,
  CreateBillboardPayload,
  ListPartnerBillboardsParams,
  UpdateBillboardMediaPayload,
  UpdateBillboardPayload,
} from "@/types/billboard";
import {
  addPartnerBillboardMedia,
  createPartnerBillboard,
  deletePartnerBillboard,
  deletePartnerBillboardMedia,
  getPartnerBillboard,
  listPartnerBillboardMedia,
  listPartnerBillboards,
  submitPartnerBillboard,
  updatePartnerBillboard,
  updatePartnerBillboardMedia,
  uploadPartnerBillboardMedia,
} from "./partner-billboards.api";

export const partnerBillboardsQueryKeys = {
  all: ["partner-billboards"] as const,

  lists: () => [...partnerBillboardsQueryKeys.all, "list"] as const,
  list: (params: ListPartnerBillboardsParams) =>
    [...partnerBillboardsQueryKeys.lists(), params] as const,

  details: () => [...partnerBillboardsQueryKeys.all, "detail"] as const,
  detail: (billboardId: string) =>
    [...partnerBillboardsQueryKeys.details(), billboardId] as const,

  media: (billboardId: string) =>
    [...partnerBillboardsQueryKeys.detail(billboardId), "media"] as const,
};

export function usePartnerBillboardsQuery(
  params: ListPartnerBillboardsParams = {},
) {
  return useQuery({
    queryKey: partnerBillboardsQueryKeys.list(params),
    queryFn: () => listPartnerBillboards(params),
  });
}

export function usePartnerBillboardQuery(billboardId: string) {
  return useQuery({
    queryKey: partnerBillboardsQueryKeys.detail(billboardId),
    queryFn: () => getPartnerBillboard(billboardId),
    enabled: Boolean(billboardId),
  });
}

export function usePartnerBillboardMediaQuery(billboardId: string) {
  return useQuery({
    queryKey: partnerBillboardsQueryKeys.media(billboardId),
    queryFn: () => listPartnerBillboardMedia(billboardId),
    enabled: Boolean(billboardId),
  });
}

export function useCreatePartnerBillboardMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateBillboardPayload) =>
      createPartnerBillboard(payload),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: partnerBillboardsQueryKeys.all,
      });

      toast.success("Billboard created successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useUpdatePartnerBillboardMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      billboardId,
      payload,
    }: {
      billboardId: string;
      payload: UpdateBillboardPayload;
    }) => updatePartnerBillboard(billboardId, payload),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: partnerBillboardsQueryKeys.all,
      });

      toast.success("Billboard updated successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useSubmitPartnerBillboardMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (billboardId: string) => submitPartnerBillboard(billboardId),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: partnerBillboardsQueryKeys.all,
      });

      toast.success("Billboard submitted for approval");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useDeletePartnerBillboardMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (billboardId: string) => deletePartnerBillboard(billboardId),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: partnerBillboardsQueryKeys.all,
      });

      toast.success("Billboard deleted successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useAddPartnerBillboardMediaMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      billboardId,
      payload,
    }: {
      billboardId: string;
      payload: AddBillboardMediaPayload;
    }) => addPartnerBillboardMedia(billboardId, payload),

    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: partnerBillboardsQueryKeys.all,
      });

      queryClient.invalidateQueries({
        queryKey: partnerBillboardsQueryKeys.media(variables.billboardId),
      });

      toast.success("Media added successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useUploadPartnerBillboardMediaMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      billboardId,
      payload,
    }: {
      billboardId: string;
      payload: {
        file: File;
        isMain?: boolean;
        sortOrder?: number;
      };
    }) => uploadPartnerBillboardMedia(billboardId, payload),

    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: partnerBillboardsQueryKeys.all,
      });

      queryClient.invalidateQueries({
        queryKey: partnerBillboardsQueryKeys.media(variables.billboardId),
      });

      toast.success("Media uploaded successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useUpdatePartnerBillboardMediaMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      billboardId,
      mediaId,
      payload,
    }: {
      billboardId: string;
      mediaId: string;
      payload: UpdateBillboardMediaPayload;
    }) => updatePartnerBillboardMedia(billboardId, mediaId, payload),

    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: partnerBillboardsQueryKeys.all,
      });

      queryClient.invalidateQueries({
        queryKey: partnerBillboardsQueryKeys.media(variables.billboardId),
      });

      toast.success("Media updated successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useDeletePartnerBillboardMediaMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      billboardId,
      mediaId,
    }: {
      billboardId: string;
      mediaId: string;
    }) => deletePartnerBillboardMedia(billboardId, mediaId),

    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: partnerBillboardsQueryKeys.all,
      });

      queryClient.invalidateQueries({
        queryKey: partnerBillboardsQueryKeys.media(variables.billboardId),
      });

      toast.success("Media deleted successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}
