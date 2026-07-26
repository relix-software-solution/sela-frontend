"use client";

import { BarChart3, MapPin, RadioTower, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { LoginForm } from "@/components/auth/LoginForm";
import { LoginRedirectGuard } from "@/components/auth/LoginRedirectGuard";

export default function LoginPage() {
  return (
    <LoginRedirectGuard>
      <main className="relative min-h-screen overflow-hidden px-4 py-6 sm:px-6 lg:px-8">
        <div className="absolute inset-0 sela-grid-bg opacity-60" />

        <div className="absolute -left-28 top-20 h-72 w-72 rounded-full bg-[#F5A623]/20 blur-3xl" />
        <div className="absolute -right-28 bottom-20 h-80 w-80 rounded-full bg-[#2D4F7F]/25 blur-3xl" />

        <div className="relative mx-auto grid min-h-[calc(100vh-3rem)] w-full max-w-7xl items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="hidden lg:block">
            <BrandLogo />

            <div className="mt-16 max-w-2xl">
              <p className="text-sm font-bold uppercase tracking-[0.35em] text-[#F5A623]">
                Digital Advertising Platform
              </p>

              <h1 className="mt-5 text-6xl font-black leading-[1.02] tracking-tight text-[#071527]">
                Manage outdoor ads from one intelligent command center.
              </h1>

              <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
                SELA connects super admins, partner companies, billboards,
                media, availability, and booking requests in one premium
                dashboard.
              </p>
            </div>

            <div className="mt-12 grid max-w-2xl grid-cols-2 gap-4">
              <div className="sela-glass rounded-[1.75rem] p-5">
                <RadioTower className="h-7 w-7 text-[#F5A623]" />
                <h3 className="mt-4 font-bold text-[#071527]">
                  Billboard Network
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  Review, approve, and track advertising locations.
                </p>
              </div>

              <div className="sela-glass rounded-[1.75rem] p-5">
                <MapPin className="h-7 w-7 text-[#F5A623]" />
                <h3 className="mt-4 font-bold text-[#071527]">
                  Location Intelligence
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  Build future-ready map based workflows.
                </p>
              </div>
            </div>
          </section>

          <section className="mx-auto w-full max-w-md">
            <div className="mb-8 flex justify-center lg:hidden">
              <BrandLogo />
            </div>

            <div className="relative">
              <div className="absolute -right-8 -top-8 hidden h-24 w-24 rounded-4xl bg-[#F5A623] shadow-2xl shadow-[#F5A623]/30 sm:block" />
              <div className="absolute -bottom-8 -left-8 hidden h-24 w-24 rounded-4xl bg-[#122B4E] shadow-2xl shadow-[#122B4E]/20 sm:block" />

              <div className="relative">
                <LoginForm />
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white/70 p-4 text-center shadow-sm">
                <ShieldCheck className="mx-auto h-5 w-5 text-[#122B4E]" />
                <p className="mt-2 text-xs font-bold text-[#122B4E]">
                  Secure Access
                </p>
              </div>

              <div className="rounded-2xl bg-white/70 p-4 text-center shadow-sm">
                <BarChart3 className="mx-auto h-5 w-5 text-[#122B4E]" />
                <p className="mt-2 text-xs font-bold text-[#122B4E]">
                  Live Dashboard
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>
    </LoginRedirectGuard>
  );
}
