import { api, unwrapApiData } from "@/lib/axios";
import type { PaginatedResponse } from "@/types/api";
import type { Exhibition } from "@/types/exhibition";

export type ListPublicExhibitionsParams = {
  page?: number;
  limit?: number;
  search?: string;
  city?: string;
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

export async function listPublicExhibitions(
  params: ListPublicExhibitionsParams = {},
) {
  const requestParams: Record<string, string | number> = {
    page: params.page ?? 1,
    limit: params.limit ?? 20,
  };

  if (params.search?.trim()) {
    requestParams.search = params.search.trim();
  }

  if (params.city?.trim()) {
    requestParams.city = params.city.trim();
  }

  const response = await api.get<
    | PaginatedResponse<Exhibition>
    | Exhibition[]
    | { data: PaginatedResponse<Exhibition> | Exhibition[] }
  >("/public/exhibitions", {
    params: requestParams,
  });

  const data = unwrapApiData<PaginatedResponse<Exhibition> | Exhibition[]>(
    response,
  );

  return toPaginated(data, params);
}

export async function getPublicExhibition(slug: string) {
  const response = await api.get<Exhibition | { data: Exhibition }>(
    `/public/exhibitions/${slug}`,
  );

  return unwrapApiData<Exhibition>(response);
}

export function getPublicExhibitionMapImageUrl(slug: string) {
  return `/public/exhibitions/${slug}/map/image`;
}

export function getPublicExhibitionMapPdfUrl(slug: string) {
  return `/public/exhibitions/${slug}/map/pdf`;
}

export function getPublicExhibitionMapDownloadUrl(slug: string) {
  return `/public/exhibitions/${slug}/map/download`;
}
