"use client";

import { useEffect, type ReactNode } from "react";

import { useRouter, useSearchParams } from "next/navigation";

import type { StaffPortal } from "@/features/auth/auth.types";

import { useAuthStore } from "@/stores/auth.store";

import { getDashboardRouteByRole } from "@/constants/routes";

import { getSafePortalRedirect } from "@/lib/auth-redirect";

import { getUserServiceTypes } from "@/lib/company-service-access";

import { AuthPageLoader } from "@/components/auth/AuthPageLoader";

type PortalLoginRedirectGuardProps = {
  portal: StaffPortal;
  children: ReactNode;
};

export function PortalLoginRedirectGuard({
  portal,
  children,
}: PortalLoginRedirectGuardProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const accessToken = useAuthStore((state) => state.accessToken);

  const role = useAuthStore((state) => state.role);

  const user = useAuthStore((state) => state.user);

  const hasHydrated = useAuthStore((state) => state.hasHydrated);

  const logout = useAuthStore((state) => state.logout);

  useEffect(() => {
    if (!hasHydrated) {
      return;
    }

    if (!accessToken) {
      return;
    }

    if (!role || !user) {
      logout();
      return;
    }

    const isValidStaffRole =
      role === "SUPER_ADMIN" ||
      role === "COMPANY_ADMIN" ||
      role === "INSTALLER";

    if (!isValidStaffRole) {
      logout();
      return;
    }

    const roleMatchesPortal =
      portal === "ADMIN"
        ? role === "SUPER_ADMIN"
        : role === "COMPANY_ADMIN" || role === "INSTALLER";

    if (roleMatchesPortal) {
      router.replace(
        getSafePortalRedirect({
          redirect: searchParams.get("redirect"),

          user,
        }),
      );

      return;
    }

    router.replace(getDashboardRouteByRole(role, getUserServiceTypes(user)));
  }, [
    accessToken,
    hasHydrated,
    logout,
    portal,
    role,
    router,
    searchParams,
    user,
  ]);

  if (!hasHydrated) {
    return <AuthPageLoader label="Checking your session..." />;
  }

  if (accessToken) {
    return <AuthPageLoader label="Opening your workspace..." />;
  }

  return <>{children}</>;
}
