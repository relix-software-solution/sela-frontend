import { api, unwrapApiData } from "@/lib/axios";
import type { PaginatedResponse } from "@/types/api";
import type {
  BulkExhibitionBoothsResponse,
  CreateExhibitionBoothPayload,
  CreateExhibitionBoothsBulkPayload,
  CreateExhibitionBoothSetupOptionPayload,
  CreateExhibitionMultipartPayload,
  CreateExhibitionPayload,
  CreateExhibitionSectorPayload,
  DeleteExhibitionBoothsBulkPayload,
  Exhibition,
  ExhibitionBooth,
  ExhibitionBoothSetupOption,
  ExhibitionSector,
  ListExhibitionBoothsParams,
  ListExhibitionsParams,
  ListExhibitionSectorsParams,
  UpdateExhibitionBoothPayload,
  UpdateExhibitionBoothsBulkPayload,
  UpdateExhibitionBoothSetupOptionPayload,
  UpdateExhibitionMapFilesPayload,
  UpdateExhibitionMultipartPayload,
  UpdateExhibitionPayload,
  UpdateExhibitionSectorPayload,
} from "@/types/exhibition";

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

function isMultipartPayload(
  payload:
    | CreateExhibitionPayload
    | UpdateExhibitionPayload
    | CreateExhibitionMultipartPayload
    | UpdateExhibitionMultipartPayload,
): payload is
  | CreateExhibitionMultipartPayload
  | UpdateExhibitionMultipartPayload {
  return (
    typeof payload === "object" &&
    payload !== null &&
    Object.prototype.hasOwnProperty.call(payload, "metadata")
  );
}

function buildExhibitionFormData({
  metadata,
  heroImage,
  secondaryHeroImage,
}: CreateExhibitionMultipartPayload | UpdateExhibitionMultipartPayload) {
  const formData = new FormData();

  formData.append("metadata", JSON.stringify(metadata));

  if (heroImage) {
    formData.append("heroImage", heroImage, heroImage.name);
  }

  if (secondaryHeroImage) {
    formData.append(
      "secondaryHeroImage",
      secondaryHeroImage,
      secondaryHeroImage.name,
    );
  }

  return formData;
}

export async function listPartnerExhibitions(
  params: ListExhibitionsParams = {},
) {
  const response = await api.get<
    | PaginatedResponse<Exhibition>
    | Exhibition[]
    | { data: PaginatedResponse<Exhibition> | Exhibition[] }
  >("/partner/exhibitions", {
    params: {
      page: params.page ?? 1,
      limit: params.limit ?? 20,
    },
  });

  const data = unwrapApiData<PaginatedResponse<Exhibition> | Exhibition[]>(
    response,
  );

  return toPaginated(data, params);
}

export async function getPartnerExhibition(exhibitionId: string) {
  const response = await api.get<Exhibition | { data: Exhibition }>(
    `/partner/exhibitions/${exhibitionId}`,
  );

  return unwrapApiData<Exhibition>(response);
}

export async function createPartnerExhibition(
  payload: CreateExhibitionPayload | CreateExhibitionMultipartPayload,
) {
  const multipartPayload = isMultipartPayload(payload)
    ? payload
    : {
        metadata: payload,
        heroImage: null,
        secondaryHeroImage: null,
      };

  const formData = buildExhibitionFormData(multipartPayload);

  const response = await api.post<Exhibition | { data: Exhibition }>(
    "/partner/exhibitions",
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    },
  );

  return unwrapApiData<Exhibition>(response);
}

export async function updatePartnerExhibition(
  exhibitionId: string,
  payload: UpdateExhibitionPayload | UpdateExhibitionMultipartPayload,
) {
  const multipartPayload = isMultipartPayload(payload)
    ? payload
    : {
        metadata: payload,
        heroImage: null,
        secondaryHeroImage: null,
      };

  const formData = buildExhibitionFormData(multipartPayload);

  const response = await api.patch<Exhibition | { data: Exhibition }>(
    `/partner/exhibitions/${exhibitionId}`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    },
  );

  return unwrapApiData<Exhibition>(response);
}

export async function deletePartnerExhibition(exhibitionId: string) {
  const response = await api.delete(`/partner/exhibitions/${exhibitionId}`);

  return response.data;
}

/* -------------------- Sectors CRUD -------------------- */

export async function listPartnerExhibitionSectors(
  exhibitionId: string,
  params: ListExhibitionSectorsParams = {},
) {
  const response = await api.get<
    | PaginatedResponse<ExhibitionSector>
    | ExhibitionSector[]
    | { data: PaginatedResponse<ExhibitionSector> | ExhibitionSector[] }
  >(`/partner/exhibitions/${exhibitionId}/sectors`, {
    params: {
      page: params.page ?? 1,
      limit: params.limit ?? 100,
    },
  });

  const data = unwrapApiData<
    PaginatedResponse<ExhibitionSector> | ExhibitionSector[]
  >(response);

  return toPaginated(data, params);
}

export async function getPartnerExhibitionSector({
  exhibitionId,
  sectorId,
}: {
  exhibitionId: string;
  sectorId: string;
}) {
  const response = await api.get<ExhibitionSector | { data: ExhibitionSector }>(
    `/partner/exhibitions/${exhibitionId}/sectors/${sectorId}`,
  );

  return unwrapApiData<ExhibitionSector>(response);
}

export async function createPartnerExhibitionSector({
  exhibitionId,
  payload,
}: {
  exhibitionId: string;
  payload: CreateExhibitionSectorPayload;
}) {
  const response = await api.post<
    ExhibitionSector | { data: ExhibitionSector }
  >(`/partner/exhibitions/${exhibitionId}/sectors`, payload);

  return unwrapApiData<ExhibitionSector>(response);
}

export async function updatePartnerExhibitionSector({
  exhibitionId,
  sectorId,
  payload,
}: {
  exhibitionId: string;
  sectorId: string;
  payload: UpdateExhibitionSectorPayload;
}) {
  const response = await api.patch<
    ExhibitionSector | { data: ExhibitionSector }
  >(`/partner/exhibitions/${exhibitionId}/sectors/${sectorId}`, payload);

  return unwrapApiData<ExhibitionSector>(response);
}

export async function deletePartnerExhibitionSector({
  exhibitionId,
  sectorId,
}: {
  exhibitionId: string;
  sectorId: string;
}) {
  const response = await api.delete(
    `/partner/exhibitions/${exhibitionId}/sectors/${sectorId}`,
  );

  return response.data;
}

/* -------------------- Map files -------------------- */

export async function updatePartnerExhibitionMapFiles(
  exhibitionId: string,
  payload: UpdateExhibitionMapFilesPayload,
) {
  const response = await api.patch<Exhibition | { data: Exhibition }>(
    `/partner/exhibitions/${exhibitionId}/map-files`,
    payload,
  );

  return unwrapApiData<Exhibition>(response);
}

export async function uploadPartnerExhibitionMapFiles({
  exhibitionId,
  mapImage,
  mapPdf,
}: {
  exhibitionId: string;
  mapImage?: File | null;
  mapPdf?: File | null;
}) {
  const formData = new FormData();

  if (mapImage) {
    formData.append("mapImage", mapImage, mapImage.name);
  }

  if (mapPdf) {
    formData.append("mapPdf", mapPdf, mapPdf.name);
  }

  const response = await api.post<Exhibition | { data: Exhibition }>(
    `/partner/exhibitions/${exhibitionId}/map-files/upload`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    },
  );

  return unwrapApiData<Exhibition>(response);
}

/* -------------------- Booths -------------------- */

export async function listPartnerExhibitionBooths(
  exhibitionId: string,
  params: ListExhibitionBoothsParams = {},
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
  >(`/partner/exhibitions/${exhibitionId}/booths`, {
    params: requestParams,
  });

  const data = unwrapApiData<
    PaginatedResponse<ExhibitionBooth> | ExhibitionBooth[]
  >(response);

  return toPaginated(data, params);
}

export async function createPartnerExhibitionBooth(
  exhibitionId: string,
  payload: CreateExhibitionBoothPayload,
) {
  const response = await api.post<ExhibitionBooth | { data: ExhibitionBooth }>(
    `/partner/exhibitions/${exhibitionId}/booths`,
    payload,
  );

  return unwrapApiData<ExhibitionBooth>(response);
}

export async function createPartnerExhibitionBoothsBulk(
  exhibitionId: string,
  payload: CreateExhibitionBoothsBulkPayload,
) {
  const response = await api.post<
    BulkExhibitionBoothsResponse | { data: BulkExhibitionBoothsResponse }
  >(`/partner/exhibitions/${exhibitionId}/booths/bulk`, payload);

  return unwrapApiData<BulkExhibitionBoothsResponse>(response);
}

export async function updatePartnerExhibitionBooth({
  exhibitionId,
  boothId,
  payload,
}: {
  exhibitionId: string;
  boothId: string;
  payload: UpdateExhibitionBoothPayload;
}) {
  const response = await api.patch<ExhibitionBooth | { data: ExhibitionBooth }>(
    `/partner/exhibitions/${exhibitionId}/booths/${boothId}`,
    payload,
  );

  return unwrapApiData<ExhibitionBooth>(response);
}

export async function updatePartnerExhibitionBoothsBulk(
  exhibitionId: string,
  payload: UpdateExhibitionBoothsBulkPayload,
) {
  const response = await api.patch<
    BulkExhibitionBoothsResponse | { data: BulkExhibitionBoothsResponse }
  >(`/partner/exhibitions/${exhibitionId}/booths/bulk`, payload);

  return unwrapApiData<BulkExhibitionBoothsResponse>(response);
}

export async function deletePartnerExhibitionBooth({
  exhibitionId,
  boothId,
}: {
  exhibitionId: string;
  boothId: string;
}) {
  const response = await api.delete(
    `/partner/exhibitions/${exhibitionId}/booths/${boothId}`,
  );

  return response.data;
}

export async function deletePartnerExhibitionBoothsBulk(
  exhibitionId: string,
  payload: DeleteExhibitionBoothsBulkPayload,
) {
  const response = await api.delete(
    `/partner/exhibitions/${exhibitionId}/booths/bulk`,
    {
      data: payload,
    },
  );

  return response.data;
}

/* -------------------- Booth setup options -------------------- */

export async function listPartnerExhibitionBoothSetupOptions({
  exhibitionId,
  boothId,
}: {
  exhibitionId: string;
  boothId: string;
}) {
  const response = await api.get<
    ExhibitionBoothSetupOption[] | { data: ExhibitionBoothSetupOption[] }
  >(`/partner/exhibitions/${exhibitionId}/booths/${boothId}/setup-options`);

  return unwrapApiData<ExhibitionBoothSetupOption[]>(response);
}

export async function createPartnerExhibitionBoothSetupOption({
  exhibitionId,
  boothId,
  payload,
}: {
  exhibitionId: string;
  boothId: string;
  payload: CreateExhibitionBoothSetupOptionPayload;
}) {
  const response = await api.post<
    ExhibitionBoothSetupOption | { data: ExhibitionBoothSetupOption }
  >(
    `/partner/exhibitions/${exhibitionId}/booths/${boothId}/setup-options`,
    payload,
  );

  return unwrapApiData<ExhibitionBoothSetupOption>(response);
}

export async function updatePartnerExhibitionBoothSetupOption({
  exhibitionId,
  boothId,
  setupOptionId,
  payload,
}: {
  exhibitionId: string;
  boothId: string;
  setupOptionId: string;
  payload: UpdateExhibitionBoothSetupOptionPayload;
}) {
  const response = await api.patch<
    ExhibitionBoothSetupOption | { data: ExhibitionBoothSetupOption }
  >(
    `/partner/exhibitions/${exhibitionId}/booths/${boothId}/setup-options/${setupOptionId}`,
    payload,
  );

  return unwrapApiData<ExhibitionBoothSetupOption>(response);
}

export async function deletePartnerExhibitionBoothSetupOption({
  exhibitionId,
  boothId,
  setupOptionId,
}: {
  exhibitionId: string;
  boothId: string;
  setupOptionId: string;
}) {
  const response = await api.delete(
    `/partner/exhibitions/${exhibitionId}/booths/${boothId}/setup-options/${setupOptionId}`,
  );

  return response.data;
}

export async function uploadPartnerExhibitionBoothSetupOptionImage({
  exhibitionId,
  boothId,
  setupOptionId,
  image,
}: {
  exhibitionId: string;
  boothId: string;
  setupOptionId: string;
  image: File;
}) {
  const formData = new FormData();
  formData.append("image", image, image.name);

  const response = await api.post<
    ExhibitionBoothSetupOption | { data: ExhibitionBoothSetupOption }
  >(
    `/partner/exhibitions/${exhibitionId}/booths/${boothId}/setup-options/${setupOptionId}/image`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    },
  );

  return unwrapApiData<ExhibitionBoothSetupOption>(response);
}

/* -------------------- Workflow -------------------- */

export async function confirmPartnerExhibitionMap(exhibitionId: string) {
  const response = await api.patch<Exhibition | { data: Exhibition }>(
    `/partner/exhibitions/${exhibitionId}/confirm-map`,
  );

  return unwrapApiData<Exhibition>(response);
}

export async function submitPartnerExhibition(exhibitionId: string) {
  const response = await api.patch<Exhibition | { data: Exhibition }>(
    `/partner/exhibitions/${exhibitionId}/submit`,
  );

  return unwrapApiData<Exhibition>(response);
}
