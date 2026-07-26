"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { Building2, Mail, ShieldCheck } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";

import { usePortalLoginMutation } from "@/features/auth/auth.hooks";
import type { LoginPayload, StaffPortal } from "@/features/auth/auth.types";

import { getSafePortalRedirect } from "@/lib/auth-redirect";
import { getApiErrorMessage } from "@/lib/axios";

import { AuthTextField } from "@/components/auth/AuthTextField";
import { PasswordField } from "@/components/auth/PasswordField";
import { AuthSubmitButton } from "@/components/auth/AuthSubmitButton";
import { AuthError } from "@/components/auth/AuthError";

type PortalLoginFormProps = {
  portal: StaffPortal;
};

const copy = {
  ADMIN: {
    eyebrow: "SELA Administration",
    title: "Administrator login",
    description: "Enter your authorized administrator credentials to continue.",
    button: "Open administration",
    icon: ShieldCheck,
    note: "This portal accepts SELA administrators only.",
  },

  COMPANY: {
    eyebrow: "SELA Company Portal",
    title: "Welcome back",
    description:
      "Sign in with your approved company account to manage your workspace.",
    button: "Open company workspace",
    icon: Building2,
    note: "Company accounts are created and approved by SELA administration.",
  },
} as const;

export function PortalLoginForm({ portal }: PortalLoginFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reduceMotion = useReducedMotion();

  const loginMutation = usePortalLoginMutation(portal);
  const portalCopy = copy[portal];
  const PortalIcon = portalCopy.icon;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginPayload>({
    defaultValues: {
      email: "",
      password: "",
    },
    mode: "onTouched",
  });

  async function onSubmit(values: LoginPayload) {
    const result = await loginMutation.mutateAsync(values).catch(() => null);

    if (!result?.user) return;

    router.replace(
      getSafePortalRedirect({
        redirect: searchParams.get("redirect"),
        user: result.user,
      }),
    );
  }

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.4,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      <div className="mb-4">
        <div className="flex h-11 w-11 items-center justify-center rounded-[1rem] bg-[var(--auth-button)] text-white shadow-[0_10px_25px_var(--auth-shadow)]">
          <PortalIcon className="h-5 w-5" />
        </div>

        <p className="mt-4 text-[10px] font-black uppercase tracking-[0.25em] text-[#F5A623]">
          {portalCopy.eyebrow}
        </p>

        <h2 className="mt-1.5 text-3xl font-black tracking-tight text-[#071527]">
          {portalCopy.title}
        </h2>

        <p className="mt-2 text-sm font-medium leading-6 text-[#60728D]">
          {portalCopy.description}
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="rounded-[1.35rem] border border-slate-200/80 bg-white p-4 shadow-[0_18px_55px_rgba(7,21,39,0.08)] sm:p-5"
      >
        <div className="mb-4">
          <p className="text-[10px] font-black uppercase tracking-[0.22em] text-[#F5A623]">
            Secure access
          </p>

          <h3 className="mt-1 text-lg font-black text-[#071527]">
            Enter your account details
          </h3>
        </div>

        <div className="space-y-3.5">
          <AuthTextField
            label="Email address"
            type="email"
            inputMode="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder={
              portal === "ADMIN" ? "admin@sela.com" : "you@company.com"
            }
            icon={<Mail className="h-4 w-4" />}
            disabled={loginMutation.isPending}
            error={errors.email?.message}
            registration={register("email", {
              required: "Email is required",
              pattern: {
                value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                message: "Enter a valid email address",
              },
            })}
          />

          <PasswordField
            label="Password"
            autoComplete="current-password"
            placeholder="••••••••"
            disabled={loginMutation.isPending}
            error={errors.password?.message}
            registration={register("password", {
              required: "Password is required",
            })}
          />

          {loginMutation.isError ? (
            <AuthError message={getApiErrorMessage(loginMutation.error)} />
          ) : null}

          <AuthSubmitButton
            isPending={loginMutation.isPending}
            label={portalCopy.button}
          />
        </div>

        <div className="mt-3 flex items-start gap-2 rounded-[0.9rem] bg-[#F8FAFC] px-3 py-2.5">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F5A623]" />

          <p className="text-[11px] font-semibold leading-5 text-[#6B7D96]">
            {portalCopy.note}
          </p>
        </div>
      </form>
    </motion.div>
  );
}
