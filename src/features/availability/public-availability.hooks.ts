"use client";

import { useQuery } from "@tanstack/react-query";
import {
  checkPublicBillboardAvailability,
  type PublicAvailabilityParams,
} from "./public-availability.api";

export function usePublicBillboardAvailabilityQuery(
  params: PublicAvailabilityParams,
  enabled: boolean,
) {
  return useQuery({
    queryKey: [
      "public-billboard-availability",
      params.billboardId,
      params.startDate,
      params.endDate,
    ],
    queryFn: () => checkPublicBillboardAvailability(params),
    enabled,
  });
}
