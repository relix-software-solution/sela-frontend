import { api } from "@/lib/axios";
import type {
  CreateRoadPackagePayload,
  ListRoadPackagesParams,
  PaginatedRoadPackagesResponse,
  RoadPackage,
  UpdateRoadPackagePayload,
} from "@/types/road-package";

export async function listPartnerRoadPackages(
  params: ListRoadPackagesParams = {},
) {
  const response = await api.get<PaginatedRoadPackagesResponse>(
    "/partner/road-packages",
    {
      params,
    },
  );

  return response.data;
}

export async function getPartnerRoadPackage(packageId: string) {
  const response = await api.get<RoadPackage>(
    `/partner/road-packages/${packageId}`,
  );

  return response.data;
}

export async function createPartnerRoadPackage(
  payload: CreateRoadPackagePayload,
) {
  const response = await api.post<RoadPackage>(
    "/partner/road-packages",
    payload,
  );

  return response.data;
}

export async function updatePartnerRoadPackage(
  packageId: string,
  payload: UpdateRoadPackagePayload,
) {
  const response = await api.patch<RoadPackage>(
    `/partner/road-packages/${packageId}`,
    payload,
  );

  return response.data;
}

export async function submitPartnerRoadPackage(packageId: string) {
  const response = await api.post<RoadPackage>(
    `/partner/road-packages/${packageId}/submit`,
  );

  return response.data;
}

export async function deletePartnerRoadPackage(packageId: string) {
  const response = await api.delete<RoadPackage>(
    `/partner/road-packages/${packageId}`,
  );

  return response.data;
}

/**
 * Public road packages for service/map page.
 * عدّل المسار إذا كان عندك بالباك إند اسم مختلف.
 */
export async function listPublicRoadPackages(
  params: ListRoadPackagesParams = {},
) {
  const response = await api.get<PaginatedRoadPackagesResponse>(
    "/public/road-packages",
    {
      params,
    },
  );

  return response.data;
}
