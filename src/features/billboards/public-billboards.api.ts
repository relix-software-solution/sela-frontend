import { api, unwrapApiData } from "@/lib/axios";
import type { PaginatedResponse } from "@/types/api";
import type { Billboard } from "@/types/billboard";

export type ListPublicBillboardsParams = {
  page?: number;
  limit?: number;
  search?: string;
  city?: string;
  type?: string;
  availableFrom?: string;
  availableTo?: string;
  roadPackageId?: string;
};

function cleanParam(value?: string) {
  if (!value) return undefined;

  const trimmed = value.trim();

  if (!trimmed || trimmed === "ALL") return undefined;

  return trimmed;
}

export async function listPublicBillboards(
  params: ListPublicBillboardsParams = {},
) {
  const response = await api.get<
    | PaginatedResponse<Billboard>
    | Billboard[]
    | { data: PaginatedResponse<Billboard> | Billboard[] }
  >("/public/billboards", {
    params: {
      page: params.page ?? 1,
      limit: params.limit ?? 100,
      search: cleanParam(params.search),
      city: cleanParam(params.city),
      type: cleanParam(params.type),
      availableFrom: cleanParam(params.availableFrom),
      availableTo: cleanParam(params.availableTo),
    },
  });

  const data = unwrapApiData<PaginatedResponse<Billboard> | Billboard[]>(
    response,
  );

  if (Array.isArray(data)) {
    return {
      data,
      meta: {
        page: params.page ?? 1,
        limit: params.limit ?? 100,
        total: data.length,
        totalPages: 1,
      },
    };
  }

  return data;
}

export async function getPublicBillboardById(billboardId: string) {
  const response = await api.get<Billboard | { data: Billboard }>(
    `/public/billboards/${billboardId}`,
  );

  return unwrapApiData<Billboard>(response);
}
