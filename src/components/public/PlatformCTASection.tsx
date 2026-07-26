"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Compass, Layers3, Send, Sparkles } from "lucide-react";

const points = [
  {
    label: "Discover",
    icon: Compass,
  },
  {
    label: "Compare",
    icon: Layers3,
  },
  {
    label: "Request",
    icon: Send,
  },
];

export function PlatformCTASection() {
  const reduceMotion = useReducedMotion();

  return (
    <section className="relative px-4 py-14 sm:py-18">
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.5 }}
        className="relative mx-auto max-w-7xl overflow-hidden rounded-[2.5rem] border border-white/75 bg-white/58 px-6 py-9 shadow-[0_28px_85px_rgba(7,21,39,0.1)] backdrop-blur-2xl sm:px-9 sm:py-11 lg:px-12"
      >
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -right-24 -top-28 h-80 w-80 rounded-full bg-[#F5A623]/18 blur-[90px]" />

          <div className="absolute -bottom-36 left-10 h-96 w-96 rounded-full bg-[#2D4F7F]/10 blur-[110px]" />

          <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(18,43,78,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(18,43,78,0.035)_1px,transparent_1px)] bg-[size:72px_72px] [mask-image:linear-gradient(to_right,transparent,black,transparent)]" />
        </div>

        <div className="relative grid gap-9 lg:grid-cols-[1fr_auto] lg:items-center">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#122B4E]/8 bg-white/65 px-4 py-2 shadow-sm backdrop-blur-xl">
              <Sparkles className="h-4 w-4 text-[#F5A623]" />

              <span className="text-xs font-black uppercase tracking-[0.2em] text-[#122B4E]">
                Start with SELA
              </span>
            </div>

            <h2 className="mt-5 text-3xl font-black leading-[1.08] tracking-tight text-[#071527] sm:text-4xl lg:text-5xl">
              Find the service that fits
              <span className="block text-[#F5A623]">your next campaign.</span>
            </h2>

            <div className="mt-6 flex flex-wrap gap-2.5">
              {points.map((point) => {
                const Icon = point.icon;

                return (
                  <div
                    key={point.label}
                    className="inline-flex items-center gap-2 rounded-full border border-[#122B4E]/8 bg-white/58 px-3.5 py-2 text-xs font-black text-[#122B4E] backdrop-blur-xl"
                  >
                    <Icon className="h-3.5 w-3.5 text-[#F5A623]" />
                    {point.label}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
            <Link
              href="/#services"
              className="group flex h-12 min-w-[210px] items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-6 text-sm font-black text-white shadow-xl shadow-[#122B4E]/20 transition duration-200 hover:-translate-y-0.5 hover:bg-[#0D213D]"
            >
              Explore services
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
            </Link>

            <Link
              href="/customer/login"
              className="group flex h-12 min-w-[210px] items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white/75 px-6 text-sm font-black text-[#122B4E] shadow-lg shadow-[#071527]/6 transition duration-200 hover:-translate-y-0.5 hover:border-[#F5A623]/35 hover:bg-white"
            >
              Client portal
              <ArrowRight className="h-4 w-4 text-[#F5A623] transition group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
