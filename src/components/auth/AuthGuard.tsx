"use client";

import { useEffect, type ReactNode } from "react";

import { usePathname, useRouter } from "next/navigation";

import {
  getDashboardRouteByRole,
  getLoginRouteForPath,
} from "@/constants/routes";

import { useAuthStore } from "@/stores/auth.store";

import { getUserServiceTypes } from "@/lib/company-service-access";

import type { UserRole } from "@/types/user";

import { AuthPageLoader } from "@/components/auth/AuthPageLoader";

type AuthGuardProps = {
  children: ReactNode;
  allowedRoles?: UserRole[];
  loginPath?: string;
};

export function AuthGuard({
  children,
  allowedRoles,
  loginPath,
}: AuthGuardProps) {
  const router = useRouter();
  const pathname = usePathname();

  const accessToken = useAuthStore((state) => state.accessToken);

  const role = useAuthStore((state) => state.role);

  const user = useAuthStore((state) => state.user);

  const hasHydrated = useAuthStore((state) => state.hasHydrated);

  const logout = useAuthStore((state) => state.logout);

  const targetLoginPath = loginPath ?? getLoginRouteForPath(pathname);

  const isRoleAllowed = Boolean(
    role && (!allowedRoles?.length || allowedRoles.includes(role)),
  );

  const hasRequiredUser = Boolean(user);

  const hasCompanyMembership =
    role !== "COMPANY_ADMIN" || Boolean(user?.companyId || user?.company?.id);

  const canRender =
    Boolean(accessToken) &&
    isRoleAllowed &&
    hasRequiredUser &&
    hasCompanyMembership;

  useEffect(() => {
    if (!hasHydrated) {
      return;
    }

    if (!accessToken) {
      router.replace(
        `${targetLoginPath}?redirect=${encodeURIComponent(pathname)}`,
      );

      return;
    }

    if (!role || !user) {
      logout();

      router.replace(
        `${targetLoginPath}?redirect=${encodeURIComponent(pathname)}`,
      );

      return;
    }

    if (role === "COMPANY_ADMIN" && !user.companyId && !user.company?.id) {
      logout();

      router.replace(targetLoginPath);

      return;
    }

    if (allowedRoles?.length && !allowedRoles.includes(role)) {
      router.replace(getDashboardRouteByRole(role, getUserServiceTypes(user)));
    }
  }, [
    accessToken,
    allowedRoles,
    hasHydrated,
    logout,
    pathname,
    role,
    router,
    targetLoginPath,
    user,
  ]);

  if (!hasHydrated) {
    return <AuthPageLoader label="Preparing your workspace..." />;
  }

  if (!canRender) {
    return <AuthPageLoader label="Checking permissions..." />;
  }

  return <>{children}</>;
}
