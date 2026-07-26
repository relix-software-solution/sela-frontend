import { api, unwrapApiData } from "@/lib/axios";
import { normalizeServiceTypes } from "@/lib/service-types";
import type { ApiResponse, PaginatedResponse } from "@/types/api";
import type {
  Company,
  CreateCompanyPayload,
  CreateCompanyWithAdminPayload,
  CreateCompanyWithAdminResponse,
  ListCompaniesParams,
  UpdateCompanyLogoPayload,
  UpdateCompanyPayload,
  UpdateCompanyServicesPayload,
  UploadCompanyLogoResponse,
} from "@/types/company";

export async function listCompanies(params: ListCompaniesParams = {}) {
  const response = await api.get<
    | {
        success?: boolean;
        statusCode?: number;
        message?: string;
        data: Company[];
        meta?: PaginatedResponse<Company>["meta"];
      }
    | PaginatedResponse<Company>
    | Company[]
    | { data: PaginatedResponse<Company> | Company[] }
  >("/companies", {
    params: {
      page: params.page ?? 1,
      limit: params.limit ?? 20,
      serviceType: params.serviceType || undefined,
    },
  });

  const payload = response.data;

  if (Array.isArray(payload)) {
    return {
      data: payload.map(normalizeCompany),
      meta: {
        page: params.page ?? 1,
        limit: params.limit ?? 20,
        total: payload.length,
        totalPages: 1,
      },
    };
  }

  if (
    payload &&
    typeof payload === "object" &&
    "data" in payload &&
    Array.isArray(payload.data)
  ) {
    return {
      data: payload.data.map(normalizeCompany),
      meta:
        "meta" in payload && payload.meta
          ? payload.meta
          : {
              page: params.page ?? 1,
              limit: params.limit ?? 20,
              total: payload.data.length,
              totalPages: 1,
            },
    };
  }

  const data = unwrapApiData<PaginatedResponse<Company>>(response as never);

  return {
    ...data,
    data: data.data.map(normalizeCompany),
  };
}

export async function getCompany(companyId: string) {
  const response = await api.get<Company | { data: Company }>(
    `/companies/${companyId}`,
  );

  return normalizeCompany(unwrapApiData<Company>(response));
}

export async function createCompany(payload: CreateCompanyPayload) {
  const response = await api.post<Company | { data: Company }>(
    "/companies",
    payload,
  );

  return normalizeCompany(unwrapApiData<Company>(response));
}

export async function createCompanyWithAdmin(
  payload: CreateCompanyWithAdminPayload,
) {
  const response = await api.post<ApiResponse<CreateCompanyWithAdminResponse>>(
    "/companies/with-admin",
    payload,
  );

  const result = response.data.data;

  return {
    ...result,
    company: normalizeCompany(result.company),
  };
}

export async function updateCompany(
  companyId: string,
  payload: UpdateCompanyPayload,
) {
  const response = await api.patch<Company | { data: Company }>(
    `/companies/${companyId}`,
    payload,
  );

  return normalizeCompany(unwrapApiData<Company>(response));
}

export async function updateCompanyServices(
  companyId: string,
  payload: UpdateCompanyServicesPayload,
) {
  const response = await api.patch<Company | { data: Company }>(
    `/companies/${companyId}/services`,
    payload,
  );

  return normalizeCompany(unwrapApiData<Company>(response));
}

export async function deleteCompany(companyId: string) {
  const response = await api.delete(`/companies/${companyId}`);
  return response.data;
}

function normalizeCompany(company: Company): Company {
  const serviceTypes = normalizeServiceTypes(company);

  return {
    ...company,
    serviceType: serviceTypes[0] ?? company.serviceType ?? null,
    serviceTypes,
  };
}

export async function uploadCompanyLogo(companyId: string, file: File) {
  const formData = new FormData();
  formData.append("logo", file, file.name);

  const response = await api.post(
    `/companies/${companyId}/logo/upload`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    },
  );

  return response.data.data ?? response.data;
}

export async function updateCompanyLogoUrl(
  companyId: string,
  payload: UpdateCompanyLogoPayload,
) {
  const response = await api.patch(`/companies/${companyId}/logo`, payload);

  return response.data.data ?? response.data;
}
