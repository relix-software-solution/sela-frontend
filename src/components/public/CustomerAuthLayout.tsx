"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  CalendarCheck,
  MapPin,
  RadioTower,
  Sparkles,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";

type CustomerAuthLayoutProps = {
  children: ReactNode;
  title: string;
  description: string;
};

export function CustomerAuthLayout({
  children,
  title,
  description,
}: CustomerAuthLayoutProps) {
  return (
    <main className="relative min-h-screen overflow-hidden px-4 py-5">
      <div className="pointer-events-none absolute -left-24 top-12 h-80 w-80 rounded-full bg-[#F5A623]/18 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-12 h-96 w-96 rounded-full bg-[#2D4F7F]/18 blur-3xl" />

      <div className="relative mx-auto grid min-h-[calc(100vh-2.5rem)] max-w-7xl overflow-hidden rounded-[2.5rem] border border-white/70 bg-white/70 shadow-2xl shadow-[#071527]/14 backdrop-blur-2xl lg:grid-cols-[0.95fr_1.05fr]">
        <section className="relative hidden overflow-hidden bg-[#122B4E] p-8 text-white lg:flex lg:flex-col">
          <div className="absolute inset-0 opacity-35 sela-grid-bg" />
          <div className="absolute -left-20 top-24 h-64 w-64 rounded-full bg-[#F5A623]/20 blur-3xl" />
          <div className="absolute -right-24 bottom-20 h-72 w-72 rounded-full bg-white/10 blur-3xl" />

          <div className="relative z-10">
            <BrandLogo />

            <Link
              href="/billboards"
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-black text-white transition hover:bg-white/15"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to billboards
            </Link>

            <div className="mt-16 max-w-xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#F5A623] px-4 py-2 text-sm font-black text-[#071527]">
                <Sparkles className="h-4 w-4" />
                Customer booking portal
              </div>

              <h1 className="mt-6 text-5xl font-black leading-[1.04] tracking-tight">
                Book billboard spaces through a smooth digital flow.
              </h1>

              <p className="mt-6 text-base font-medium leading-8 text-white/72">
                Sign in or create an account to request billboard bookings,
                choose available dates, and track your requests.
              </p>
            </div>
          </div>

          <div className="relative z-10 mt-auto grid gap-4">
            <AuthFeature
              icon={<MapPin className="h-5 w-5" />}
              title="Explore approved locations"
              description="Browse billboards directly from the live map."
            />

            <AuthFeature
              icon={<CalendarCheck className="h-5 w-5" />}
              title="Request booking dates"
              description="Choose a billboard and send a request instantly."
            />

            <AuthFeature
              icon={<BadgeCheck className="h-5 w-5" />}
              title="Verified company inventory"
              description="Only approved listings appear to customers."
            />
          </div>
        </section>

        <section className="flex min-h-full flex-col p-5 sm:p-8 lg:p-10">
          <div className="flex items-center justify-between gap-4 lg:hidden">
            <BrandLogo />

            <Link
              href="/billboards"
              className="inline-flex items-center gap-2 rounded-2xl bg-[#122B4E]/6 px-4 py-3 text-sm font-black text-[#122B4E]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Link>
          </div>

          <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center py-8">
            <div className="mb-8">
              <div className="flex h-14 w-14 items-center justify-center rounded-3xl bg-[#F5A623]/15 text-[#122B4E]">
                <RadioTower className="h-7 w-7" />
              </div>

              <p className="mt-5 text-sm font-black uppercase tracking-[0.22em] text-[#F5A623]">
                SELA Customers
              </p>

              <h2 className="mt-2 text-4xl font-black tracking-tight text-[#071527]">
                {title}
              </h2>

              <p className="mt-3 max-w-lg text-sm font-medium leading-7 text-[#5F7693]">
                {description}
              </p>
            </div>

            {children}
          </div>
        </section>
      </div>
    </main>
  );
}

function AuthFeature({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-[1.75rem] border border-white/10 bg-white/10 p-4 backdrop-blur-xl">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F5A623] text-[#071527]">
          {icon}
        </div>

        <div>
          <h3 className="font-black text-white">{title}</h3>
          <p className="mt-1 text-sm leading-6 text-white/65">{description}</p>
        </div>
      </div>
    </div>
  );
}
