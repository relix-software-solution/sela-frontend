"use client";

import { useState, type ReactNode } from "react";
import { DashboardSidebar } from "./DashboardSidebar";
import { DashboardTopbar } from "./DashboardTopbar";
import { cn } from "@/lib/utils";

type DashboardShellProps = {
  children: ReactNode;
  variant: "super-admin" | "partner" | "installer";
  title: string;
  description: string;
};

export function DashboardShell({
  children,
  variant,
  title,
  description,
}: DashboardShellProps) {
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  const isSuperAdmin = variant === "super-admin";

  return (
    <div
      className={cn(
        "h-screen overflow-hidden",
        isSuperAdmin ? "bg-[#08182C]" : "bg-[#122B4E]",
      )}
    >
      <div className="flex h-full gap-0">
        <DashboardSidebar
          variant={variant}
          collapsed={isCollapsed}
          onToggleCollapse={() => setIsCollapsed((value) => !value)}
        />

        {isMobileSidebarOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <button
              aria-label="Close sidebar"
              onClick={() => setIsMobileSidebarOpen(false)}
              className="absolute inset-0 bg-[#071527]/50 backdrop-blur-sm"
            />

            <div className="relative h-full w-[86%] max-w-73">
              <DashboardSidebar
                variant={variant}
                mobile
                onNavigate={() => setIsMobileSidebarOpen(false)}
              />
            </div>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <DashboardTopbar
            variant={variant}
            title={title}
            description={description}
            onOpenSidebar={() => setIsMobileSidebarOpen(true)}
          />

          <main className="sela-scrollbar flex-1 overflow-y-auto bg-[#F7F8FA] px-4 py-6 sm:px-6 lg:rounded-tl-4xl lg:px-8">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
