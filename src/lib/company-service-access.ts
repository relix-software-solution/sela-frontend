import type { ServiceType } from "@/types/company";
import { normalizeServiceTypes } from "@/lib/service-types";

type UserWithCompanyServices = {
  serviceType?: ServiceType | string | null;
  serviceTypes?: Array<ServiceType | string>;
  companyServiceTypes?: Array<ServiceType | string>;

  serviceSubscriptions?: unknown[];

  company?: {
    serviceType?: ServiceType | string | null;
    serviceTypes?: Array<ServiceType | string>;
    serviceSubscriptions?: unknown[];
  } | null;
};

export function getUserServiceTypes(user: unknown): ServiceType[] {
  const safeUser = user as UserWithCompanyServices | null | undefined;

  if (!safeUser) return [];

  const fromCompany = normalizeServiceTypes(safeUser.company);

  if (fromCompany.length > 0) {
    return fromCompany;
  }

  return normalizeServiceTypes(safeUser);
}

export function hasCompanyService(
  serviceTypes: ServiceType[] | undefined | null,
  service: "BILLBOARDS" | "EXHIBITIONS",
) {
  return (serviceTypes ?? []).includes(service);
}

export function isBillboardPartner(user: unknown) {
  return hasCompanyService(getUserServiceTypes(user), "BILLBOARDS");
}

export function isExhibitionPartner(user: unknown) {
  return hasCompanyService(getUserServiceTypes(user), "EXHIBITIONS");
}

export function getPrimaryCompanyService(user: unknown): ServiceType | null {
  return getUserServiceTypes(user)[0] ?? null;
}
