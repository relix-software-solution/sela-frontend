"use client";

import { Building2, RadioTower } from "lucide-react";

import { AuthPortalShell } from "@/components/auth/AuthPortalShell";
import { PortalLoginForm } from "@/components/auth/PortalLoginForm";
import { PortalLoginRedirectGuard } from "@/components/auth/PortalLoginRedirectGuard";

export default function CompanyLoginClient() {
  return (
    <PortalLoginRedirectGuard portal="COMPANY">
      <AuthPortalShell
        variant="company"
        portalLabel="SELA Company Portal"
        title="Manage your company workspace with clarity."
        description="Access your approved advertising inventory, bookings, availability, and company operations from one organized dashboard."
        backHref="/"
        backLabel="Website"
        securityNote="Only approved company and field-team accounts can access this portal."
        features={[
          {
            icon: Building2,
            title: "Company workspace",
            description:
              "Keep your inventory and operations organized in one place.",
          },
          {
            icon: RadioTower,
            title: "Campaign management",
            description: "Manage availability, media, and booking workflows.",
          },
        ]}
      >
        <PortalLoginForm portal="COMPANY" />
      </AuthPortalShell>
    </PortalLoginRedirectGuard>
  );
}
