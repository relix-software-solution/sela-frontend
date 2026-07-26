import type { ReactNode } from "react";

import { InstallerAuthGuard } from "@/components/auth/InstallerAuthGuard";

export default function InstallerLayout({ children }: { children: ReactNode }) {
  return <InstallerAuthGuard>{children}</InstallerAuthGuard>;
}
