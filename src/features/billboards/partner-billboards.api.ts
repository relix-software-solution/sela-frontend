import { api, unwrapApiData } from "@/lib/axios";
import type { PaginatedResponse } from "@/types/api";
import type {
  AddBillboardMediaPayload,
  Billboard,
  BillboardMedia,
  CreateBillboardPayload,
  ListPartnerBillboardsParams,
  UpdateBillboardMediaPayload,
  UpdateBillboardPayload,
} from "@/types/billboard";

export async function listPartnerBillboards(
  params: ListPartnerBillboardsParams = {},
) {
  const response = await api.get<
    | PaginatedResponse<Billboard>
    | Billboard[]
    | { data: PaginatedResponse<Billboard> | Billboard[] }
  >("/partner/billboards", {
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

export async function getPartnerBillboard(billboardId: string) {
  const response = await api.get<Billboard | { data: Billboard }>(
    `/partner/billboards/${billboardId}`,
  );

  return unwrapApiData<Billboard>(response);
}

export async function createPartnerBillboard(payload: CreateBillboardPayload) {
  const response = await api.post<Billboard | { data: Billboard }>(
    "/partner/billboards",
    payload,
  );

  return unwrapApiData<Billboard>(response);
}

export async function updatePartnerBillboard(
  billboardId: string,
  payload: UpdateBillboardPayload,
) {
  const response = await api.patch<Billboard | { data: Billboard }>(
    `/partner/billboards/${billboardId}`,
    payload,
  );

  return unwrapApiData<Billboard>(response);
}

export async function submitPartnerBillboard(billboardId: string) {
  const response = await api.patch<Billboard | { data: Billboard }>(
    `/partner/billboards/${billboardId}/submit`,
  );

  return unwrapApiData<Billboard>(response);
}

export async function deletePartnerBillboard(billboardId: string) {
  const response = await api.delete(`/partner/billboards/${billboardId}`);
  return response.data;
}

export async function addPartnerBillboardMedia(
  billboardId: string,
  payload: AddBillboardMediaPayload,
) {
  const response = await api.post<BillboardMedia | { data: BillboardMedia }>(
    `/partner/billboards/${billboardId}/media`,
    payload,
  );

  return unwrapApiData<BillboardMedia>(response);
}

export async function uploadPartnerBillboardMedia(
  billboardId: string,
  payload: {
    file: File;
    isMain?: boolean;
    sortOrder?: number;
  },
) {
  const formData = new FormData();

  formData.append("file", payload.file);
  formData.append("isMain", String(payload.isMain ?? false));
  formData.append("sortOrder", String(payload.sortOrder ?? 0));

  const response = await api.post<BillboardMedia | { data: BillboardMedia }>(
    `/partner/billboards/${billboardId}/media/upload`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    },
  );

  return unwrapApiData<BillboardMedia>(response);
}

export async function listPartnerBillboardMedia(billboardId: string) {
  const response = await api.get<BillboardMedia[] | { data: BillboardMedia[] }>(
    `/partner/billboards/${billboardId}/media`,
  );

  return unwrapApiData<BillboardMedia[]>(response);
}

export async function updatePartnerBillboardMedia(
  billboardId: string,
  mediaId: string,
  payload: UpdateBillboardMediaPayload,
) {
  const response = await api.patch<BillboardMedia | { data: BillboardMedia }>(
    `/partner/billboards/${billboardId}/media/${mediaId}`,
    payload,
  );

  return unwrapApiData<BillboardMedia>(response);
}

export async function deletePartnerBillboardMedia(
  billboardId: string,
  mediaId: string,
) {
  const response = await api.delete(
    `/partner/billboards/${billboardId}/media/${mediaId}`,
  );

  return response.data;
}
