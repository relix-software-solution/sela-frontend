import { api, unwrapApiData } from "@/lib/axios";
import type { PaginatedResponse } from "@/types/api";
import type {
  Billboard,
  BillboardMedia,
  ListAdminBillboardsParams,
  RejectBillboardPayload,
} from "@/types/billboard";

export async function listAdminBillboards(
  params: ListAdminBillboardsParams = {},
) {
  const response = await api.get<
    | PaginatedResponse<Billboard>
    | Billboard[]
    | { data: PaginatedResponse<Billboard> | Billboard[] }
  >("/admin/billboards", {
    params: {
      page: params.page ?? 1,
      limit: params.limit ?? 20,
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
        limit: params.limit ?? 20,
        total: data.length,
        totalPages: 1,
      },
    };
  }

  return data;
}

export async function getAdminBillboard(billboardId: string) {
  const response = await api.get<Billboard | { data: Billboard }>(
    `/admin/billboards/${billboardId}`,
  );

  return unwrapApiData<Billboard>(response);
}

export async function approveBillboard(billboardId: string) {
  const response = await api.patch<Billboard | { data: Billboard }>(
    `/admin/billboards/${billboardId}/approve`,
    {},
  );

  return unwrapApiData<Billboard>(response);
}

export async function rejectBillboard(
  billboardId: string,
  payload: RejectBillboardPayload,
) {
  const response = await api.patch<Billboard | { data: Billboard }>(
    `/admin/billboards/${billboardId}/reject`,
    payload,
  );

  return unwrapApiData<Billboard>(response);
}

export async function archiveBillboard(billboardId: string) {
  const response = await api.patch<Billboard | { data: Billboard }>(
    `/admin/billboards/${billboardId}/archive`,
  );

  return unwrapApiData<Billboard>(response);
}

export async function listAdminBillboardMedia(billboardId: string) {
  const response = await api.get<BillboardMedia[] | { data: BillboardMedia[] }>(
    `/admin/billboards/${billboardId}/media`,
  );

  return unwrapApiData<BillboardMedia[]>(response);
}
