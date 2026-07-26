"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  CalendarDays,
  Megaphone,
  MonitorPlay,
  Palette,
  RadioTower,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

type Service = {
  title: string;
  shortDescription: string;
  href?: string;
  icon: LucideIcon;
  status: "LIVE" | "COMING_SOON";
};

const services: Service[] = [
  {
    title: "Billboards",
    shortDescription:
      "Discover advertising locations, compare options, and request campaign dates.",
    href: "/billboards",
    icon: RadioTower,
    status: "LIVE",
  },
  {
    title: "Events & Exhibitions",
    shortDescription:
      "Explore exhibitions, available spaces, and event advertising opportunities.",
    href: "/exhibitions",
    icon: CalendarDays,
    status: "LIVE",
  },
  {
    title: "Digital Campaigns",
    shortDescription: "Campaigns across modern digital channels.",
    icon: MonitorPlay,
    status: "COMING_SOON",
  },
  {
    title: "Creative Production",
    shortDescription: "Visual identities, video, and campaign content.",
    icon: Palette,
    status: "COMING_SOON",
  },
  {
    title: "Marketing Consulting",
    shortDescription: "Strategy, positioning, and campaign guidance.",
    icon: Megaphone,
    status: "COMING_SOON",
  },
];

const liveServices = services.filter((service) => service.status === "LIVE");
const upcomingServices = services.filter(
  (service) => service.status === "COMING_SOON",
);

export function ServicesSection() {
  const reduceMotion = useReducedMotion();

  return (
    <section
      id="services"
      className="relative scroll-mt-28 px-4 pb-16 pt-4 sm:pb-20 sm:pt-7"
    >
      <div className="relative mx-auto max-w-7xl">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.4 }}
              className="inline-flex items-center gap-2 rounded-full border border-[#122B4E]/8 bg-white/60 px-4 py-2 shadow-sm backdrop-blur-xl"
            >
              <Sparkles className="h-4 w-4 text-[#F5A623]" />

              <span className="text-xs font-black uppercase tracking-[0.2em] text-[#122B4E]">
                SELA Services
              </span>
            </motion.div>

            <motion.h2
              initial={reduceMotion ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.5, delay: reduceMotion ? 0 : 0.06 }}
              className="mt-5 max-w-3xl text-4xl font-black leading-[1.05] tracking-tight text-[#071527] sm:text-5xl"
            >
              Start with what you need.
              <span className="block text-[#F5A623]">
                Grow through one platform.
              </span>
            </motion.h2>
          </div>

          <motion.p
            initial={reduceMotion ? false : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.45, delay: reduceMotion ? 0 : 0.1 }}
            className="max-w-md text-sm font-semibold leading-7 text-[#637894] sm:text-base"
          >
            Active services are ready today. More advertising and marketing
            solutions are joining the platform.
          </motion.p>
        </div>

        {/* Live services */}
        <div className="mt-10 grid gap-4 lg:grid-cols-2">
          {liveServices.map((service, index) => (
            <LiveServiceCard
              key={service.title}
              service={service}
              index={index}
              reduceMotion={Boolean(reduceMotion)}
            />
          ))}
        </div>

        {/* Upcoming services */}
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {upcomingServices.map((service, index) => (
            <UpcomingServiceCard
              key={service.title}
              service={service}
              index={index}
              reduceMotion={Boolean(reduceMotion)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function LiveServiceCard({
  service,
  index,
  reduceMotion,
}: {
  service: Service;
  index: number;
  reduceMotion: boolean;
}) {
  const Icon = service.icon;

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-70px" }}
      transition={{
        duration: 0.5,
        delay: reduceMotion ? 0 : index * 0.08,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      <Link
        href={service.href ?? "/"}
        className="group relative flex min-h-[225px] h-full overflow-hidden rounded-[2rem] border border-white/75 bg-white/64 p-6 shadow-[0_22px_65px_rgba(7,21,39,0.09)] backdrop-blur-2xl transition duration-300 hover:-translate-y-1 hover:border-[#F5A623]/35 hover:bg-white/78 hover:shadow-[0_28px_80px_rgba(7,21,39,0.13)] sm:p-7"
      >
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#F5A623]/16 blur-3xl transition duration-500 group-hover:bg-[#F5A623]/24" />

          <div className="absolute -bottom-28 left-12 h-64 w-64 rounded-full bg-[#2D4F7F]/10 blur-3xl" />

          <div className="absolute inset-y-0 right-0 w-1/2 bg-[linear-gradient(135deg,transparent,rgba(255,255,255,0.5))]" />
        </div>

        <div className="relative flex w-full flex-col">
          <div className="flex items-start justify-between gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-[1.1rem] bg-[#122B4E] text-white shadow-xl shadow-[#122B4E]/20 transition duration-300 group-hover:-rotate-3 group-hover:scale-105 group-hover:bg-[#F5A623] group-hover:text-[#071527]">
              <Icon className="h-6 w-6" />
            </span>

            <span className="rounded-full border border-[#F5A623]/25 bg-[#F5A623]/12 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-[#B66F00]">
              Available now
            </span>
          </div>

          <div className="mt-7 max-w-md">
            <h3 className="text-2xl font-black tracking-tight text-[#071527] sm:text-3xl">
              {service.title}
            </h3>

            <p className="mt-3 text-sm font-semibold leading-7 text-[#627793]">
              {service.shortDescription}
            </p>
          </div>

          <div className="mt-auto flex items-end justify-between gap-4 pt-7">
            <span className="text-xs font-black uppercase tracking-[0.18em] text-[#8A9BB1]">
              Explore service
            </span>

            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#122B4E] text-white shadow-lg shadow-[#122B4E]/20 transition duration-300 group-hover:translate-x-1 group-hover:bg-[#F5A623] group-hover:text-[#071527]">
              <ArrowRight className="h-4 w-4" />
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

function UpcomingServiceCard({
  service,
  index,
  reduceMotion,
}: {
  service: Service;
  index: number;
  reduceMotion: boolean;
}) {
  const Icon = service.icon;

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{
        duration: 0.4,
        delay: reduceMotion ? 0 : 0.12 + index * 0.07,
      }}
      className="group flex min-h-[132px] items-center gap-4 rounded-[1.5rem] border border-white/70 bg-white/46 p-4 shadow-[0_14px_40px_rgba(7,21,39,0.06)] backdrop-blur-xl transition duration-300 hover:-translate-y-0.5 hover:border-white hover:bg-white/64 sm:p-5"
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[1rem] border border-[#122B4E]/8 bg-[#122B4E]/6 text-[#122B4E] transition duration-300 group-hover:bg-[#122B4E] group-hover:text-white">
        <Icon className="h-5 w-5" />
      </span>

      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-base font-black text-[#122B4E]">
            {service.title}
          </h3>

          <span className="rounded-full bg-[#F5A623]/14 px-2.5 py-1 text-[8px] font-black uppercase tracking-[0.16em] text-[#B66F00]">
            Soon
          </span>
        </div>

        <p className="mt-2 text-xs font-semibold leading-5 text-[#7588A1]">
          {service.shortDescription}
        </p>
      </div>
    </motion.div>
  );
}
