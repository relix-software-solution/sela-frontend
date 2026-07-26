import { api, unwrapApiData } from "@/lib/axios";
import type { PaginatedResponse } from "@/types/api";
import type {
  AssignInstallersPayload,
  ListPartnerInstallationUnitsParams,
  PartnerInstallationUnit,
  RequestInstallationRevisionPayload,
} from "@/types/booking";

function normalizePaginatedInstallationUnits(
  data: PaginatedResponse<PartnerInstallationUnit> | PartnerInstallationUnit[],
  params: ListPartnerInstallationUnitsParams = {},
): PaginatedResponse<PartnerInstallationUnit> {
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

export async function listPartnerInstallationUnits(
  params: ListPartnerInstallationUnitsParams = {},
) {
  const response = await api.get<
    | PaginatedResponse<PartnerInstallationUnit>
    | PartnerInstallationUnit[]
    | {
        data:
          | PaginatedResponse<PartnerInstallationUnit>
          | PartnerInstallationUnit[];
      }
  >("/partner/installation-units", {
    params: {
      page: params.page ?? 1,
      limit: params.limit ?? 20,
      ...(params.status ? { status: params.status } : {}),
    },
  });

  const data = unwrapApiData<
    PaginatedResponse<PartnerInstallationUnit> | PartnerInstallationUnit[]
  >(response);

  return normalizePaginatedInstallationUnits(data, params);
}

export async function getPartnerInstallationUnit(installationUnitId: string) {
  const response = await api.get<
    PartnerInstallationUnit | { data: PartnerInstallationUnit }
  >(`/partner/installation-units/${installationUnitId}`);

  return unwrapApiData<PartnerInstallationUnit>(response);
}

export async function assignPartnerInstallationUnitInstallers({
  installationUnitId,
  installerIds,
  notes,
}: AssignInstallersPayload) {
  const response = await api.post<
    PartnerInstallationUnit | { data: PartnerInstallationUnit }
  >(`/partner/installation-units/${installationUnitId}/assignments`, {
    installerIds,
    notes,
  });

  return unwrapApiData<PartnerInstallationUnit>(response);
}

export async function approvePartnerInstallationUnit(
  installationUnitId: string,
) {
  const response = await api.patch<
    PartnerInstallationUnit | { data: PartnerInstallationUnit }
  >(`/partner/installation-units/${installationUnitId}/approve`);

  return unwrapApiData<PartnerInstallationUnit>(response);
}

export async function requestPartnerInstallationRevision({
  installationUnitId,
  companyNotes,
}: RequestInstallationRevisionPayload) {
  const response = await api.patch<
    PartnerInstallationUnit | { data: PartnerInstallationUnit }
  >(`/partner/installation-units/${installationUnitId}/request-revision`, {
    companyNotes,
  });

  return unwrapApiData<PartnerInstallationUnit>(response);
}
