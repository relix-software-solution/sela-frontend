"use client";

import type { ReactNode } from "react";

import { PortalLoginRedirectGuard } from "@/components/auth/PortalLoginRedirectGuard";

type LoginRedirectGuardProps = {
  children: ReactNode;
};

export function LoginRedirectGuard({ children }: LoginRedirectGuardProps) {
  return (
    <PortalLoginRedirectGuard portal="COMPANY">
      {children}
    </PortalLoginRedirectGuard>
  );
}
