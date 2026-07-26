"use client";

import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";

import { BrandLogo } from "@/components/ui/BrandLogo";

export type AuthPortalVariant = "customer" | "company" | "admin";

type Feature = {
  icon: LucideIcon;
  title: string;
  description: string;
};

type AuthPortalShellProps = {
  variant: AuthPortalVariant;
  portalLabel: string;
  title: string;
  description: string;
  features: Feature[];
  backHref: string;
  backLabel: string;
  children: ReactNode;
  securityNote?: string;
};

type Theme = {
  accent: string;
  accentSoft: string;
  button: string;
  shadow: string;
  panelFrom: string;
  panelTo: string;
};

const themes: Record<AuthPortalVariant, Theme> = {
  customer: {
    accent: "#F5A623",
    accentSoft: "rgba(245,166,35,0.14)",
    button: "#122B4E",
    shadow: "rgba(18,43,78,0.22)",
    panelFrom: "#122B4E",
    panelTo: "#071527",
  },

  company: {
    accent: "#F5A623",
    accentSoft: "rgba(245,166,35,0.14)",
    button: "#2D4F7F",
    shadow: "rgba(45,79,127,0.24)",
    panelFrom: "#2D4F7F",
    panelTo: "#122B4E",
  },

  admin: {
    accent: "#F5A623",
    accentSoft: "rgba(245,166,35,0.14)",
    button: "#071527",
    shadow: "rgba(7,21,39,0.26)",
    panelFrom: "#071527",
    panelTo: "#122B4E",
  },
};

export function AuthPortalShell({
  variant,
  portalLabel,
  title,
  description,
  features,
  backHref,
  backLabel,
  children,
  securityNote,
}: AuthPortalShellProps) {
  const reduceMotion = useReducedMotion();
  const theme = themes[variant];

  const style = {
    "--auth-accent": theme.accent,
    "--auth-accent-soft": theme.accentSoft,
    "--auth-button": theme.button,
    "--auth-shadow": theme.shadow,
    "--auth-panel-from": theme.panelFrom,
    "--auth-panel-to": theme.panelTo,
  } as CSSProperties;

  const visibleFeatures = features.slice(0, 2);

  return (
    <main
      style={style}
      className="relative flex min-h-dvh items-center justify-center overflow-x-hidden bg-[#F4F7FB] p-3 sm:p-4"
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <motion.div
          aria-hidden="true"
          animate={
            reduceMotion
              ? undefined
              : {
                  x: [0, 12, 0],
                  y: [0, 8, 0],
                  scale: [1, 1.03, 1],
                }
          }
          transition={{
            duration: 14,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute -left-44 -top-52 h-[34rem] w-[34rem] rounded-full bg-[#F5A623]/16 blur-[110px]"
        />

        <motion.div
          aria-hidden="true"
          animate={
            reduceMotion
              ? undefined
              : {
                  x: [0, -12, 0],
                  y: [0, -8, 0],
                  scale: [1, 1.04, 1],
                }
          }
          transition={{
            duration: 17,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute -bottom-52 -right-44 h-[36rem] w-[36rem] rounded-full bg-[#2D4F7F]/18 blur-[120px]"
        />

        <div className="absolute inset-0 sela-grid-bg opacity-35" />
      </div>

      <div className="sela-auth-frame relative z-10 mx-auto grid w-full max-w-[1080px] overflow-hidden rounded-[1.75rem] border border-white/85 bg-white shadow-[0_28px_90px_rgba(7,21,39,0.13)] sm:rounded-[2rem] lg:grid-cols-[0.88fr_1.12fr]">
        <aside className="relative hidden overflow-hidden bg-[linear-gradient(145deg,var(--auth-panel-from),var(--auth-panel-to))] p-7 text-white lg:flex lg:flex-col xl:p-8">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -right-32 -top-32 h-80 w-80 rounded-full bg-[#F5A623]/18 blur-3xl" />

            <div className="absolute -bottom-36 -left-28 h-80 w-80 rounded-full bg-white/8 blur-3xl" />

            <div className="absolute inset-0 opacity-[0.14] [background-image:linear-gradient(rgba(255,255,255,.12)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.12)_1px,transparent_1px)] [background-size:44px_44px]" />
          </div>

          <div className="relative flex items-center justify-between gap-4">
            <Link
              href={backHref}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-white/12 bg-white/10 px-4 text-xs font-black text-white transition duration-200 hover:-translate-y-0.5 hover:bg-white/16 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5A623]"
            >
              <ArrowLeft className="h-4 w-4" />
              {backLabel}
            </Link>
            <BrandLogo />
          </div>

          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.5,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="relative flex flex-1 flex-col justify-center py-7"
          >
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/12 bg-white/10 px-3.5 py-2 text-[10px] font-black uppercase tracking-[0.24em] text-[#F5A623] backdrop-blur-xl">
              <ShieldCheck className="h-3.5 w-3.5" />
              {portalLabel}
            </div>

            <h1 className="mt-5 max-w-md text-3xl font-black leading-[1.08] tracking-tight xl:text-[2.55rem]">
              {title}
            </h1>

            <p className="mt-4 max-w-md text-sm font-semibold leading-7 text-white/68">
              {description}
            </p>

            <div className="mt-6 grid gap-3">
              {visibleFeatures.map((feature, index) => {
                const Icon = feature.icon;

                return (
                  <motion.div
                    key={feature.title}
                    initial={
                      reduceMotion
                        ? false
                        : {
                            opacity: 0,
                            x: -8,
                          }
                    }
                    animate={{
                      opacity: 1,
                      x: 0,
                    }}
                    transition={{
                      duration: 0.35,
                      delay: reduceMotion ? 0 : 0.1 + index * 0.07,
                    }}
                    className="flex items-center gap-3 rounded-[1.1rem] border border-white/10 bg-white/[0.08] p-3.5 backdrop-blur-xl"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[0.85rem] bg-[#F5A623] text-[#071527] shadow-lg shadow-black/10">
                      <Icon className="h-[1.1rem] w-[1.1rem]" />
                    </span>

                    <span className="min-w-0">
                      <span className="block text-sm font-black text-white">
                        {feature.title}
                      </span>

                      <span className="mt-0.5 block text-xs font-semibold leading-5 text-white/58">
                        {feature.description}
                      </span>
                    </span>
                  </motion.div>
                );
              })}
            </div>

            {securityNote ? (
              <div className="mt-4 flex items-start gap-2.5 rounded-[1rem] border border-white/10 bg-black/10 px-3.5 py-3">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#F5A623]" />

                <p className="text-[11px] font-semibold leading-5 text-white/58">
                  {securityNote}
                </p>
              </div>
            ) : null}
          </motion.div>
        </aside>

        <section className="flex min-h-0 flex-col bg-white">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-6 lg:hidden">
            <BrandLogo compact />

            <Link
              href={backHref}
              className="inline-flex h-9 items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-black text-[#122B4E] shadow-sm"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {backLabel}
            </Link>
          </div>

          <div className="flex flex-1 items-center justify-center px-4 py-6 sm:px-7 sm:py-7 lg:px-9 lg:py-7 xl:px-12">
            <motion.div
              initial={
                reduceMotion
                  ? false
                  : {
                      opacity: 0,
                      y: 12,
                      scale: 0.992,
                    }
              }
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
              }}
              transition={{
                duration: 0.45,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="w-full max-w-[440px]"
            >
              {children}
            </motion.div>
          </div>
        </section>
      </div>
    </main>
  );
}
