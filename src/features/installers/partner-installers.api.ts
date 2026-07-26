import { api, unwrapApiData } from "@/lib/axios";
import type { PaginatedResponse } from "@/types/api";
import type {
  CreateInstallerPayload,
  InstallerUser,
  ListInstallersParams,
  UpdateInstallerPayload,
} from "@/types/user";

function normalizePaginatedInstallers(
  data: PaginatedResponse<InstallerUser> | InstallerUser[],
  params: ListInstallersParams = {},
): PaginatedResponse<InstallerUser> {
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

export async function listPartnerInstallers(params: ListInstallersParams = {}) {
  const response = await api.get<
    | PaginatedResponse<InstallerUser>
    | InstallerUser[]
    | { data: PaginatedResponse<InstallerUser> | InstallerUser[] }
  >("/partner/installers", {
    params: {
      page: params.page ?? 1,
      limit: params.limit ?? 20,
    },
  });

  const data = unwrapApiData<
    PaginatedResponse<InstallerUser> | InstallerUser[]
  >(response);

  return normalizePaginatedInstallers(data, params);
}

export async function getPartnerInstaller(installerUserId: string) {
  const response = await api.get<InstallerUser | { data: InstallerUser }>(
    `/partner/installers/${installerUserId}`,
  );

  return unwrapApiData<InstallerUser>(response);
}

export async function createPartnerInstaller(payload: CreateInstallerPayload) {
  const response = await api.post<InstallerUser | { data: InstallerUser }>(
    "/partner/installers",
    payload,
  );

  return unwrapApiData<InstallerUser>(response);
}

export async function updatePartnerInstaller({
  installerUserId,
  payload,
}: {
  installerUserId: string;
  payload: UpdateInstallerPayload;
}) {
  const response = await api.patch<InstallerUser | { data: InstallerUser }>(
    `/partner/installers/${installerUserId}`,
    payload,
  );

  return unwrapApiData<InstallerUser>(response);
}

export async function deletePartnerInstaller(installerUserId: string) {
  await api.delete(`/partner/installers/${installerUserId}`);

  return installerUserId;
}
