import type { ReactNode } from "react";

import { CompanyAuthGuard } from "@/components/auth/CompanyAuthGuard";

export default function PartnerLayout({ children }: { children: ReactNode }) {
  return <CompanyAuthGuard>{children}</CompanyAuthGuard>;
}
