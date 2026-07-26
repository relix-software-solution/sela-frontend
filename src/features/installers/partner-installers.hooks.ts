"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { getApiErrorMessage } from "@/lib/axios";
import type {
  CreateInstallerPayload,
  ListInstallersParams,
  UpdateInstallerPayload,
} from "@/types/user";
import {
  createPartnerInstaller,
  deletePartnerInstaller,
  getPartnerInstaller,
  listPartnerInstallers,
  updatePartnerInstaller,
} from "./partner-installers.api";

export const partnerInstallersQueryKeys = {
  all: ["partner-installers"] as const,
  lists: () => [...partnerInstallersQueryKeys.all, "list"] as const,
  list: (params: ListInstallersParams) =>
    [...partnerInstallersQueryKeys.lists(), params] as const,
  details: () => [...partnerInstallersQueryKeys.all, "detail"] as const,
  detail: (installerUserId: string) =>
    [...partnerInstallersQueryKeys.details(), installerUserId] as const,
};

export function usePartnerInstallersQuery(params: ListInstallersParams = {}) {
  return useQuery({
    queryKey: partnerInstallersQueryKeys.list(params),
    queryFn: () => listPartnerInstallers(params),
  });
}

export function usePartnerInstallerQuery(installerUserId: string) {
  return useQuery({
    queryKey: partnerInstallersQueryKeys.detail(installerUserId),
    queryFn: () => getPartnerInstaller(installerUserId),
    enabled: Boolean(installerUserId),
  });
}

export function useCreatePartnerInstallerMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateInstallerPayload) =>
      createPartnerInstaller(payload),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: partnerInstallersQueryKeys.all,
      });

      toast.success("Installer account created successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useUpdatePartnerInstallerMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      installerUserId,
      payload,
    }: {
      installerUserId: string;
      payload: UpdateInstallerPayload;
    }) => updatePartnerInstaller({ installerUserId, payload }),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: partnerInstallersQueryKeys.all,
      });

      toast.success("Installer account updated successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useDeletePartnerInstallerMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (installerUserId: string) =>
      deletePartnerInstaller(installerUserId),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: partnerInstallersQueryKeys.all,
      });

      toast.success("Installer account deleted successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}
