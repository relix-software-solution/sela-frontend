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

type ServiceItem = {
  title: string;
  shortTitle: string;
  icon: LucideIcon;
  position: string;
  delay: number;
};

const services: ServiceItem[] = [
  {
    title: "Billboards",
    shortTitle: "Billboards",
    icon: RadioTower,
    position: "left-5 top-7 xl:left-8",
    delay: 0,
  },
  {
    title: "Events & Exhibitions",
    shortTitle: "Events",
    icon: CalendarDays,
    position: "right-5 top-7 xl:right-8",
    delay: 0.12,
  },
  {
    title: "Digital Campaigns",
    shortTitle: "Digital",
    icon: MonitorPlay,
    position: "left-3 top-1/2 -translate-y-1/2 xl:left-6",
    delay: 0.24,
  },
  {
    title: "Creative Production",
    shortTitle: "Creative",
    icon: Palette,
    position: "right-3 top-1/2 -translate-y-1/2 xl:right-6",
    delay: 0.36,
  },
  {
    title: "Marketing Consulting",
    shortTitle: "Marketing",
    icon: Megaphone,
    position: "bottom-7 left-1/2 -translate-x-1/2",
    delay: 0.48,
  },
];

export function PublicHero() {
  const reduceMotion = useReducedMotion();

  return (
    <section className="relative min-h-[820px] px-4 pb-14 pt-36  lg:flex lg:min-h-[900px] lg:items-center lg:pb-20 lg:pt-10">
      <div className="relative mx-auto max-w-7xl">
        <div className="grid items-center gap-10 lg:grid-cols-[0.82fr_1.18fr] lg:gap-14">
          <div className="mx-auto max-w-2xl text-center lg:mx-0 lg:text-left">
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.45,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="inline-flex items-center gap-2 rounded-full border border-[#F5A623]/25 bg-white/70 px-4 py-2 text-xs font-black uppercase tracking-[0.17em] text-[#122B4E] shadow-sm backdrop-blur-xl"
            >
              <Sparkles className="h-4 w-4 text-[#F5A623]" />5 services. One
              platform.
            </motion.div>

            <motion.h1
              initial={reduceMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.55,
                delay: reduceMotion ? 0 : 0.06,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="mt-6 text-4xl font-black leading-[1.04] tracking-tight text-[#071527] sm:text-5xl lg:text-[3.7rem]"
            >
              Every advertising service,
              <span className="block text-[#F5A623]">in one clear place.</span>
            </motion.h1>

            <motion.p
              initial={reduceMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.55,
                delay: reduceMotion ? 0 : 0.12,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="mx-auto mt-5 max-w-xl text-base font-semibold leading-7 text-[#667B97] lg:mx-0"
            >
              Billboards, exhibitions, digital campaigns, creative production,
              and marketing.
            </motion.p>

            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.55,
                delay: reduceMotion ? 0 : 0.18,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start"
            >
              <Link
                href="/#services"
                className="group flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-6 text-sm font-black text-white shadow-xl shadow-[#122B4E]/20 transition duration-200 hover:-translate-y-0.5 hover:bg-[#0D213D] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F5A623]/20 sm:w-auto"
              >
                Explore services
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>

              <Link
                href="/billboards"
                className="group flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white/80 px-6 text-sm font-black text-[#122B4E] shadow-lg shadow-[#071527]/6 backdrop-blur-xl transition duration-200 hover:-translate-y-0.5 hover:border-[#F5A623]/40 hover:bg-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F5A623]/15 sm:w-auto"
              >
                Browse billboards
                <ArrowRight className="h-4 w-4 text-[#F5A623] transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
            </motion.div>
          </div>

          <motion.div
            initial={
              reduceMotion
                ? false
                : {
                    opacity: 0,
                    y: 20,
                    scale: 0.985,
                  }
            }
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
            }}
            transition={{
              duration: 0.65,
              delay: reduceMotion ? 0 : 0.1,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="relative"
          >
            <div className="relative overflow-hidden rounded-[2.25rem] border border-white/75 bg-[linear-gradient(145deg,rgba(255,255,255,0.70),rgba(255,255,255,0.36))] p-4 shadow-[0_32px_100px_rgba(7,21,39,0.13)] backdrop-blur-[32px] sm:p-5">
              <div className="pointer-events-none absolute inset-0">
                <div className="absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#F5A623]/12 blur-3xl" />

                <div className="absolute inset-0 sela-grid-bg opacity-[0.10]" />
              </div>

              {/* Tablet and mobile */}
              <div className="relative grid gap-3 sm:grid-cols-2 lg:hidden">
                {services.map((service, index) => (
                  <MobileServiceCard
                    key={service.title}
                    service={service}
                    index={index}
                    reduceMotion={Boolean(reduceMotion)}
                  />
                ))}

                <div className="col-span-full mt-1 flex items-center justify-center rounded-[1.25rem] bg-[#122B4E] px-5 py-4 text-white">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5A623] text-[#071527]">
                      <Sparkles className="h-5 w-5" />
                    </span>

                    <div>
                      <p className="text-sm font-black">SELA</p>
                      <p className="text-xs font-semibold text-white/60">
                        One advertising ecosystem
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Desktop */}
              <div className="relative hidden h-[410px] lg:block">
                <div className="pointer-events-none absolute left-1/2 top-1/2 h-[230px] w-[230px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[#F5A623]/35" />

                <div className="pointer-events-none absolute left-1/2 top-1/2 h-[330px] w-[330px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#122B4E]/6" />

                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                  <motion.div
                    animate={
                      reduceMotion
                        ? undefined
                        : {
                            scale: [1, 1.025, 1],
                          }
                    }
                    transition={{
                      duration: 4,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                    className="flex h-36 w-36 flex-col items-center justify-center rounded-full border-[7px] border-white bg-[#122B4E] text-center text-white shadow-[0_22px_60px_rgba(18,43,78,0.28)] xl:h-40 xl:w-40"
                  >
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F5A623] text-[#071527]">
                      <Sparkles className="h-5 w-5" />
                    </span>

                    <p className="mt-3 text-xl font-black">SELA</p>

                    <p className="mt-0.5 text-[10px] font-black uppercase tracking-[0.17em] text-white/55">
                      One platform
                    </p>
                  </motion.div>
                </div>

                {services.map((service, index) => (
                  <div
                    key={service.title}
                    className={`absolute ${service.position}`}
                  >
                    <DesktopServiceCard
                      service={service}
                      index={index}
                      reduceMotion={Boolean(reduceMotion)}
                    />
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

function DesktopServiceCard({
  service,
  index,
  reduceMotion,
}: {
  service: ServiceItem;
  index: number;
  reduceMotion: boolean;
}) {
  const Icon = service.icon;

  return (
    <motion.div
      initial={
        reduceMotion
          ? false
          : {
              opacity: 0,
              y: 10,
              scale: 0.96,
            }
      }
      animate={
        reduceMotion
          ? {
              opacity: 1,
              y: 0,
              scale: 1,
            }
          : {
              opacity: 1,
              y: [0, -5, 0],
              scale: 1,
            }
      }
      transition={{
        opacity: {
          duration: 0.4,
          delay: 0.22 + service.delay,
        },
        scale: {
          duration: 0.4,
          delay: 0.22 + service.delay,
        },
        y: reduceMotion
          ? {
              duration: 0.4,
            }
          : {
              duration: 4.8 + index * 0.35,
              delay: service.delay,
              repeat: Infinity,
              ease: "easeInOut",
            },
      }}
      className="group flex w-[180px] items-center gap-3 rounded-[1.15rem] border border-white/85 bg-white/74 p-3 shadow-[0_12px_32px_rgba(7,21,39,0.07)] backdrop-blur-xl transition-colors duration-200 hover:border-[#F5A623]/50"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[0.85rem] bg-[#122B4E] text-white transition duration-200 group-hover:bg-[#F5A623] group-hover:text-[#071527]">
        <Icon className="h-[1.1rem] w-[1.1rem]" />
      </span>

      <span className="min-w-0">
        <span className="block text-xs font-black leading-5 text-[#122B4E]">
          {service.title}
        </span>
      </span>
    </motion.div>
  );
}

function MobileServiceCard({
  service,
  index,
  reduceMotion,
}: {
  service: ServiceItem;
  index: number;
  reduceMotion: boolean;
}) {
  const Icon = service.icon;
  const isLast = index === services.length - 1;

  return (
    <motion.div
      initial={
        reduceMotion
          ? false
          : {
              opacity: 0,
              y: 10,
            }
      }
      animate={{
        opacity: 1,
        y: 0,
      }}
      transition={{
        duration: 0.35,
        delay: reduceMotion ? 0 : 0.08 + index * 0.06,
      }}
      className={`flex min-h-20 items-center gap-3 rounded-[1.15rem] border border-white/80 bg-white/90 p-3.5 shadow-lg shadow-[#071527]/6 ${
        isLast ? "sm:col-span-2" : ""
      }`}
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[0.9rem] bg-[#122B4E] text-white">
        <Icon className="h-5 w-5" />
      </span>

      <p className="text-sm font-black text-[#122B4E]">{service.title}</p>
    </motion.div>
  );
}
