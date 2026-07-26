"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Store } from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { GlassCard } from "@/components/ui/GlassCard";
import { routes } from "@/constants/routes";
import { useAuthStore } from "@/stores/auth.store";
import {
  getUserServiceTypes,
  hasCompanyService,
} from "@/lib/company-service-access";

export default function PartnerPage() {
  const router = useRouter();

  const user = useAuthStore((state) => state.user);
  const hasHydrated = useAuthStore((state) => state.hasHydrated);

  const serviceTypes = getUserServiceTypes(user);

  const canUseBillboards = hasCompanyService(serviceTypes, "BILLBOARDS");
  const canUseExhibitions = hasCompanyService(serviceTypes, "EXHIBITIONS");

  useEffect(() => {
    if (!hasHydrated) return;

    if (canUseExhibitions && !canUseBillboards) {
      router.replace(routes.partner.exhibitions);
      return;
    }

    if (canUseBillboards && !canUseExhibitions) {
      router.replace(routes.partner.billboards);
      return;
    }

    if (canUseExhibitions && canUseBillboards) {
      router.replace(routes.partner.exhibitions);
    }
  }, [canUseBillboards, canUseExhibitions, hasHydrated, router]);

  if (!hasHydrated) {
    return (
      <DashboardShell
        variant="partner"
        title="Partner Workspace"
        description="Preparing your workspace."
      >
        <FullCenterLoader label="Loading workspace..." />
      </DashboardShell>
    );
  }

  if (canUseBillboards || canUseExhibitions) {
    return (
      <DashboardShell
        variant="partner"
        title="Partner Workspace"
        description="Opening your service workspace."
      >
        <FullCenterLoader label="Opening workspace..." />
      </DashboardShell>
    );
  }

  return <NoServiceDashboard />;
}

function FullCenterLoader({ label }: { label: string }) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="flex items-center gap-3 rounded-3xl bg-white px-5 py-4 shadow-sm">
        <Loader2 className="h-5 w-5 animate-spin text-[#F5A623]" />
        <p className="text-sm font-black text-[#122B4E]">{label}</p>
      </div>
    </div>
  );
}

function NoServiceDashboard() {
  return (
    <DashboardShell
      variant="partner"
      title="Partner Workspace"
      description="The login user is missing company service access."
    >
      <div className="flex min-h-[60vh] items-center justify-center">
        <GlassCard className="max-w-xl text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-[#F5A623]/15 text-[#122B4E]">
            <Store className="h-8 w-8" />
          </div>

          <h2 className="mt-5 text-2xl font-black text-[#071527]">
            No service access
          </h2>

          <p className="mt-3 text-sm leading-6 text-slate-500">
            The login response does not include this company service access.
            Backend must return company.serviceSubscriptions or
            company.serviceTypes in the login user.
          </p>
        </GlassCard>
      </div>
    </DashboardShell>
  );
}
