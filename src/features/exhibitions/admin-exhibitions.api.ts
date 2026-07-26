import { api, unwrapApiData } from "@/lib/axios";
import type { PaginatedResponse } from "@/types/api";
import type {
  Exhibition,
  ExhibitionBooth,
  ExhibitionStatus,
} from "@/types/exhibition";

export type ListAdminExhibitionsParams = {
  page?: number;
  limit?: number;
  search?: string;
  city?: string;
  companyId?: string;
  status?: ExhibitionStatus;
};

export type RejectAdminExhibitionPayload = {
  reason: string;
};

function toPaginated<T>(
  data: PaginatedResponse<T> | T[],
  params: { page?: number; limit?: number },
) {
  if (Array.isArray(data)) {
    return {
      data,
      meta: {
        page: params.page ?? 1,
        limit: params.limit ?? 20,
        total: data.length,
        totalPages: 1,
      },
    };
  }

  return data;
}

export async function listAdminExhibitions(
  params: ListAdminExhibitionsParams = {},
) {
  const requestParams: Record<string, string | number> = {
    page: params.page ?? 1,
    limit: params.limit ?? 20,
  };

  if (params.status) {
    requestParams.status = params.status;
  }

  if (params.search?.trim()) {
    requestParams.search = params.search.trim();
  }

  const response = await api.get<
    | PaginatedResponse<Exhibition>
    | Exhibition[]
    | { data: PaginatedResponse<Exhibition> | Exhibition[] }
  >("/admin/exhibitions", {
    params: requestParams,
  });

  const data = unwrapApiData<PaginatedResponse<Exhibition> | Exhibition[]>(
    response,
  );

  return toPaginated(data, params);
}

export async function getAdminExhibition(exhibitionId: string) {
  const response = await api.get<Exhibition | { data: Exhibition }>(
    `/admin/exhibitions/${exhibitionId}`,
  );

  return unwrapApiData<Exhibition>(response);
}

export async function approveAdminExhibition(exhibitionId: string) {
  const response = await api.patch<Exhibition | { data: Exhibition }>(
    `/admin/exhibitions/${exhibitionId}/approve`,
  );

  return unwrapApiData<Exhibition>(response);
}

export async function rejectAdminExhibition(
  exhibitionId: string,
  payload: RejectAdminExhibitionPayload,
) {
  const response = await api.patch<Exhibition | { data: Exhibition }>(
    `/admin/exhibitions/${exhibitionId}/reject`,
    payload,
  );

  return unwrapApiData<Exhibition>(response);
}

export async function archiveAdminExhibition(exhibitionId: string) {
  const response = await api.patch<Exhibition | { data: Exhibition }>(
    `/admin/exhibitions/${exhibitionId}/archive`,
  );

  return unwrapApiData<Exhibition>(response);
}

export async function deleteAdminExhibition(exhibitionId: string) {
  const response = await api.delete(`/admin/exhibitions/${exhibitionId}`);

  return response.data;
}

export async function listAdminExhibitionBooths(
  exhibitionId: string,
  params: {
    page?: number;
    limit?: number;
    sectorId?: string;
  } = {},
) {
  const requestParams: Record<string, string | number> = {
    page: params.page ?? 1,
    limit: params.limit ?? 100,
  };

  if (params.sectorId) {
    requestParams.sectorId = params.sectorId;
  }

  const response = await api.get<
    | PaginatedResponse<ExhibitionBooth>
    | ExhibitionBooth[]
    | { data: PaginatedResponse<ExhibitionBooth> | ExhibitionBooth[] }
  >(`/admin/exhibitions/${exhibitionId}/booths`, {
    params: requestParams,
  });

  const data = unwrapApiData<
    PaginatedResponse<ExhibitionBooth> | ExhibitionBooth[]
  >(response);

  return toPaginated(data, params);
}

export async function getAdminExhibitionBooth({
  exhibitionId,
  boothId,
}: {
  exhibitionId: string;
  boothId: string;
}) {
  const response = await api.get<ExhibitionBooth | { data: ExhibitionBooth }>(
    `/admin/exhibitions/${exhibitionId}/booths/${boothId}`,
  );

  return unwrapApiData<ExhibitionBooth>(response);
}
