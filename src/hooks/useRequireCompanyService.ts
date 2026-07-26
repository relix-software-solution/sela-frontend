"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { routes } from "@/constants/routes";
import {
  getUserServiceTypes,
  hasCompanyService,
} from "@/lib/company-service-access";
import { useAuthStore } from "@/stores/auth.store";
import type { ServiceType } from "@/types/company";

export function useRequireCompanyService(requiredService: ServiceType) {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const hasHydrated = useAuthStore((state) => state.hasHydrated);

  const serviceTypes = getUserServiceTypes(user);
  const isAllowed = hasCompanyService(serviceTypes, requiredService);

  const fallbackRoute =
    requiredService === "BILLBOARDS"
      ? hasCompanyService(serviceTypes, "EXHIBITIONS")
        ? routes.partner.exhibitions
        : routes.partner.overview
      : hasCompanyService(serviceTypes, "BILLBOARDS")
        ? routes.partner.billboards
        : routes.partner.overview;

  useEffect(() => {
    if (!hasHydrated || isAllowed) return;

    router.replace(fallbackRoute);
  }, [fallbackRoute, hasHydrated, isAllowed, router]);

  return {
    isAllowed,
    isChecking: !hasHydrated || !isAllowed,
    serviceTypes,
  };
}
