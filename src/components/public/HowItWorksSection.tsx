"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  Compass,
  Layers3,
  MessagesSquare,
  Send,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

type Step = {
  title: string;
  description: string;
  icon: LucideIcon;
};

const steps: Step[] = [
  {
    title: "Discover",
    description: "Explore the services and opportunities available on SELA.",
    icon: Compass,
  },
  {
    title: "Select",
    description: "Choose the option that matches your campaign or business.",
    icon: Layers3,
  },
  {
    title: "Connect",
    description: "Sign in and share the information required to move forward.",
    icon: MessagesSquare,
  },
  {
    title: "Request",
    description: "Submit your request and continue with the service provider.",
    icon: Send,
  },
];

export function HowItWorksSection() {
  const reduceMotion = useReducedMotion();

  return (
    <section
      id="how-it-works"
      className="relative scroll-mt-28 px-4 py-14 sm:py-18"
    >
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2.5rem] border border-white/10 bg-[linear-gradient(135deg,#071527,#122B4E_58%,#183B68)] px-6 py-9 text-white shadow-[0_32px_90px_rgba(7,21,39,0.24)] sm:px-8 sm:py-11 lg:px-10">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -right-20 -top-28 h-80 w-80 rounded-full bg-[#F5A623]/20 blur-[90px]" />

          <div className="absolute -bottom-36 left-1/3 h-96 w-96 rounded-full bg-white/8 blur-[110px]" />

          <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.045)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.045)_1px,transparent_1px)] bg-[size:68px_68px] [mask-image:radial-gradient(circle_at_center,black,transparent_82%)]" />
        </div>

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/8 px-4 py-2 backdrop-blur-xl">
              <Sparkles className="h-4 w-4 text-[#F5A623]" />

              <span className="text-xs font-black uppercase tracking-[0.2em] text-[#F5A623]">
                One simple flow
              </span>
            </div>

            <h2 className="mt-5 text-3xl font-black tracking-tight sm:text-4xl lg:text-5xl">
              From the right service
              <span className="block text-[#F5A623]">
                to the right next step.
              </span>
            </h2>
          </div>

          <p className="max-w-md text-sm font-semibold leading-7 text-white/62">
            SELA keeps discovery, selection, communication, and service requests
            inside one clear experience.
          </p>
        </div>

        <div className="relative mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="absolute left-[12.5%] right-[12.5%] top-7 hidden h-px bg-gradient-to-r from-transparent via-white/18 to-transparent lg:block" />

          {steps.map((step, index) => {
            const Icon = step.icon;

            return (
              <motion.div
                key={step.title}
                initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-70px" }}
                transition={{
                  duration: 0.42,
                  delay: reduceMotion ? 0 : index * 0.07,
                }}
                className="relative z-10 rounded-[1.4rem] border border-white/10 bg-white/[0.07] p-4 backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-[#F5A623]/25 hover:bg-white/[0.11] sm:p-5"
              >
                <div className="flex items-center justify-between gap-4">
                  <span className="flex h-12 w-12 items-center justify-center rounded-[1rem] bg-[#F5A623] text-[#071527] shadow-lg shadow-[#F5A623]/15">
                    <Icon className="h-5 w-5" />
                  </span>

                  <span className="text-xs font-black tracking-[0.18em] text-white/35">
                    0{index + 1}
                  </span>
                </div>

                <h3 className="mt-5 text-lg font-black text-white">
                  {step.title}
                </h3>

                <p className="mt-2 text-xs font-semibold leading-6 text-white/56">
                  {step.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
