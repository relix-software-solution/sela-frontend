"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  BellRing,
  Building2,
  CheckCheck,
  ChevronDown,
  Loader2,
  LogOut,
  Menu,
  Search,
  Sparkles,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { routes } from "@/constants/routes";
import { useAuthStore } from "@/stores/auth.store";
import {
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useNotificationsQuery,
} from "@/features/notifications/notifications.hooks";
import type { Notification } from "@/types/notification";
import { cn } from "@/lib/utils";

type DashboardTopbarProps = {
  variant: "super-admin" | "partner" | "installer";
  title: string;
  description: string;
  onOpenSidebar: () => void;
};

export function DashboardTopbar({
  variant,
  title,
  description,
  onOpenSidebar,
}: DashboardTopbarProps) {
  const router = useRouter();

  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");

  const notificationRef = useRef<HTMLDivElement | null>(null);
  const accountRef = useRef<HTMLDivElement | null>(null);

  const notificationsQuery = useNotificationsQuery({
    page: 1,
    limit: 6,
    unreadOnly: true,
  });

  const markReadMutation = useMarkNotificationReadMutation();
  const markAllReadMutation = useMarkAllNotificationsReadMutation();

  const notifications = notificationsQuery.data?.data ?? [];
  const unreadCount =
    notificationsQuery.data?.meta?.total ??
    notificationsQuery.data?.data?.length ??
    0;

  const isSuperAdmin = variant === "super-admin";
  const companyBrand = getCompanyBrand(user);

  const accountName = isSuperAdmin
    ? "SELA"
    : companyBrand.name || user?.fullName || "SELA Company";

  const accountLogoUrl = isSuperAdmin ? "/logo.png" : companyBrand.logoUrl;
  const userInitial = accountName.charAt(0)?.toUpperCase() || "S";

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;

      if (
        notificationRef.current &&
        !notificationRef.current.contains(target)
      ) {
        setIsNotificationsOpen(false);
      }

      if (accountRef.current && !accountRef.current.contains(target)) {
        setIsAccountOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  async function handleMarkRead(notification: Notification) {
    if (notification.isRead) return;

    await markReadMutation.mutateAsync(notification.id);
  }

  async function handleMarkAllRead() {
    await markAllReadMutation.mutateAsync();
  }

  function handleLogout() {
    logout();
    setIsAccountOpen(false);
    router.push(routes.login);
  }

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const value = searchValue.trim();

    if (!value) return;

    console.log("Dashboard search:", value);
  }

  return (
    <header
      className={cn(
        "relative z-30 shrink-0 overflow-visible border-b px-4 py-3 backdrop-blur-2xl sm:px-5 lg:px-6",
        isSuperAdmin
          ? "border-white/10 bg-[linear-gradient(90deg,#08182C_0%,#08182C_22%,#0A1F3A_58%,#0D2748_100%)]"
          : "border-[#F5A623]/20 bg-[linear-gradient(90deg,#122B4E_0%,#122B4E_22%,#0B1F39_58%,#D97706_100%)]",
      )}
    >
      {isSuperAdmin ? (
        <>
          <div className="pointer-events-none absolute left-[36%] top-[-90px] h-56 w-56 rounded-full bg-[#F5A623]/10 blur-3xl" />
          <div className="pointer-events-none absolute right-20 top-[-100px] h-56 w-56 rounded-full bg-[#2D4F7F]/35 blur-3xl" />
        </>
      ) : (
        <>
          <div className="pointer-events-none absolute left-[42%] top-[-120px] h-64 w-64 rounded-full bg-[#F5A623]/16 blur-3xl" />
          <div className="pointer-events-none absolute right-24 top-[-100px] h-60 w-60 rounded-full bg-[#F5A623]/18 blur-3xl" />
          <div className="pointer-events-none absolute left-[18%] top-[-120px] h-64 w-64 rounded-full bg-[#2D4F7F]/28 blur-3xl" />
        </>
      )}

      <div className="relative grid grid-cols-[auto_1fr_auto] items-center gap-3 xl:grid-cols-[minmax(240px,360px)_1fr_auto]">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenSidebar}
            className={cn(
              "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl shadow-sm transition hover:-translate-y-0.5 lg:hidden",
              isSuperAdmin
                ? "bg-white/10 text-white hover:bg-white/16"
                : "bg-[#F5A623] text-[#071527] shadow-black/15 hover:bg-[#F7B642]",
            )}
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="shrink-0 lg:hidden">
            {isSuperAdmin ? (
              <div className="rounded-2xl border border-white/10 bg-white/[0.06] px-2 py-1.5 backdrop-blur-xl">
                <BrandLogo compact />
              </div>
            ) : (
              <div className="rounded-2xl border border-white/10 bg-white/[0.92] px-2 py-1.5 backdrop-blur-xl">
                <BrandLogo compact />
              </div>
            )}
          </div>

          <div className="hidden min-w-0 xl:block">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-xl font-black tracking-tight text-white">
                {title}
              </h1>

              <span className="rounded-full bg-[#F5A623] px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-[#071527]">
                Live
              </span>
            </div>

            <p
              className={cn(
                "mt-1 truncate text-xs font-medium",
                isSuperAdmin ? "text-white/58" : "text-white/68",
              )}
            >
              {description}
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSearchSubmit}
          className={cn(
            "mx-auto hidden w-full max-w-3xl items-center gap-3 rounded-[1.35rem] border px-4 py-3 shadow-sm transition md:flex",
            isSuperAdmin
              ? "border-white/10 bg-white/[0.08] focus-within:border-[#F5A623]/55 focus-within:bg-white/[0.12] focus-within:ring-4 focus-within:ring-[#F5A623]/10"
              : "border-[#F5A623]/25 bg-white/[0.08] shadow-black/10 focus-within:border-[#F5A623]/55 focus-within:bg-white/[0.12] focus-within:ring-4 focus-within:ring-[#F5A623]/10",
          )}
        >
          <Search
            className={cn(
              "h-5 w-5 shrink-0",
              isSuperAdmin ? "text-white/48" : "text-white/58",
            )}
          />

          <input
            value={searchValue}
            onChange={(event) => setSearchValue(event.target.value)}
            placeholder="Search companies, billboards, bookings..."
            className={cn(
              "min-w-0 flex-1 bg-transparent text-sm font-semibold outline-none",
              isSuperAdmin
                ? "text-white placeholder:text-white/42"
                : "text-white placeholder:text-white/48",
            )}
          />

          {searchValue && (
            <button
              type="button"
              onClick={() => setSearchValue("")}
              className={cn(
                "rounded-full px-2.5 py-1 text-[11px] font-black transition",
                isSuperAdmin
                  ? "bg-white/10 text-white/72 hover:bg-white/16 hover:text-white"
                  : "bg-[#F5A623]/18 text-[#F5A623] hover:bg-[#F5A623] hover:text-[#071527]",
              )}
            >
              Clear
            </button>
          )}
        </form>

        <div className="flex shrink-0 items-center justify-end gap-2 sm:gap-3">
          <div ref={notificationRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setIsAccountOpen(false);
                setIsNotificationsOpen((value) => !value);
              }}
              className={cn(
                "relative flex h-11 w-11 items-center justify-center rounded-2xl shadow-sm transition hover:-translate-y-0.5",
                isSuperAdmin
                  ? "bg-white/10 text-white hover:bg-white/16"
                  : "bg-[#F5A623]/18 text-white hover:bg-[#F5A623] hover:text-[#071527]",
              )}
              aria-label="Notifications"
            >
              {unreadCount > 0 ? (
                <BellRing className="h-5 w-5" />
              ) : (
                <Bell className="h-5 w-5" />
              )}

              {unreadCount > 0 && (
                <span
                  className={cn(
                    "absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F5A623] px-1 text-[10px] font-black text-[#071527] ring-4",
                    isSuperAdmin ? "ring-[#08182C]" : "ring-[#122B4E]",
                  )}
                >
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {isNotificationsOpen && (
              <div className="absolute right-0 top-14 z-50 w-[min(92vw,420px)] overflow-hidden rounded-[1.75rem] border border-white/70 bg-white/95 shadow-2xl shadow-[#071527]/18 backdrop-blur-2xl">
                <div className="border-b border-slate-100 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-black uppercase tracking-[0.2em] text-[#F5A623]">
                        Notifications
                      </p>

                      <h3 className="mt-1 text-lg font-black text-[#071527]">
                        Activity center
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      disabled={
                        markAllReadMutation.isPending || unreadCount === 0
                      }
                      className="flex items-center gap-1.5 rounded-2xl bg-[#122B4E] px-3 py-2 text-xs font-black text-white transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {markAllReadMutation.isPending ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <CheckCheck className="h-3.5 w-3.5" />
                      )}
                      Read all
                    </button>
                  </div>
                </div>

                <div className="sela-scrollbar max-h-90 overflow-y-auto">
                  {notificationsQuery.isLoading && (
                    <div className="flex min-h-44 items-center justify-center">
                      <Loader2 className="h-5 w-5 animate-spin text-[#F5A623]" />
                    </div>
                  )}

                  {notificationsQuery.isError && (
                    <div className="p-5 text-center">
                      <p className="font-black text-[#071527]">
                        Could not load notifications
                      </p>

                      <p className="mt-2 text-sm leading-6 text-slate-500">
                        Check your session or backend connection.
                      </p>
                    </div>
                  )}

                  {!notificationsQuery.isLoading &&
                    !notificationsQuery.isError &&
                    notifications.length === 0 && (
                      <div className="p-6 text-center">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F5A623]/15 text-[#122B4E]">
                          <Bell className="h-6 w-6" />
                        </div>

                        <p className="mt-4 font-black text-[#071527]">
                          No notifications yet
                        </p>

                        <p className="mt-2 text-sm leading-6 text-slate-500">
                          Billboard submissions and booking updates will appear
                          here.
                        </p>
                      </div>
                    )}

                  {!notificationsQuery.isLoading &&
                    !notificationsQuery.isError &&
                    notifications.map((notification) => (
                      <button
                        key={notification.id}
                        type="button"
                        onClick={() => handleMarkRead(notification)}
                        className="grid w-full grid-cols-[auto_1fr] gap-3 border-b border-slate-100 p-4 text-left transition last:border-b-0 hover:bg-[#F7F8FA]"
                      >
                        <span
                          className={cn(
                            "mt-1 flex h-10 w-10 items-center justify-center rounded-2xl",
                            notification.isRead
                              ? "bg-[#122B4E]/8 text-[#122B4E]"
                              : "bg-[#F5A623] text-[#071527]",
                          )}
                        >
                          {notification.isRead ? (
                            <Bell className="h-4 w-4" />
                          ) : (
                            <BellRing className="h-4 w-4" />
                          )}
                        </span>

                        <span className="min-w-0">
                          <span className="flex items-center gap-2">
                            <span className="truncate text-sm font-black text-[#071527]">
                              {notification.title ||
                                getFallbackTitle(notification.type)}
                            </span>

                            {!notification.isRead && (
                              <span className="h-2 w-2 shrink-0 rounded-full bg-[#F5A623]" />
                            )}
                          </span>

                          <span className="mt-1 line-clamp-2 block text-sm leading-6 text-slate-500">
                            {notification.message || "No message provided."}
                          </span>

                          <span className="mt-2 block text-xs font-bold text-slate-400">
                            {formatDateTime(notification.createdAt)}
                          </span>
                        </span>
                      </button>
                    ))}
                </div>

                {user?.role === "SUPER_ADMIN" && (
                  <div className="border-t border-slate-100 p-3">
                    <Link
                      href={routes.superAdmin.notifications}
                      onClick={() => setIsNotificationsOpen(false)}
                      className="flex items-center justify-center rounded-2xl bg-[#122B4E]/5 px-4 py-3 text-sm font-black text-[#122B4E] transition hover:bg-[#F5A623]/15"
                    >
                      View full notification center
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>

          <div ref={accountRef} className="relative hidden sm:block">
            <button
              type="button"
              onClick={() => {
                setIsNotificationsOpen(false);
                setIsAccountOpen((value) => !value);
              }}
              className={cn(
                "flex items-center gap-3 rounded-[1.35rem] border px-3 py-2 shadow-sm transition hover:-translate-y-0.5",
                isSuperAdmin
                  ? "border-white/10 bg-white/[0.08] hover:bg-white/[0.12]"
                  : "border-[#F5A623]/25 bg-white/[0.08] shadow-black/10 hover:bg-white/[0.12]",
              )}
            >
              <AccountAvatar
                name={accountName}
                logoUrl={accountLogoUrl}
                userInitial={userInitial}
                isSuperAdmin={isSuperAdmin}
              />

              <div className="min-w-0 text-left leading-tight">
                <p className="max-w-40 truncate text-sm font-black text-white">
                  {accountName}
                </p>

                <p
                  className={cn(
                    "mt-0.5 max-w-40 truncate text-xs font-bold",
                    isSuperAdmin ? "text-white/55" : "text-white/62",
                  )}
                >
                  {user?.role || "Dashboard"}
                </p>
              </div>

              <ChevronDown
                className={cn(
                  "h-4 w-4 transition",
                  isAccountOpen && "rotate-180",
                  isSuperAdmin ? "text-white/45" : "text-white/55",
                )}
              />
            </button>

            {isAccountOpen && (
              <div className="absolute right-0 top-14 z-50 w-64 overflow-hidden rounded-[1.35rem] border border-white/70 bg-white/95 shadow-2xl shadow-[#071527]/18 backdrop-blur-2xl">
                <div className="border-b border-slate-100 p-4">
                  <div className="flex items-center gap-3">
                    <AccountAvatar
                      name={accountName}
                      logoUrl={accountLogoUrl}
                      userInitial={userInitial}
                      isSuperAdmin={isSuperAdmin}
                    />

                    <div className="min-w-0">
                      <p className="truncate text-sm font-black text-[#071527]">
                        {accountName}
                      </p>

                      <p className="mt-0.5 truncate text-xs font-bold text-slate-500">
                        {user?.role || "Dashboard"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-2">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 rounded-[1rem] px-3 py-3 text-left text-sm font-black text-red-500 transition hover:bg-red-50"
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-500/10">
                      <LogOut className="h-4 w-4" />
                    </span>
                    Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="relative mt-3 flex items-center justify-between gap-3 md:hidden">
        <div className="min-w-0">
          <h1 className="truncate text-xl font-black tracking-tight text-white">
            {title}
          </h1>

          <p
            className={cn(
              "mt-1 line-clamp-1 text-xs font-medium",
              isSuperAdmin ? "text-white/58" : "text-white/68",
            )}
          >
            {description}
          </p>
        </div>

        <div
          className={cn(
            "flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-xs font-black shadow-sm",
            isSuperAdmin
              ? "bg-white/10 text-white"
              : "bg-[#F5A623]/18 text-white",
          )}
        >
          <Sparkles className="h-3.5 w-3.5 text-[#F5A623]" />
          Live
        </div>
      </div>
    </header>
  );
}

function AccountAvatar({
  name,
  logoUrl,
  userInitial,
  isSuperAdmin,
}: {
  name: string;
  logoUrl?: string | null;
  userInitial: string;
  isSuperAdmin: boolean;
}) {
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#F5A623] text-sm font-black text-[#071527] shadow-lg shadow-black/15">
      {logoUrl ? (
        <img
          src={logoUrl}
          alt={`${name} logo`}
          className="h-full w-full bg-white object-contain p-1"
        />
      ) : isSuperAdmin ? (
        userInitial
      ) : (
        <Building2 className="h-5 w-5" />
      )}
    </div>
  );
}

function getFallbackTitle(type?: string) {
  if (!type) return "Notification";

  return type
    .split("_")
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(" ");
}

function formatDateTime(value?: string) {
  if (!value) return "Just now";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

type UserWithCompanyBrand = {
  fullName?: string | null;
  companyName?: string | null;
  companyLogoUrl?: string | null;
  logoUrl?: string | null;
  company?: {
    name?: string | null;
    logoUrl?: string | null;
    logo?: string | null;
  } | null;
};

function getCompanyBrand(user: unknown) {
  const data = user as UserWithCompanyBrand | null | undefined;

  return {
    name: data?.company?.name ?? data?.companyName ?? null,
    logoUrl:
      data?.company?.logoUrl ??
      data?.companyLogoUrl ??
      data?.company?.logo ??
      data?.logoUrl ??
      null,
  };
}
