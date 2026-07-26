import type { ReactNode } from "react";

import { AuthGuard } from "@/components/auth/AuthGuard";

import { routes } from "@/constants/routes";

const INSTALLER_ROLES = ["INSTALLER"] as const;

export function InstallerAuthGuard({ children }: { children: ReactNode }) {
  return (
    <AuthGuard
      allowedRoles={[...INSTALLER_ROLES]}
      loginPath={routes.auth.companyLogin}
    >
      {children}
    </AuthGuard>
  );
}
