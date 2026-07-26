import type { ReactNode } from "react";

import { AuthGuard } from "@/components/auth/AuthGuard";

import { routes } from "@/constants/routes";

const ADMIN_ROLES = ["SUPER_ADMIN"] as const;

export function AdminAuthGuard({ children }: { children: ReactNode }) {
  return (
    <AuthGuard
      allowedRoles={[...ADMIN_ROLES]}
      loginPath={routes.auth.adminLogin}
    >
      {children}
    </AuthGuard>
  );
}
