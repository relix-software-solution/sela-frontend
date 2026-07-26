import type { Company, ServiceType } from "@/types/company";

const VALID_SERVICE_TYPES: ServiceType[] = ["BILLBOARDS", "EXHIBITIONS"];

type UnknownCompanyServiceShape = Company & {
  service?: string | null;

  services?: Array<
    | string
    | {
        type?: string | null;
        name?: string | null;
        serviceType?: string | null;
        status?: string | null;
      }
  > | null;

  companyServices?: Array<
    | string
    | {
        type?: string | null;
        name?: string | null;
        serviceType?: string | null;
        status?: string | null;
      }
  > | null;

  serviceSubscriptions?: Array<
    | string
    | {
        serviceType?: string | null;
        type?: string | null;
        name?: string | null;
        status?: string | null;
      }
  > | null;
};

export function normalizeServiceType(value: unknown): ServiceType | null {
  if (typeof value !== "string") return null;

  const normalized = value.trim().toUpperCase();

  if (normalized === "BILLBOARD") return "BILLBOARDS";
  if (normalized === "BILLBOARDS") return "BILLBOARDS";

  if (normalized === "EXHIBITION") return "EXHIBITIONS";
  if (normalized === "EXHIBITIONS") return "EXHIBITIONS";

  return null;
}

export function normalizeServiceTypes(company?: unknown): ServiceType[] {
  if (!company || typeof company !== "object") return [];

  const safeCompany = company as UnknownCompanyServiceShape;

  const candidates: unknown[] = [];

  if (Array.isArray(safeCompany.serviceTypes)) {
    candidates.push(...safeCompany.serviceTypes);
  }

  if (safeCompany.serviceType) {
    candidates.push(safeCompany.serviceType);
  }

  if (safeCompany.service) {
    candidates.push(safeCompany.service);
  }

  collectServiceArray(candidates, safeCompany.services);
  collectServiceArray(candidates, safeCompany.companyServices);
  collectServiceArray(candidates, safeCompany.serviceSubscriptions, {
    activeOnly: true,
  });

  const result = candidates
    .map(normalizeServiceType)
    .filter((item): item is ServiceType => Boolean(item));

  return Array.from(new Set(result)).filter((item) =>
    VALID_SERVICE_TYPES.includes(item),
  );
}

export function getPrimaryServiceType(company?: unknown): ServiceType | null {
  return normalizeServiceTypes(company)[0] ?? null;
}

function collectServiceArray(
  candidates: unknown[],
  services:
    | Array<
        | string
        | {
            serviceType?: string | null;
            type?: string | null;
            name?: string | null;
            status?: string | null;
          }
      >
    | null
    | undefined,
  options: {
    activeOnly?: boolean;
  } = {},
) {
  if (!Array.isArray(services)) return;

  for (const service of services) {
    if (typeof service === "string") {
      candidates.push(service);
      continue;
    }

    if (!service || typeof service !== "object") continue;

    if (
      options.activeOnly &&
      service.status &&
      service.status.toUpperCase() !== "ACTIVE"
    ) {
      continue;
    }

    candidates.push(service.serviceType, service.type, service.name);
  }
}
