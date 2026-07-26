"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/axios";
import type { CreateUnavailablePeriodPayload } from "@/types/billboard";
import {
  createPartnerUnavailablePeriod,
  deletePartnerUnavailablePeriod,
  listPartnerUnavailablePeriods,
} from "./partner-availability.api";

export const partnerAvailabilityQueryKeys = {
  all: ["partner-availability"] as const,
  lists: () => [...partnerAvailabilityQueryKeys.all, "list"] as const,
  list: (billboardId: string) =>
    [...partnerAvailabilityQueryKeys.lists(), billboardId] as const,
};

export function usePartnerUnavailablePeriodsQuery(billboardId: string) {
  return useQuery({
    queryKey: partnerAvailabilityQueryKeys.list(billboardId),
    queryFn: () => listPartnerUnavailablePeriods(billboardId),
    enabled: Boolean(billboardId),
  });
}

export function useCreatePartnerUnavailablePeriodMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      billboardId,
      payload,
    }: {
      billboardId: string;
      payload: CreateUnavailablePeriodPayload;
    }) => createPartnerUnavailablePeriod(billboardId, payload),

    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: partnerAvailabilityQueryKeys.list(variables.billboardId),
      });

      toast.success("Unavailable period added successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}

export function useDeletePartnerUnavailablePeriodMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      billboardId,
      periodId,
    }: {
      billboardId: string;
      periodId: string;
    }) => deletePartnerUnavailablePeriod(billboardId, periodId),

    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: partnerAvailabilityQueryKeys.list(variables.billboardId),
      });

      toast.success("Unavailable period deleted successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}
