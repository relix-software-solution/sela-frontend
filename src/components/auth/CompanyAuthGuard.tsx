import type { ReactNode } from "react";

import { AuthGuard } from "@/components/auth/AuthGuard";

import { routes } from "@/constants/routes";

const COMPANY_ROLES = ["COMPANY_ADMIN"] as const;

export function CompanyAuthGuard({ children }: { children: ReactNode }) {
  return (
    <AuthGuard
      allowedRoles={[...COMPANY_ROLES]}
      loginPath={routes.auth.companyLogin}
    >
      {children}
    </AuthGuard>
  );
}
