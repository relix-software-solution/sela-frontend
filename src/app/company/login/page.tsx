import { Suspense } from "react";

import CompanyLoginClient from "./CompanyLoginClient";
import { AuthPageLoader } from "@/components/auth/AuthPageLoader";

export default function CompanyLoginPage() {
  return (
    <Suspense fallback={<AuthPageLoader label="Loading company access..." />}>
      <CompanyLoginClient />
    </Suspense>
  );
}
