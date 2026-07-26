import { api, unwrapApiData } from "@/lib/axios";

export type PublicAvailabilityConflict = {
  type: string;
  startDate: string;
  endDate: string;
};

export type PublicAvailabilityParams = {
  billboardId: string;
  startDate: string;
  endDate: string;
};

export type PublicAvailabilityResponse = {
  billboardId: string;
  startDate: string;
  endDate: string;
  available: boolean;
  conflicts: PublicAvailabilityConflict[];
};

export async function checkPublicBillboardAvailability({
  billboardId,
  startDate,
  endDate,
}: PublicAvailabilityParams) {
  const response = await api.get<
    PublicAvailabilityResponse | { data: PublicAvailabilityResponse }
  >(`/public/billboards/${billboardId}/availability`, {
    params: {
      startDate,
      endDate,
    },
  });

  return unwrapApiData<PublicAvailabilityResponse>(response);
}
