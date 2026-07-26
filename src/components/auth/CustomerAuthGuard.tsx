"use client";

import { useEffect, type ReactNode } from "react";

import { usePathname, useRouter } from "next/navigation";

import { useCustomerAuthStore } from "@/stores/customer-auth.store";

import { routes } from "@/constants/routes";

import { AuthPageLoader } from "@/components/auth/AuthPageLoader";

export function CustomerAuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const accessToken = useCustomerAuthStore((state) => state.accessToken);

  const user = useCustomerAuthStore((state) => state.user);

  const isAuthenticated = useCustomerAuthStore(
    (state) => state.isAuthenticated,
  );

  const hasHydrated = useCustomerAuthStore((state) => state.hasHydrated);

  const logoutCustomer = useCustomerAuthStore((state) => state.logoutCustomer);

  const isValidCustomer = Boolean(
    accessToken && isAuthenticated && user?.role === "CUSTOMER",
  );

  useEffect(() => {
    if (!hasHydrated) {
      return;
    }

    if (!accessToken) {
      router.replace(
        `${routes.auth.customerLogin}?redirect=${encodeURIComponent(pathname)}`,
      );

      return;
    }

    if (!user || user.role !== "CUSTOMER") {
      logoutCustomer();

      router.replace(routes.auth.customerLogin);
    }
  }, [accessToken, hasHydrated, logoutCustomer, pathname, router, user]);

  if (!hasHydrated) {
    return <AuthPageLoader label="Preparing your client account..." />;
  }

  if (!isValidCustomer) {
    return <AuthPageLoader label="Checking client access..." />;
  }

  return <>{children}</>;
}
