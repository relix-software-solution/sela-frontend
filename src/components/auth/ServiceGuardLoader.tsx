"use client";

import { Loader2 } from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";

export function ServiceGuardLoader({ title }: { title: string }) {
  return (
    <DashboardShell
      variant="partner"
      title={title}
      description="Checking company service access."
    >
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 rounded-3xl bg-white px-5 py-4 shadow-sm">
          <Loader2 className="h-5 w-5 animate-spin text-[#F5A623]" />
          <p className="text-sm font-black text-[#122B4E]">
            Checking service access...
          </p>
        </div>
      </div>
    </DashboardShell>
  );
}
