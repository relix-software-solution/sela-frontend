"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  Expand,
  Network,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

type Value = {
  title: string;
  description: string;
  icon: LucideIcon;
};

const values: Value[] = [
  {
    title: "One access point",
    description:
      "Multiple advertising and marketing services inside one organized experience.",
    icon: Network,
  },
  {
    title: "Trusted connections",
    description:
      "Clients connect with approved companies and service providers.",
    icon: ShieldCheck,
  },
  {
    title: "Built to expand",
    description:
      "The platform grows as new services and opportunities become available.",
    icon: Expand,
  },
];

export function AboutSelaSection() {
  const reduceMotion = useReducedMotion();

  return (
    <section
      id="about-us"
      className="relative scroll-mt-28 px-4 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-10 border-y border-[#122B4E]/8 py-12 lg:grid-cols-[0.78fr_1.22fr] lg:items-start lg:gap-16 lg:py-16">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, x: -18 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.5 }}
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-[#122B4E]/8 bg-white/55 px-4 py-2 backdrop-blur-xl">
              <Sparkles className="h-4 w-4 text-[#F5A623]" />

              <span className="text-xs font-black uppercase tracking-[0.2em] text-[#122B4E]">
                About SELA
              </span>
            </div>

            <h2 className="mt-6 text-4xl font-black leading-[1.04] tracking-tight text-[#071527] sm:text-5xl">
              Advertising services,
              <span className="block text-[#F5A623]">better connected.</span>
            </h2>

            <p className="mt-5 max-w-lg text-sm font-semibold leading-7 text-[#627793] sm:text-base">
              SELA brings clients, companies, and advertising opportunities
              together through a focused digital platform.
            </p>
          </motion.div>

          <div className="grid gap-7 sm:grid-cols-3">
            {values.map((value, index) => {
              const Icon = value.icon;

              return (
                <motion.div
                  key={value.title}
                  initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-80px" }}
                  transition={{
                    duration: 0.42,
                    delay: reduceMotion ? 0 : index * 0.07,
                  }}
                  className="relative border-l border-[#122B4E]/10 pl-5 sm:border-l-0 sm:border-t sm:pl-0 sm:pt-5"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-[0.95rem] bg-[#122B4E] text-white shadow-lg shadow-[#122B4E]/15">
                    <Icon className="h-5 w-5" />
                  </span>

                  <h3 className="mt-5 text-lg font-black text-[#071527]">
                    {value.title}
                  </h3>

                  <p className="mt-3 text-sm font-semibold leading-7 text-[#71849D]">
                    {value.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
