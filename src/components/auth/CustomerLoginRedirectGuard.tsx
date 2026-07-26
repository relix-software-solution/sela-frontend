"use client";

import { useEffect, type ReactNode } from "react";

import { useRouter, useSearchParams } from "next/navigation";

import { useCustomerAuthStore } from "@/stores/customer-auth.store";

import { buildCustomerPostAuthRedirect } from "@/lib/auth-redirect";

import { AuthPageLoader } from "@/components/auth/AuthPageLoader";

export function CustomerLoginRedirectGuard({
  children,
}: {
  children: ReactNode;
}) {
  const router = useRouter();

  const searchParams = useSearchParams();

  const accessToken = useCustomerAuthStore((state) => state.accessToken);

  const user = useCustomerAuthStore((state) => state.user);

  const isAuthenticated = useCustomerAuthStore(
    (state) => state.isAuthenticated,
  );

  const hasHydrated = useCustomerAuthStore((state) => state.hasHydrated);

  const logoutCustomer = useCustomerAuthStore((state) => state.logoutCustomer);

  useEffect(() => {
    if (!hasHydrated) {
      return;
    }

    if (!accessToken || !isAuthenticated) {
      return;
    }

    if (!user || user.role !== "CUSTOMER") {
      logoutCustomer();
      return;
    }

    router.replace(
      buildCustomerPostAuthRedirect({
        redirect: searchParams.get("redirect"),

        billboardId: searchParams.get("billboardId"),
      }),
    );
  }, [
    accessToken,
    hasHydrated,
    isAuthenticated,
    logoutCustomer,
    router,
    searchParams,
    user,
  ]);

  if (!hasHydrated) {
    return <AuthPageLoader label="Checking your client session..." />;
  }

  if (accessToken && isAuthenticated) {
    return <AuthPageLoader label="Opening your account..." />;
  }

  return <>{children}</>;
}
