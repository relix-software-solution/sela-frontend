"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { getApiErrorMessage } from "@/lib/axios";
import type { UploadInstallationUnitCreativePayload } from "@/types/booking";
import {
  listCustomerBookingInstallationUnits,
  uploadCustomerInstallationUnitCreative,
} from "./customer-installation-units.api";

export const customerInstallationUnitsQueryKeys = {
  all: ["customer-installation-units"] as const,
  booking: (bookingRequestId: string) =>
    [
      ...customerInstallationUnitsQueryKeys.all,
      "booking",
      bookingRequestId,
    ] as const,
};

export function useCustomerBookingInstallationUnitsQuery(
  bookingRequestId: string,
) {
  return useQuery({
    queryKey: customerInstallationUnitsQueryKeys.booking(bookingRequestId),
    queryFn: () => listCustomerBookingInstallationUnits(bookingRequestId),
    enabled: Boolean(bookingRequestId),
  });
}

export function useUploadCustomerInstallationUnitCreativeMutation(
  bookingRequestId: string,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UploadInstallationUnitCreativePayload) =>
      uploadCustomerInstallationUnitCreative(payload),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: customerInstallationUnitsQueryKeys.booking(bookingRequestId),
      });

      toast.success("Creative uploaded successfully");
    },

    onError: (error) => {
      toast.error(getApiErrorMessage(error));
    },
  });
}
