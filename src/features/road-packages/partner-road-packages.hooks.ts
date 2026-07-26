"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/axios";
import type {
  CreateRoadPackagePayload,
  ListRoadPackagesParams,
  PaginatedRoadPackagesResponse,
  RoadPackage,
  UpdateRoadPackagePayload,
} from "@/types/road-package";
import {
  createPartnerRoadPackage,
  deletePartnerRoadPackage,
  getPartnerRoadPackage,
  listPartnerRoadPackages,
  listPublicRoadPackages,
  submitPartnerRoadPackage,
  updatePartnerRoadPackage,
} from "./partner-road-packages.api";

export const partnerRoadPackagesQueryKeys = {
  all: ["partner-road-packages"] as const,
  lists: () => [...partnerRoadPackagesQueryKeys.all, "list"] as const,
  list: (params: ListRoadPackagesParams) =>
    [...partnerRoadPackagesQueryKeys.lists(), params] as const,
  details: () => [...partnerRoadPackagesQueryKeys.all, "detail"] as const,
  detail: (packageId: string) =>
    [...partnerRoadPackagesQueryKeys.details(), packageId] as const,
};

export const publicRoadPackagesQueryKeys = {
  all: ["public-road-packages"] as const,
  lists: () => [...publicRoadPackagesQueryKeys.all, "list"] as const,
  list: (params: ListRoadPackagesParams) =>
    [...publicRoadPackagesQueryKeys.lists(), params] as const,
};

function invalidateRoadPackageRelatedQueries(
  queryClient: ReturnType<typeof useQueryClient>,
) {
  queryClient.invalidateQueries({
    queryKey: partnerRoadPackagesQueryKeys.all,
  });

  queryClient.invalidateQueries({
    queryKey: publicRoadPackagesQueryKeys.all,
  });

  queryClient.invalidateQueries({
    queryKey: ["partner-billboards"],
  });

  queryClient.invalidateQueries({
    queryKey: ["billboards"],
  });
}

/* Partner */

export function usePartnerRoadPackagesQuery(
  params: ListRoadPackagesParams = {},
) {
  return useQuery<PaginatedRoadPackagesResponse>({
    queryKey: partnerRoadPackagesQueryKeys.list(params),
    queryFn: () => listPartnerRoadPackages(params),
  });
}

export function usePartnerRoadPackageQuery(packageId: string) {
  return useQuery<RoadPackage>({
    queryKey: partnerRoadPackagesQueryKeys.detail(packageId),
    queryFn: () => getPartnerRoadPackage(packageId),
    enabled: Boolean(packageId),
  });
}

export function useCreatePartnerRoadPackageMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateRoadPackagePayload) =>
      createPartnerRoadPackage(payload),

    onSuccess: () => {
      invalidateRoadPackageRelatedQueries(queryClient);
      toast.success("Road package created successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useUpdatePartnerRoadPackageMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      packageId,
      payload,
    }: {
      packageId: string;
      payload: UpdateRoadPackagePayload;
    }) => updatePartnerRoadPackage(packageId, payload),

    onSuccess: () => {
      invalidateRoadPackageRelatedQueries(queryClient);
      toast.success("Road package updated successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useSubmitPartnerRoadPackageMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (packageId: string) => submitPartnerRoadPackage(packageId),

    onSuccess: () => {
      invalidateRoadPackageRelatedQueries(queryClient);
      toast.success("Road package submitted for approval");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useDeletePartnerRoadPackageMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (packageId: string) => deletePartnerRoadPackage(packageId),

    onSuccess: () => {
      invalidateRoadPackageRelatedQueries(queryClient);
      toast.success("Road package deleted successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

/* Public */

export function usePublicRoadPackagesQuery(
  params: ListRoadPackagesParams = {},
) {
  return useQuery<PaginatedRoadPackagesResponse>({
    queryKey: publicRoadPackagesQueryKeys.list(params),
    queryFn: () => listPublicRoadPackages(params),
  });
}
