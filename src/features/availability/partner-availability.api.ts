import { api, unwrapApiData } from "@/lib/axios";
import type {
  CreateUnavailablePeriodPayload,
  UnavailablePeriod,
} from "@/types/billboard";

export async function listPartnerUnavailablePeriods(billboardId: string) {
  const response = await api.get<
    UnavailablePeriod[] | { data: UnavailablePeriod[] }
  >(`/partner/billboards/${billboardId}/unavailable-periods`);

  return unwrapApiData<UnavailablePeriod[]>(response);
}

export async function createPartnerUnavailablePeriod(
  billboardId: string,
  payload: CreateUnavailablePeriodPayload,
) {
  const response = await api.post<
    UnavailablePeriod | { data: UnavailablePeriod }
  >(`/partner/billboards/${billboardId}/unavailable-periods`, payload);

  return unwrapApiData<UnavailablePeriod>(response);
}

export async function deletePartnerUnavailablePeriod(
  billboardId: string,
  periodId: string,
) {
  const response = await api.delete(
    `/partner/billboards/${billboardId}/unavailable-periods/${periodId}`,
  );

  return response.data;
}
