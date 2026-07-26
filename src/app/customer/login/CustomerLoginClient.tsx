"use client";

import { useMemo, useState } from "react";

import { useRouter, useSearchParams } from "next/navigation";

import { useForm } from "react-hook-form";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

import {
  CalendarCheck,
  Mail,
  MapPin,
  Phone,
  RadioTower,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";

import {
  useCustomerLoginMutation,
  useCustomerRegisterMutation,
} from "@/features/customer-auth/customer-auth.hooks";

import { AuthPortalShell } from "@/components/auth/AuthPortalShell";

import { AuthTextField } from "@/components/auth/AuthTextField";

import { PasswordField } from "@/components/auth/PasswordField";

import { AuthSubmitButton } from "@/components/auth/AuthSubmitButton";

import { AuthError } from "@/components/auth/AuthError";

import { CustomerLoginRedirectGuard } from "@/components/auth/CustomerLoginRedirectGuard";

import { buildCustomerPostAuthRedirect } from "@/lib/auth-redirect";

import { getApiErrorMessage } from "@/lib/axios";

type AuthMode = "LOGIN" | "REGISTER";

type LoginFormValues = {
  email: string;
  password: string;
};

type RegisterFormValues = {
  fullName: string;
  email: string;
  phone: string;
  password: string;
};

export default function CustomerLoginClient() {
  const router = useRouter();

  const searchParams = useSearchParams();

  const reduceMotion = useReducedMotion();

  const initialMode: AuthMode =
    searchParams.get("mode") === "register" ? "REGISTER" : "LOGIN";

  const [mode, setMode] = useState<AuthMode>(initialMode);

  const loginMutation = useCustomerLoginMutation();

  const registerMutation = useCustomerRegisterMutation();

  const isPending = loginMutation.isPending || registerMutation.isPending;

  const loginForm = useForm<LoginFormValues>({
    defaultValues: {
      email: "",
      password: "",
    },

    mode: "onTouched",
  });

  const registerForm = useForm<RegisterFormValues>({
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      password: "",
    },

    mode: "onTouched",
  });

  const authCopy = useMemo(() => {
    if (mode === "REGISTER") {
      return {
        eyebrow: "Create client account",

        title: "Start booking in minutes",

        cardTitle: "Create your profile",

        button: "Create account and continue",
      };
    }

    return {
      eyebrow: "Client login",

      title: "Welcome back",

      description:
        "Sign in to continue your booking request and manage your SELA campaigns.",

      cardTitle: "Access your account",

      button: "Login and continue",
    };
  }, [mode]);

  function switchMode(nextMode: AuthMode) {
    if (isPending) {
      return;
    }

    setMode(nextMode);

    loginMutation.reset();
    registerMutation.reset();
  }

  function goAfterAuth() {
    router.replace(
      buildCustomerPostAuthRedirect({
        redirect: searchParams.get("redirect"),

        billboardId: searchParams.get("billboardId"),
      }),
    );
  }

  async function onLogin(values: LoginFormValues) {
    const result = await loginMutation.mutateAsync(values).catch(() => null);

    if (!result) {
      return;
    }

    goAfterAuth();
  }

  async function onRegister(values: RegisterFormValues) {
    const result = await registerMutation.mutateAsync(values).catch(() => null);

    if (!result) {
      return;
    }

    goAfterAuth();
  }

  return (
    <CustomerLoginRedirectGuard>
      <AuthPortalShell
        variant="customer"
        portalLabel="SELA client portal"
        title=""
        description="Explore locations, review advertising opportunities, request campaign dates, and track bookings from one simple client account."
        backHref="/"
        backLabel="Website"
        securityNote="Client accounts are isolated from company and administration access."
        features={[
          {
            icon: MapPin,
            title: "Explore locations",
            description:
              "Browse approved advertising locations and live billboard details.",
          },

          {
            icon: CalendarCheck,
            title: "Request campaign dates",
            description:
              "Choose suitable campaign dates and submit your booking request.",
          },

          {
            icon: RadioTower,
            title: "Track your bookings",
            description:
              "Keep requests, campaign progress, and creative workflow organized.",
          },

          {
            icon: Sparkles,
            title: "Simple client experience",
            description:
              "Use one focused account without entering company administration.",
          },
        ]}
      >
        <div>
          <div className="mb-6">
            <p className="mt-5 text-[11px] font-black uppercase tracking-[0.27em] text-[#F5A623]">
              {authCopy.eyebrow}
            </p>

            <h2 className="mt-2 text-3xl font-black tracking-tight text-[#071527] sm:text-4xl">
              {authCopy.title}
            </h2>

            <p className="mt-3 max-w-lg text-sm font-medium leading-7 text-[#60728D]">
              {authCopy.description}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Client authentication"
            className="mb-4 grid grid-cols-2 rounded-[1.15rem] border border-slate-200 bg-[#F4F7FB] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "LOGIN"}
              disabled={isPending}
              onClick={() => switchMode("LOGIN")}
              className={`h-11 rounded-[0.95rem] text-sm font-black transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5A623] disabled:cursor-not-allowed ${
                mode === "LOGIN"
                  ? "bg-[#122B4E] text-white shadow-md shadow-[#122B4E]/15"
                  : "text-[#60728D] hover:bg-white hover:text-[#122B4E]"
              }`}
            >
              Login
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mode === "REGISTER"}
              disabled={isPending}
              onClick={() => switchMode("REGISTER")}
              className={`h-11 rounded-[0.95rem] text-sm font-black transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5A623] disabled:cursor-not-allowed ${
                mode === "REGISTER"
                  ? "bg-[#122B4E] text-white shadow-md shadow-[#122B4E]/15"
                  : "text-[#60728D] hover:bg-white hover:text-[#122B4E]"
              }`}
            >
              Create account
            </button>
          </div>

          <div className="overflow-hidden rounded-[1.5rem] border border-white/80 bg-white/84 shadow-[0_24px_70px_rgba(7,21,39,0.09)] backdrop-blur-2xl">
            <div className="border-b border-slate-200/80 bg-[#F8FAFC]/90 px-4 py-4 sm:px-5">
              <p className="text-[10px] font-black uppercase tracking-[0.24em] text-[#F5A623]">
                {authCopy.eyebrow}
              </p>

              <h3 className="mt-1 text-xl font-black text-[#071527]">
                {authCopy.cardTitle}
              </h3>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              {mode === "LOGIN" ? (
                <motion.form
                  key="client-login"
                  onSubmit={loginForm.handleSubmit(onLogin)}
                  noValidate
                  initial={
                    reduceMotion
                      ? false
                      : {
                          opacity: 0,
                          x: -10,
                        }
                  }
                  animate={{
                    opacity: 1,
                    x: 0,
                  }}
                  exit={
                    reduceMotion
                      ? undefined
                      : {
                          opacity: 0,
                          x: 10,
                        }
                  }
                  transition={{
                    duration: 0.22,
                  }}
                  className="space-y-4 p-4 sm:p-5"
                >
                  <AuthTextField
                    label="Email address"
                    type="email"
                    inputMode="email"
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder="you@example.com"
                    icon={<Mail className="h-4 w-4" />}
                    disabled={isPending}
                    error={loginForm.formState.errors.email?.message}
                    registration={loginForm.register("email", {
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
                    disabled={isPending}
                    error={loginForm.formState.errors.password?.message}
                    registration={loginForm.register("password", {
                      required: "Password is required",
                    })}
                  />

                  {loginMutation.isError ? (
                    <AuthError
                      message={getApiErrorMessage(loginMutation.error)}
                    />
                  ) : null}

                  <AuthSubmitButton
                    isPending={isPending}
                    label={authCopy.button}
                  />
                </motion.form>
              ) : (
                <motion.form
                  key="client-register"
                  onSubmit={registerForm.handleSubmit(onRegister)}
                  noValidate
                  initial={
                    reduceMotion
                      ? false
                      : {
                          opacity: 0,
                          x: 10,
                        }
                  }
                  animate={{
                    opacity: 1,
                    x: 0,
                  }}
                  exit={
                    reduceMotion
                      ? undefined
                      : {
                          opacity: 0,
                          x: -10,
                        }
                  }
                  transition={{
                    duration: 0.22,
                  }}
                  className="space-y-4 p-4 sm:p-5"
                >
                  <AuthTextField
                    label="Full name"
                    autoComplete="name"
                    placeholder="Mohammad Ahmad"
                    icon={<UserRound className="h-4 w-4" />}
                    disabled={isPending}
                    error={registerForm.formState.errors.fullName?.message}
                    registration={registerForm.register("fullName", {
                      required: "Full name is required",

                      minLength: {
                        value: 2,
                        message: "Enter your full name",
                      },

                      maxLength: {
                        value: 100,
                        message: "Full name is too long",
                      },
                    })}
                  />

                  <div className="grid gap-4 sm:grid-cols-2">
                    <AuthTextField
                      label="Email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      autoCapitalize="none"
                      spellCheck={false}
                      placeholder="you@example.com"
                      icon={<Mail className="h-4 w-4" />}
                      disabled={isPending}
                      error={registerForm.formState.errors.email?.message}
                      registration={registerForm.register("email", {
                        required: "Email is required",

                        pattern: {
                          value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,

                          message: "Enter a valid email address",
                        },
                      })}
                    />

                    <AuthTextField
                      label="Phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="+963900000000"
                      icon={<Phone className="h-4 w-4" />}
                      disabled={isPending}
                      error={registerForm.formState.errors.phone?.message}
                      registration={registerForm.register("phone", {
                        required: "Phone is required",

                        pattern: {
                          value: /^\+?[0-9\s()-]{7,20}$/,

                          message: "Enter a valid phone number",
                        },
                      })}
                    />
                  </div>

                  <PasswordField
                    label="Password"
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    hint="Use at least 8 characters."
                    disabled={isPending}
                    error={registerForm.formState.errors.password?.message}
                    registration={registerForm.register("password", {
                      required: "Password is required",

                      minLength: {
                        value: 8,
                        message: "Password must be at least 8 characters",
                      },

                      maxLength: {
                        value: 128,
                        message: "Password is too long",
                      },
                    })}
                  />

                  {registerMutation.isError ? (
                    <AuthError
                      message={getApiErrorMessage(registerMutation.error)}
                    />
                  ) : null}

                  <AuthSubmitButton
                    isPending={isPending}
                    label={authCopy.button}
                  />
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </div>
      </AuthPortalShell>
    </CustomerLoginRedirectGuard>
  );
}
