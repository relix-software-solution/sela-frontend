import { Suspense } from "react";

import CustomerLoginClient from "./CustomerLoginClient";

import { AuthPageLoader } from "@/components/auth/AuthPageLoader";

export default function CustomerLoginPage() {
  return (
    <Suspense fallback={<AuthPageLoader label="Loading client access..." />}>
      <CustomerLoginClient />
    </Suspense>
  );
}
