"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { Lock, Mail, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { useLoginMutation } from "@/features/auth/auth.hooks";
import type { LoginPayload } from "@/features/auth/auth.types";
import type { ServiceType } from "@/types/company";
import { getDashboardRouteByRole, routes } from "@/constants/routes";
import {
  getUserServiceTypes,
  hasCompanyService,
} from "@/lib/company-service-access";

export function LoginForm() {
  const router = useRouter();
  const loginMutation = useLoginMutation();

  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect");

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginPayload>({
    defaultValues: {
      email: "",
      password: "",
    },
  });

  async function onSubmit(values: LoginPayload) {
    const result = await loginMutation.mutateAsync(values).catch(() => null);

    if (!result) return;

    const user = result.user;
    const role = user?.role;
    const serviceTypes = getUserServiceTypes(user);

    const homeRoute = getDashboardRouteByRole(role, serviceTypes);

    const safeRedirect = getSafeRedirect({
      redirect,
      role,
      serviceTypes,
    });

    const selectedRedirect = safeRedirect || homeRoute;

    if (process.env.NODE_ENV === "development") {
      console.log("Login redirect:", {
        role,
        company: user?.company
          ? {
              id: user.company.id,
              name: user.company.name,
            }
          : null,
        serviceTypes,
        selectedRedirect,
      });
    }

    router.push(selectedRedirect);
  }

  return (
    <motion.form
      onSubmit={handleSubmit(onSubmit)}
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: "easeOut" }}
      className="sela-glass w-full rounded-4xl p-6 sm:p-8"
    >
      <div>
        <p className="text-sm font-bold uppercase tracking-[0.3em] text-[#F5A623]">
          Welcome back
        </p>

        <h1 className="mt-3 text-3xl font-black tracking-tight text-[#071527] sm:text-4xl">
          Sign in to SELA
        </h1>

        <p className="mt-3 text-sm leading-6 text-slate-500">
          Access the advertising command center for admins and partner
          companies.
        </p>
      </div>

      <div className="mt-8 space-y-5">
        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-[#122B4E]">
            Email address
          </span>

          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 transition focus-within:border-[#F5A623] focus-within:ring-4 focus-within:ring-[#F5A623]/10">
            <Mail className="h-5 w-5 text-slate-400" />

            <input
              {...register("email", {
                required: "Email is required",
              })}
              type="email"
              placeholder="admin@sila.local"
              className="w-full bg-transparent text-sm font-medium text-[#071527] outline-none placeholder:text-slate-400"
            />
          </div>

          {errors.email && (
            <p className="mt-2 text-xs font-medium text-red-500">
              {errors.email.message}
            </p>
          )}
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-[#122B4E]">
            Password
          </span>

          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 transition focus-within:border-[#F5A623] focus-within:ring-4 focus-within:ring-[#F5A623]/10">
            <Lock className="h-5 w-5 text-slate-400" />

            <input
              {...register("password", {
                required: "Password is required",
              })}
              type="password"
              placeholder="••••••••••"
              className="w-full bg-transparent text-sm font-medium text-[#071527] outline-none placeholder:text-slate-400"
            />
          </div>

          {errors.password && (
            <p className="mt-2 text-xs font-medium text-red-500">
              {errors.password.message}
            </p>
          )}
        </label>
      </div>

      <button
        type="submit"
        disabled={loginMutation.isPending}
        className="mt-8 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-5 py-4 text-sm font-bold text-white shadow-xl shadow-[#122B4E]/20 transition hover:-translate-y-0.5 hover:bg-[#0d213d] disabled:cursor-not-allowed disabled:opacity-70"
      >
        {loginMutation.isPending && (
          <Loader2 className="h-4 w-4 animate-spin" />
        )}
        Sign in
      </button>

      <div className="mt-5 rounded-2xl border border-[#F5A623]/20 bg-[#F5A623]/10 p-4">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#122B4E]/70">
          Demo flow
        </p>

        <p className="mt-2 text-sm leading-6 text-[#122B4E]/80">
          Use Super Admin or Company Admin credentials from the backend seed
          data.
        </p>
      </div>
    </motion.form>
  );
}

function getSafeRedirect({
  redirect,
  role,
  serviceTypes,
}: {
  redirect: string | null;
  role?: string | null;
  serviceTypes: ServiceType[];
}) {
  if (!redirect?.startsWith("/")) return null;

  if (role === "SUPER_ADMIN") {
    if (redirect.startsWith("/super-admin")) return redirect;

    return routes.superAdmin.overview;
  }

  if (role === "COMPANY_ADMIN") {
    const canUseBillboards = hasCompanyService(serviceTypes, "BILLBOARDS");
    const canUseExhibitions = hasCompanyService(serviceTypes, "EXHIBITIONS");
    const homeRoute = getDashboardRouteByRole(role, serviceTypes);

    if (
      redirect.startsWith(routes.partner.billboards) ||
      redirect.startsWith(routes.partner.offers) ||
      redirect.startsWith(routes.partner.bookings) ||
      redirect.startsWith(routes.partner.availability) ||
      redirect.startsWith(routes.partner.installers) ||
      redirect.startsWith(routes.partner.installationUnits)
    ) {
      return canUseBillboards ? redirect : homeRoute;
    }

    if (
      redirect.startsWith(routes.partner.exhibitions) ||
      redirect.startsWith(routes.partner.exhibitionBookings)
    ) {
      return canUseExhibitions ? redirect : homeRoute;
    }

    if (redirect.startsWith("/partner")) {
      return homeRoute;
    }

    return null;
  }

  if (role === "INSTALLER") {
    if (redirect.startsWith(routes.installer.assignments)) {
      return redirect;
    }

    if (redirect.startsWith("/installer")) {
      return routes.installer.assignments;
    }

    return null;
  }

  return null;
}
