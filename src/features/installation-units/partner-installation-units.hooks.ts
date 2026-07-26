"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { getApiErrorMessage } from "@/lib/axios";
import type {
  AssignInstallersPayload,
  ListPartnerInstallationUnitsParams,
  RequestInstallationRevisionPayload,
} from "@/types/booking";
import {
  approvePartnerInstallationUnit,
  assignPartnerInstallationUnitInstallers,
  getPartnerInstallationUnit,
  listPartnerInstallationUnits,
  requestPartnerInstallationRevision,
} from "./partner-installation-units.api";

export const partnerInstallationUnitsQueryKeys = {
  all: ["partner-installation-units"] as const,
  lists: () => [...partnerInstallationUnitsQueryKeys.all, "list"] as const,
  list: (params: ListPartnerInstallationUnitsParams) =>
    [...partnerInstallationUnitsQueryKeys.lists(), params] as const,
  details: () => [...partnerInstallationUnitsQueryKeys.all, "detail"] as const,
  detail: (installationUnitId: string) =>
    [
      ...partnerInstallationUnitsQueryKeys.details(),
      installationUnitId,
    ] as const,
};

export function usePartnerInstallationUnitsQuery(
  params: ListPartnerInstallationUnitsParams = {},
) {
  return useQuery({
    queryKey: partnerInstallationUnitsQueryKeys.list(params),
    queryFn: () => listPartnerInstallationUnits(params),
  });
}

export function usePartnerInstallationUnitQuery(installationUnitId: string) {
  return useQuery({
    queryKey: partnerInstallationUnitsQueryKeys.detail(installationUnitId),
    queryFn: () => getPartnerInstallationUnit(installationUnitId),
    enabled: Boolean(installationUnitId),
  });
}

export function useAssignPartnerInstallationUnitInstallersMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: AssignInstallersPayload) =>
      assignPartnerInstallationUnitInstallers(payload),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: partnerInstallationUnitsQueryKeys.all,
      });

      toast.success("Installers assigned successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useApprovePartnerInstallationUnitMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (installationUnitId: string) =>
      approvePartnerInstallationUnit(installationUnitId),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: partnerInstallationUnitsQueryKeys.all,
      });

      toast.success("Installation approved successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useRequestPartnerInstallationRevisionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: RequestInstallationRevisionPayload) =>
      requestPartnerInstallationRevision(payload),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: partnerInstallationUnitsQueryKeys.all,
      });

      toast.success("Revision requested successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}
