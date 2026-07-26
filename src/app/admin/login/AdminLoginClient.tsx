"use client";

import { Activity, ShieldCheck } from "lucide-react";

import { AuthPortalShell } from "@/components/auth/AuthPortalShell";
import { PortalLoginForm } from "@/components/auth/PortalLoginForm";
import { PortalLoginRedirectGuard } from "@/components/auth/PortalLoginRedirectGuard";

export default function AdminLoginClient() {
  return (
    <PortalLoginRedirectGuard portal="ADMIN">
      <AuthPortalShell
        variant="admin"
        portalLabel="SELA Administration"
        title="Secure platform administration."
        description="Manage companies, users, approvals, advertising inventory, and platform operations through the dedicated SELA administration portal."
        backHref="/"
        backLabel="Website"
        securityNote="This restricted portal accepts verified SELA administrators only."
        features={[
          {
            icon: ShieldCheck,
            title: "Restricted access",
            description:
              "Administrator roles are verified before opening the dashboard.",
          },
          {
            icon: Activity,
            title: "Platform oversight",
            description: "Review and manage critical SELA platform operations.",
          },
        ]}
      >
        <PortalLoginForm portal="ADMIN" />
      </AuthPortalShell>
    </PortalLoginRedirectGuard>
  );
}
