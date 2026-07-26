"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Building2,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  Landmark,
  LayoutDashboard,
  LogOut,
  Percent,
  RadioTower,
  Users,
  X,
  ClipboardList,
  HardHat,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { cn } from "@/lib/utils";
import { routes } from "@/constants/routes";
import { useAuthStore } from "@/stores/auth.store";
import {
  getUserServiceTypes,
  hasCompanyService,
} from "@/lib/company-service-access";

type DashboardSidebarProps = {
  variant: "super-admin" | "partner" | "installer";
  mobile?: boolean;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onNavigate?: () => void;
};

const superAdminLinks = [
  {
    title: "Overview",
    href: routes.superAdmin.overview,
    icon: LayoutDashboard,
  },
  {
    title: "Companies",
    href: routes.superAdmin.companies,
    icon: Building2,
  },
  {
    title: "Users",
    href: routes.superAdmin.users,
    icon: Users,
  },
  {
    title: "Billboards",
    href: routes.superAdmin.billboards,
    icon: RadioTower,
  },
  {
    title: "Exhibitions",
    href: routes.superAdmin.exhibitions,
    icon: Landmark,
  },
  {
    title: "Bookings",
    href: routes.superAdmin.bookings,
    icon: CalendarCheck,
  },

  {
    title: "Notifications",
    href: routes.superAdmin.notifications,
    icon: Bell,
  },
];

const billboardPartnerLinks = [
  {
    title: "Overview",
    href: routes.partner.overview,
    icon: LayoutDashboard,
  },
  {
    title: "My Billboards",
    href: routes.partner.billboards,
    icon: RadioTower,
  },
  {
    title: "Offers",
    href: routes.partner.offers,
    icon: Percent,
  },
  {
    title: "Bookings",
    href: routes.partner.bookings,
    icon: CalendarCheck,
  },
  {
    title: "Installers",
    href: routes.partner.installers,
    icon: HardHat,
  },
  {
    title: "Installation Units",
    href: routes.partner.installationUnits,
    icon: ClipboardList,
  },
  {
    title: "Availability",
    href: routes.partner.availability,
    icon: Clock,
  },
];

const exhibitionPartnerLinks = [
  {
    title: "Overview",
    href: routes.partner.overview,
    icon: LayoutDashboard,
  },
  {
    title: "Exhibitions",
    href: routes.partner.exhibitions,
    icon: Landmark,
  },
  {
    title: "Expo Bookings",
    href: routes.partner.exhibitionBookings,
    icon: CalendarCheck,
  },
];

const installerLinks = [
  {
    title: "My Assignments",
    href: routes.installer.assignments,
    icon: ClipboardList,
  },
];

export function DashboardSidebar({
  variant,
  mobile = false,
  collapsed = false,
  onToggleCollapse,
  onNavigate,
}: DashboardSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const logout = useAuthStore((state) => state.logout);
  const user = useAuthStore((state) => state.user);

  const serviceTypes = getUserServiceTypes(user);
  const canUseBillboards = hasCompanyService(serviceTypes, "BILLBOARDS");
  const canUseExhibitions = hasCompanyService(serviceTypes, "EXHIBITIONS");

  const isCompact = collapsed && !mobile;
  const isSuperAdmin = variant === "super-admin";

  const links =
    variant === "super-admin"
      ? superAdminLinks
      : variant === "installer"
        ? installerLinks
        : canUseExhibitions && !canUseBillboards
          ? exhibitionPartnerLinks
          : canUseBillboards && !canUseExhibitions
            ? billboardPartnerLinks
            : canUseExhibitions && canUseBillboards
              ? [...billboardPartnerLinks, ...exhibitionPartnerLinks.slice(1)]
              : [
                  {
                    title: "Overview",
                    href: routes.partner.overview,
                    icon: LayoutDashboard,
                  },
                ];

  const flowTitle =
    variant === "super-admin"
      ? "SELA Flow"
      : variant === "installer"
        ? "INSTALL FLOW"
        : canUseExhibitions && !canUseBillboards
          ? "EXPO FLOW"
          : "SELA FLOW";

  const flowSubtitle =
    variant === "super-admin"
      ? "Platform workflow"
      : variant === "installer"
        ? "Installer workspace"
        : canUseExhibitions && !canUseBillboards
          ? "Exhibitions workflow"
          : "Smart ads workflow";

  const flowDescription =
    variant === "super-admin"
      ? "Companies create billboards and exhibitions, admins approve, and customers request bookings."
      : variant === "installer"
        ? "View assigned installation tasks, start work, upload evidence, and track approvals."
        : canUseExhibitions && !canUseBillboards
          ? "Companies create exhibitions, upload floor plans, manage booths, and respond to expo bookings."
          : "Companies create billboards, manage availability, and respond to customer bookings.";

  function handleLogout() {
    logout();
    router.push(routes.login);
    onNavigate?.();
  }

  return (
    <aside
      className={cn(
        "relative z-40 h-screen shrink-0 overflow-hidden border-0 backdrop-blur-2xl transition-[width] duration-300",
        "before:pointer-events-none before:absolute before:inset-y-0 before:-right-px before:z-20 before:w-1",
        isSuperAdmin
          ? "bg-[linear-gradient(180deg,#08182C_0%,#0A1F3A_42%,#0D2748_100%)] before:bg-[#08182C]"
          : "bg-[linear-gradient(180deg,#122B4E_0%,#0B1F39_38%,#D97706_100%)] before:bg-[#122B4E]",
        isCompact ? "w-23" : "w-73",
        mobile ? "block w-73 shadow-2xl" : "hidden lg:block",
      )}
    >
      {isSuperAdmin ? (
        <>
          <div className="pointer-events-none absolute -left-28 top-8 h-64 w-64 rounded-full bg-[#F5A623]/16 blur-3xl" />
          <div className="pointer-events-none absolute -right-28 bottom-24 h-72 w-72 rounded-full bg-[#2D4F7F]/35 blur-3xl" />
        </>
      ) : (
        <>
          <div className="pointer-events-none absolute -left-28 top-4 h-72 w-72 rounded-full bg-[#F5A623]/22 blur-3xl" />
          <div className="pointer-events-none absolute -right-24 top-48 h-72 w-72 rounded-full bg-[#2D4F7F]/45 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-28 left-4 h-80 w-80 rounded-full bg-[#F5A623]/28 blur-3xl" />
        </>
      )}

      <div className="relative z-30 flex h-full flex-col">
        <div className={cn("shrink-0 pb-4 pt-5", isCompact ? "px-4" : "px-6")}>
          <div
            className={cn(
              "flex items-center gap-3",
              isCompact ? "justify-center" : "justify-between",
            )}
          >
            <div
              className={cn(
                "flex items-center rounded-[1.5rem] border border-white/10 bg-white/[0.92] backdrop-blur-xl shadow-lg shadow-black/10",
                isCompact ? "justify-center p-2" : "h-[80px] px-4",
              )}
            >
              <BrandLogo compact={isCompact} />
            </div>

            {mobile && (
              <button
                type="button"
                onClick={onNavigate}
                className={cn(
                  "flex h-10 w-10 items-center justify-center rounded-2xl shadow-lg transition hover:-translate-y-0.5",
                  isSuperAdmin
                    ? "bg-white/12 text-white shadow-black/20 hover:bg-white/18"
                    : "bg-[#F5A623] text-[#071527] shadow-black/20 hover:bg-[#F7B642]",
                )}
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            )}

            {!mobile && !isCompact && (
              <button
                type="button"
                onClick={onToggleCollapse}
                className={cn(
                  "flex h-10 w-10 items-center justify-center rounded-2xl shadow-sm transition hover:-translate-y-0.5",
                  isSuperAdmin
                    ? "bg-white/10 text-white hover:bg-white/16"
                    : "bg-white text-[#122B4E] hover:bg-[#F5A623] hover:text-[#071527]",
                )}
                aria-label="Collapse sidebar"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>

        {isCompact && !mobile && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className={cn(
              "mx-auto mb-3 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl shadow-sm transition hover:-translate-y-0.5",
              isSuperAdmin
                ? "bg-white/10 text-white hover:bg-white/16"
                : "bg-white text-[#122B4E] hover:bg-[#F5A623] hover:text-[#071527]",
            )}
            aria-label="Expand sidebar"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        )}

        <div
          className={cn(
            "sela-scrollbar relative min-h-0 flex-1 overflow-y-auto pb-4",
            isCompact ? "px-3" : "px-4",
          )}
        >
          {!isCompact && (
            <div className="mb-3 px-3">
              <p
                className={cn(
                  "text-[10px] font-black uppercase tracking-[0.24em]",
                  isSuperAdmin ? "text-white/40" : "text-white/50",
                )}
              >
                Workspace
              </p>
            </div>
          )}

          <nav className="space-y-1.5">
            {links.map((link) => {
              const Icon = link.icon;

              const isOverviewLink =
                link.href === routes.superAdmin.overview ||
                link.href === routes.partner.overview ||
                link.href === routes.installer.assignments;

              const isActive = isOverviewLink
                ? pathname === link.href
                : pathname === link.href ||
                  pathname.startsWith(`${link.href}/`);

              return (
                <Link
                  key={`${link.title}-${link.href}`}
                  href={link.href}
                  onClick={onNavigate}
                  title={isCompact ? link.title : undefined}
                  className={cn(
                    "group relative flex items-center rounded-[1.15rem] text-sm font-black transition-all duration-200",
                    isCompact
                      ? "justify-center px-0 py-2.5"
                      : "gap-3 px-3 py-2.5",
                    isSuperAdmin
                      ? isActive
                        ? "bg-white text-[#071527] shadow-lg shadow-black/15"
                        : "text-white/72 hover:bg-white/10 hover:text-white"
                      : isActive
                        ? "bg-white text-[#122B4E] shadow-xl shadow-black/15"
                        : "text-white/76 hover:bg-white/10 hover:text-white",
                  )}
                >
                  {isActive && (
                    <span className="absolute -left-1 top-1/2 h-6 w-1 -translate-y-1/2 rounded-full bg-[#F5A623]" />
                  )}

                  <span
                    className={cn(
                      "flex shrink-0 items-center justify-center rounded-2xl transition-all duration-200",
                      isCompact ? "h-10 w-10" : "h-9 w-9",
                      isSuperAdmin
                        ? isActive
                          ? "bg-[#122B4E] text-[#F5A623]"
                          : "bg-white/8 text-white/78 group-hover:bg-white/14 group-hover:text-[#F5A623]"
                        : isActive
                          ? "bg-[#122B4E] text-[#F5A623]"
                          : "bg-white/10 text-white/80 group-hover:bg-[#F5A623] group-hover:text-[#071527]",
                    )}
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </span>

                  {!isCompact && <span className="truncate">{link.title}</span>}
                </Link>
              );
            })}
          </nav>

          {!isCompact && (
            <div
              className={cn(
                "mt-6 rounded-3xl p-4 shadow-xl",
                isSuperAdmin
                  ? "border border-white/10 bg-white/[0.08] text-white shadow-black/15 backdrop-blur-xl"
                  : "border border-[#F5A623]/25 bg-[#071527]/38 text-white shadow-black/20 backdrop-blur-xl",
              )}
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#F5A623] text-[#071527]">
                  {canUseExhibitions && !canUseBillboards ? (
                    <Landmark className="h-4.5 w-4.5" />
                  ) : (
                    <RadioTower className="h-4.5 w-4.5" />
                  )}
                </div>

                <div>
                  <p className="text-[11px] font-black uppercase tracking-[0.22em] text-[#F5A623]">
                    {flowTitle}
                  </p>

                  <p className="mt-0.5 text-xs font-semibold text-white/58">
                    {flowSubtitle}
                  </p>
                </div>
              </div>

              <p className="mt-4 text-sm leading-6 text-white/76">
                {flowDescription}
              </p>
            </div>
          )}
        </div>

        <div
          className={cn(
            "shrink-0 border-t py-3 backdrop-blur-xl",
            isSuperAdmin
              ? "border-white/10 bg-white/[0.04]"
              : "border-[#F5A623]/20 bg-[#071527]/28",
            isCompact ? "px-3" : "px-4",
          )}
        >
          <button
            type="button"
            onClick={handleLogout}
            title={isCompact ? "Logout" : undefined}
            className={cn(
              "group flex w-full items-center rounded-[1.15rem] text-sm font-black transition-all duration-200",
              isCompact ? "justify-center px-0 py-2.5" : "gap-3 px-3 py-2.5",
              isSuperAdmin
                ? "text-red-300 hover:bg-red-500/12 hover:text-red-200"
                : "text-white/82 hover:bg-white/10 hover:text-white",
            )}
          >
            <span
              className={cn(
                "flex items-center justify-center rounded-2xl transition",
                isCompact ? "h-10 w-10" : "h-9 w-9",
                isSuperAdmin
                  ? "bg-red-400/12 text-red-300 group-hover:bg-red-400/18"
                  : "bg-[#F5A623]/18 text-[#F5A623] group-hover:bg-[#F5A623] group-hover:text-[#071527]",
              )}
            >
              <LogOut className="h-4.5 w-4.5" />
            </span>

            {!isCompact && <span>Logout</span>}
          </button>
        </div>
      </div>
    </aside>
  );
}
