"use client";

import Link from "next/link";

import { useEffect, useMemo, useRef, useState } from "react";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

import {
  ArrowRight,
  Building2,
  CalendarCheck,
  ChevronDown,
  LogIn,
  LogOut,
  Menu,
  RadioTower,
  UserRound,
  X,
} from "lucide-react";

import { BrandLogo } from "@/components/ui/BrandLogo";

import { useCustomerAuthStore } from "@/stores/customer-auth.store";

import { useCustomerLogoutMutation } from "@/features/customer-auth/customer-auth.hooks";

const navLinks = [
  {
    label: "Services",
    href: "/#services",
  },

  {
    label: "About us",
    href: "/#about-us",
  },
];

export function PublicNavbar() {
  const reduceMotion = useReducedMotion();

  const [mounted, setMounted] = useState(false);

  const [mobileOpen, setMobileOpen] = useState(false);

  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const [portalMenuOpen, setPortalMenuOpen] = useState(false);

  const desktopActionsRef = useRef<HTMLDivElement | null>(null);

  const user = useCustomerAuthStore((state) => state.user);

  const isAuthenticated = useCustomerAuthStore(
    (state) => state.isAuthenticated,
  );

  const logoutMutation = useCustomerLogoutMutation();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        desktopActionsRef.current &&
        !desktopActionsRef.current.contains(event.target as Node)
      ) {
        setUserMenuOpen(false);
        setPortalMenuOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") {
        return;
      }

      setUserMenuOpen(false);
      setPortalMenuOpen(false);
      setMobileOpen(false);
    }

    document.addEventListener("mousedown", handleClickOutside);

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);

      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileOpen]);

  const displayName = useMemo(() => {
    return user?.fullName?.trim() || "Client";
  }, [user]);

  const userInitial = useMemo(() => {
    return displayName.charAt(0).toUpperCase();
  }, [displayName]);

  async function handleLogout() {
    await logoutMutation.mutateAsync().catch(() => undefined);

    setUserMenuOpen(false);
    setMobileOpen(false);
  }

  return (
    <>
      <header className="fixed inset-x-0 top-3 z-50 px-3 sm:top-4 sm:px-4">
        <nav className="mx-auto flex h-[4.75rem] max-w-7xl items-center justify-between rounded-[1.55rem] border border-white/80 bg-[linear-gradient(135deg,rgba(255,255,255,0.90),rgba(255,255,255,0.68))] px-4 shadow-[0_20px_65px_rgba(7,21,39,0.13)] ring-1 ring-white/50 backdrop-blur-2xl sm:px-5">
          <Link
            href="/"
            className="shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5A623]"
          >
            <BrandLogo />
          </Link>

          <div className="hidden items-center gap-1 lg:flex">
            {navLinks.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="rounded-2xl px-4 py-2.5 text-sm font-black text-[#58708F] transition hover:bg-[#122B4E]/6 hover:text-[#122B4E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5A623]"
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div
            ref={desktopActionsRef}
            className="relative hidden items-center gap-2 lg:flex"
          >
            {!mounted ? (
              <div className="h-11 w-28 animate-pulse rounded-2xl bg-slate-100" />
            ) : isAuthenticated && user?.role === "CUSTOMER" ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setUserMenuOpen((value) => !value);

                    setPortalMenuOpen(false);
                  }}
                  aria-expanded={userMenuOpen}
                  className="flex items-center gap-2 rounded-2xl border border-white/70 bg-white/86 px-2.5 py-2 shadow-sm transition hover:-translate-y-0.5 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5A623]"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#122B4E] text-sm font-black text-white">
                    {userInitial}
                  </span>

                  <span className="max-w-36 text-left">
                    <span className="block truncate text-sm font-black text-[#122B4E]">
                      {displayName}
                    </span>

                    <span className="block text-[11px] font-bold text-[#7B8EA8]">
                      Client
                    </span>
                  </span>

                  <ChevronDown
                    className={`h-4 w-4 text-[#7B8EA8] transition ${
                      userMenuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {userMenuOpen ? (
                    <motion.div
                      initial={
                        reduceMotion
                          ? false
                          : {
                              opacity: 0,
                              y: -8,
                              scale: 0.98,
                            }
                      }
                      animate={{
                        opacity: 1,
                        y: 0,
                        scale: 1,
                      }}
                      exit={
                        reduceMotion
                          ? undefined
                          : {
                              opacity: 0,
                              y: -6,
                              scale: 0.98,
                            }
                      }
                      transition={{
                        duration: 0.18,
                      }}
                      className="absolute right-0 top-[calc(100%+0.65rem)] z-50 w-60 overflow-hidden rounded-[1.4rem] border border-white/70 bg-white/95 p-2 shadow-2xl shadow-[#071527]/18 backdrop-blur-2xl"
                    >
                      <Link
                        href="/customer/bookings"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-black text-[#122B4E] transition hover:bg-[#F5A623]/12"
                      >
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#122B4E]/8 text-[#122B4E]">
                          <CalendarCheck className="h-4 w-4" />
                        </span>
                        My bookings
                      </Link>

                      <div className="my-1 h-px bg-slate-100" />

                      <button
                        type="button"
                        disabled={logoutMutation.isPending}
                        onClick={handleLogout}
                        className="flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-sm font-black text-red-500 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-50 text-red-500">
                          <LogOut className="h-4 w-4" />
                        </span>
                        Logout
                      </button>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setPortalMenuOpen((value) => !value);

                    setUserMenuOpen(false);
                  }}
                  aria-expanded={portalMenuOpen}
                  className="flex h-11 items-center gap-2 rounded-2xl bg-[#122B4E] px-5 text-sm font-black text-white shadow-lg shadow-[#122B4E]/20 transition hover:-translate-y-0.5 hover:bg-[#0D213D] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F5A623]/20"
                >
                  <LogIn className="h-4 w-4" />
                  Sign in
                  <ChevronDown
                    className={`h-4 w-4 transition ${
                      portalMenuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {portalMenuOpen ? (
                    <motion.div
                      initial={
                        reduceMotion
                          ? false
                          : {
                              opacity: 0,
                              y: -8,
                              scale: 0.98,
                            }
                      }
                      animate={{
                        opacity: 1,
                        y: 0,
                        scale: 1,
                      }}
                      exit={
                        reduceMotion
                          ? undefined
                          : {
                              opacity: 0,
                              y: -6,
                              scale: 0.98,
                            }
                      }
                      transition={{
                        duration: 0.18,
                      }}
                      className="absolute right-0 top-[calc(100%+0.65rem)] z-50 w-[22rem] overflow-hidden rounded-[1.5rem] border border-white/75 bg-white/95 p-2.5 shadow-2xl shadow-[#071527]/18 backdrop-blur-2xl"
                    >
                      <PortalMenuLink
                        href="/customer/login"
                        title="Client Portal"
                        description="Book and manage billboard requests."
                        icon={UserRound}
                        accentClass="bg-[#F5A623]/15 text-[#C27B0A]"
                        onClick={() => setPortalMenuOpen(false)}
                      />

                      <PortalMenuLink
                        href="/company/login"
                        title="Company Portal"
                        description="Manage company operations and inventory."
                        icon={Building2}
                        accentClass="bg-teal-500/12 text-teal-700"
                        onClick={() => setPortalMenuOpen(false)}
                      />

                      <div className="mx-2 mt-1 flex items-start gap-2 rounded-xl bg-[#F8FAFC] px-3 py-2.5 text-[11px] font-semibold leading-5 text-[#6B7D96]">
                        <RadioTower className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        Administration uses a separate restricted portal.
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#122B4E] text-white shadow-lg shadow-[#122B4E]/20 transition active:scale-95 lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        </nav>
      </header>

      <AnimatePresence>
        {mobileOpen ? (
          <motion.div
            className="fixed inset-0 z-[60] lg:hidden"
            initial={
              reduceMotion
                ? false
                : {
                    opacity: 0,
                  }
            }
            animate={{
              opacity: 1,
            }}
            exit={
              reduceMotion
                ? undefined
                : {
                    opacity: 0,
                  }
            }
          >
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute inset-0 bg-[#071527]/55 backdrop-blur-md"
              aria-label="Close menu overlay"
            />

            <motion.div
              initial={
                reduceMotion
                  ? false
                  : {
                      opacity: 0,
                      y: -18,
                      scale: 0.985,
                    }
              }
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
              }}
              exit={
                reduceMotion
                  ? undefined
                  : {
                      opacity: 0,
                      y: -12,
                      scale: 0.985,
                    }
              }
              transition={{
                duration: 0.22,
              }}
              className="absolute left-3 right-3 top-3 max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-[1.8rem] border border-white/70 bg-white/95 shadow-2xl shadow-[#071527]/25 backdrop-blur-2xl sm:left-4 sm:right-4 sm:top-4"
            >
              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white/90 px-5 py-4 backdrop-blur-xl">
                <BrandLogo compact />

                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#122B4E]/6 text-[#122B4E] transition active:scale-95"
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="p-4">
                {mounted && isAuthenticated && user?.role === "CUSTOMER" ? (
                  <div className="mb-4 flex items-center gap-3 rounded-2xl border border-slate-100 bg-[#F8FAFC] p-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#122B4E] text-sm font-black text-white">
                      {userInitial}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate font-black text-[#122B4E]">
                        {displayName}
                      </p>

                      <p className="text-sm font-semibold text-[#7B8EA8]">
                        Client account
                      </p>
                    </div>
                  </div>
                ) : null}

                <div className="space-y-2">
                  {navLinks.map((item) => (
                    <Link
                      key={item.label}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center justify-between rounded-2xl bg-[#F8FAFC] px-4 py-3.5 text-sm font-black text-[#122B4E] transition active:scale-[0.99]"
                    >
                      {item.label}

                      <ArrowRight className="h-4 w-4 text-[#7B8EA8]" />
                    </Link>
                  ))}
                </div>

                <div className="my-4 h-px bg-slate-100" />

                {mounted && isAuthenticated && user?.role === "CUSTOMER" ? (
                  <div className="grid gap-2">
                    <Link
                      href="/customer/bookings"
                      onClick={() => setMobileOpen(false)}
                      className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#122B4E] text-sm font-black text-white shadow-lg shadow-[#122B4E]/20"
                    >
                      <CalendarCheck className="h-4 w-4" />
                      My bookings
                    </Link>

                    <button
                      type="button"
                      disabled={logoutMutation.isPending}
                      onClick={handleLogout}
                      className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-red-50 text-sm font-black text-red-500 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <LogOut className="h-4 w-4" />
                      Logout
                    </button>
                  </div>
                ) : (
                  <div className="grid gap-3">
                    <MobilePortalLink
                      href="/customer/login"
                      title="Client Portal"
                      description="Book billboard campaigns"
                      icon={UserRound}
                      onClick={() => setMobileOpen(false)}
                    />

                    <MobilePortalLink
                      href="/company/login"
                      title="Company Portal"
                      description="Manage company operations"
                      icon={Building2}
                      onClick={() => setMobileOpen(false)}
                    />

                    <Link
                      href="/billboards"
                      onClick={() => setMobileOpen(false)}
                      className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#122B4E] text-sm font-black text-white shadow-lg shadow-[#122B4E]/20"
                    >
                      Explore billboards
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}

function PortalMenuLink({
  href,
  title,
  description,
  icon: Icon,
  accentClass,
  onClick,
}: {
  href: string;
  title: string;
  description: string;
  icon: typeof UserRound;
  accentClass: string;
  onClick: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="group flex items-center gap-3 rounded-[1.1rem] p-3 transition hover:bg-[#F8FAFC]"
    >
      <span
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[0.9rem] ${accentClass}`}
      >
        <Icon className="h-5 w-5" />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block text-sm font-black text-[#122B4E]">{title}</span>

        <span className="mt-0.5 block text-xs font-semibold leading-5 text-[#7B8EA8]">
          {description}
        </span>
      </span>

      <ArrowRight className="h-4 w-4 shrink-0 text-[#94A3B8] transition group-hover:translate-x-0.5 group-hover:text-[#122B4E]" />
    </Link>
  );
}

function MobilePortalLink({
  href,
  title,
  description,
  icon: Icon,
  onClick,
}: {
  href: string;
  title: string;
  description: string;
  icon: typeof UserRound;
  onClick: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="flex items-center gap-3 rounded-[1.15rem] border border-slate-100 bg-[#F8FAFC] p-3.5 transition active:scale-[0.99]"
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[0.9rem] bg-white text-[#122B4E] shadow-sm">
        <Icon className="h-5 w-5" />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block text-sm font-black text-[#122B4E]">{title}</span>

        <span className="mt-0.5 block text-xs font-semibold text-[#7B8EA8]">
          {description}
        </span>
      </span>

      <ArrowRight className="h-4 w-4 shrink-0 text-[#94A3B8]" />
    </Link>
  );
}
