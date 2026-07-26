import { Suspense } from "react";

import AdminLoginClient from "./AdminLoginClient";
import { AuthPageLoader } from "@/components/auth/AuthPageLoader";

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={<AuthPageLoader label="Loading secure administration..." />}
    >
      <AdminLoginClient />
    </Suspense>
  );
}
