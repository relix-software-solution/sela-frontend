"use client";

import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";
import {
  ArrowRight,
  Building2,
  CalendarDays,
  ChevronDown,
  Clock3,
  Grid2X2,
  Landmark,
  Loader2,
  MapPin,
  Search,
  Sparkles,
  Tent,
  Users,
} from "lucide-react";
import { motion } from "framer-motion";

import { PublicNavbar } from "@/components/public/PublicNavbar";
import type { Exhibition } from "@/types/exhibition";
import { usePublicExhibitionsQuery } from "@/features/exhibitions/public-exhibitions.hooks";

type StatusFilter =
  | "ALL"
  | "OPEN_NOW"
  | "COMING_SOON"
  | "ENDING_SOON"
  | "ENDED";

export default function PublicExhibitionsPage() {
  const [search, setSearch] = useState("");
  const [city, setCity] = useState("ALL");
  const [status, setStatus] = useState<StatusFilter>("ALL");

  const deferredSearch = useDeferredValue(search);

  const exhibitionsQuery = usePublicExhibitionsQuery({
    page: 1,
    limit: 20,
    search: deferredSearch.trim() || undefined,
  });

  const exhibitions = exhibitionsQuery.data?.data ?? [];

  const cities = useMemo(() => {
    const values = exhibitions
      .map((item) => item.city)
      .filter((value): value is string => Boolean(value?.trim()));

    return ["ALL", ...Array.from(new Set(values))];
  }, [exhibitions]);

  const filteredExhibitions = useMemo(() => {
    const value = deferredSearch.trim().toLowerCase();

    return exhibitions.filter((exhibition) => {
      const matchesSearch =
        !value ||
        [
          exhibition.title,
          exhibition.subtitle,
          exhibition.description,
          exhibition.city,
          exhibition.province,
          exhibition.country,
          exhibition.venueName,
        ]
          .filter(Boolean)
          .some((item) => item?.toLowerCase().includes(value));

      const matchesCity = city === "ALL" || exhibition.city === city;

      const matchesStatus =
        status === "ALL" || getExhibitionStatus(exhibition) === status;

      return matchesSearch && matchesCity && matchesStatus;
    });
  }, [city, deferredSearch, exhibitions, status]);

  const totalBooths = exhibitions.reduce(
    (sum, item) => sum + (item._count?.booths ?? item.booths?.length ?? 0),
    0,
  );

  const activeCount = exhibitions.filter(
    (item) => getExhibitionStatus(item) === "OPEN_NOW",
  ).length;

  return (
    <>
      <PublicNavbar />

      <main className="min-h-screen bg-[#F7F8FA]">
        <section className="relative overflow-hidden px-4 pb-20 pt-10">
          <BackgroundDecor />

          <div className="relative mx-auto max-w-7xl">
            <HeroSection
              totalExhibitions={exhibitions.length}
              totalBooths={totalBooths}
              activeCount={activeCount}
            />

            <FilterPanel
              search={search}
              city={city}
              status={status}
              cities={cities}
              resultCount={filteredExhibitions.length}
              onSearchChange={setSearch}
              onCityChange={setCity}
              onStatusChange={setStatus}
            />

            <section className="mt-10">
              {exhibitionsQuery.isLoading && (
                <CenteredState
                  icon={<Loader2 className="h-6 w-6 animate-spin" />}
                  title="Loading exhibitions..."
                  description="Preparing available exhibitions for you."
                />
              )}

              {exhibitionsQuery.isError && (
                <CenteredState
                  icon={<Tent className="h-7 w-7" />}
                  title="Could not load exhibitions"
                  description="Please try again later."
                />
              )}

              {!exhibitionsQuery.isLoading &&
                !exhibitionsQuery.isError &&
                filteredExhibitions.length === 0 && (
                  <CenteredState
                    icon={<Tent className="h-7 w-7" />}
                    title="No exhibitions found"
                    description="Try changing the city, status, or search keyword."
                  />
                )}

              {!exhibitionsQuery.isLoading &&
                !exhibitionsQuery.isError &&
                filteredExhibitions.length > 0 && (
                  <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                    {filteredExhibitions.map((exhibition, index) => (
                      <ExhibitionCard
                        key={exhibition.id}
                        exhibition={exhibition}
                        index={index}
                      />
                    ))}
                  </div>
                )}
            </section>
          </div>
        </section>
      </main>
    </>
  );
}

function HeroSection({
  totalExhibitions,
  totalBooths,
  activeCount,
}: {
  totalExhibitions: number;
  totalBooths: number;
  activeCount: number;
}) {
  return (
    <section className="mx-auto max-w-5xl text-center">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="mx-auto inline-flex items-center gap-2 rounded-full border border-[#122B4E]/10 bg-white/85 px-4 py-2 text-xs font-black uppercase tracking-[0.16em] text-[#122B4E] shadow-sm backdrop-blur-xl"
      >
        <Sparkles className="h-4 w-4 text-[#F5A623]" />
        Public exhibitions
      </motion.div>

      <motion.h1
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: 0.08 }}
        className="mx-auto mt-7 max-w-5xl text-4xl font-black tracking-tight text-[#071527] sm:text-5xl lg:text-7xl"
      >
        Discover exhibitions and{" "}
        <span className="bg-gradient-to-r from-[#122B4E] via-[#2D4F7F] to-[#F5A623] bg-clip-text text-transparent">
          book your booth.
        </span>
      </motion.h1>

      <motion.p
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: 0.14 }}
        className="mx-auto mt-6 max-w-3xl text-base font-semibold leading-8 text-[#5F7693] sm:text-lg"
      >
        Choose the right exhibition, explore its interactive map, filter booths
        by sector, and request the perfect space for your brand.
      </motion.p>

      <motion.div
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: 0.2 }}
        className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row"
      >
        <a
          href="#exhibitions-list"
          className="inline-flex h-14 items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-7 text-sm font-black text-white shadow-xl shadow-[#122B4E]/20 transition hover:-translate-y-0.5 hover:bg-[#F5A623] hover:text-[#071527]"
        >
          Browse exhibitions
          <ArrowRight className="h-4 w-4" />
        </a>

        <a
          href="#how-it-works"
          className="inline-flex h-14 items-center justify-center rounded-2xl border border-slate-200 bg-white px-7 text-sm font-black text-[#122B4E] shadow-sm transition hover:-translate-y-0.5 hover:border-[#F5A623]"
        >
          How it works
        </a>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: 0.26 }}
        className="mx-auto mt-10 grid max-w-3xl gap-3 sm:grid-cols-3"
      >
        <HeroStat value={`${activeCount}+`} label="Open exhibitions" />
        <HeroStat value={`${totalBooths}+`} label="Available spaces" />
        <HeroStat value={`${totalExhibitions}+`} label="Listed events" />
      </motion.div>
    </section>
  );
}

function FilterPanel({
  search,
  city,
  status,
  cities,
  resultCount,
  onSearchChange,
  onCityChange,
  onStatusChange,
}: {
  search: string;
  city: string;
  status: StatusFilter;
  cities: string[];
  resultCount: number;
  onSearchChange: (value: string) => void;
  onCityChange: (value: string) => void;
  onStatusChange: (value: StatusFilter) => void;
}) {
  return (
    <section
      id="exhibitions-list"
      className="mt-14 rounded-[2.25rem] border border-white/80 bg-white/85 p-4 shadow-[0_24px_70px_rgba(7,21,39,0.10)] backdrop-blur-xl sm:p-5"
    >
      <div className="grid gap-3 lg:grid-cols-[220px_minmax(0,1fr)]">
        <label className="relative">
          <select
            value={city}
            onChange={(event) => onCityChange(event.target.value)}
            className="h-14 w-full appearance-none rounded-2xl border border-slate-200 bg-[#F4F7FB] px-4 pr-10 text-sm font-black text-[#071527] outline-none transition focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10"
          >
            {cities.map((item) => (
              <option key={item} value={item}>
                {item === "ALL" ? "All cities" : item}
              </option>
            ))}
          </select>

          <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5F7693]" />
        </label>

        <div className="flex h-14 items-center gap-3 rounded-2xl border border-slate-200 bg-[#F4F7FB] px-4 transition focus-within:border-[#F5A623] focus-within:ring-4 focus-within:ring-[#F5A623]/10">
          <Search className="h-5 w-5 shrink-0 text-[#7B8EA8]" />

          <input
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search by exhibition, venue, city..."
            className="w-full bg-transparent text-sm font-bold text-[#071527] outline-none placeholder:text-[#7B8EA8]"
          />

          {search.trim() && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className="rounded-xl bg-white px-3 py-1.5 text-xs font-black text-[#122B4E] shadow-sm"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <p className="text-sm font-bold text-[#7B8EA8]">
          {resultCount} exhibition{resultCount === 1 ? "" : "s"} matching your
          filters
        </p>

        <div className="flex flex-wrap gap-2">
          <StatusChip
            active={status === "ALL"}
            onClick={() => onStatusChange("ALL")}
          >
            All
          </StatusChip>

          <StatusChip
            active={status === "OPEN_NOW"}
            onClick={() => onStatusChange("OPEN_NOW")}
          >
            Open now
          </StatusChip>

          <StatusChip
            active={status === "COMING_SOON"}
            onClick={() => onStatusChange("COMING_SOON")}
          >
            Coming soon
          </StatusChip>

          <StatusChip
            active={status === "ENDING_SOON"}
            onClick={() => onStatusChange("ENDING_SOON")}
          >
            Ending soon
          </StatusChip>

          <StatusChip
            active={status === "ENDED"}
            onClick={() => onStatusChange("ENDED")}
          >
            Ended
          </StatusChip>
        </div>
      </div>
    </section>
  );
}

function ExhibitionCard({
  exhibition,
  index,
}: {
  exhibition: Exhibition;
  index: number;
}) {
  const boothCount =
    exhibition._count?.booths ?? exhibition.booths?.length ?? 0;

  const href = `/exhibitions/${exhibition.slug || exhibition.id}`;

  const location =
    [exhibition.city, exhibition.province].filter(Boolean).join(", ") ||
    exhibition.country ||
    "Location not specified";

  const status = getExhibitionStatus(exhibition);
  const countdown = getCountdownParts(exhibition.startsAt);
  const sectorsCount =
    exhibition._count?.sectors ?? exhibition.sectors?.length ?? 0;

  return (
    <motion.article
      initial={{ opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.5, delay: index * 0.06 }}
      className="group overflow-hidden rounded-[2rem] border border-white/80 bg-white shadow-[0_20px_60px_rgba(7,21,39,0.09)] transition duration-500 hover:-translate-y-1.5 hover:shadow-[0_35px_90px_rgba(7,21,39,0.16)]"
    >
      <Link href={href}>
        <div className="relative aspect-[16/9] overflow-hidden bg-[#122B4E]">
          {exhibition.heroImageUrl || exhibition.mapImageUrl ? (
            <img
              src={exhibition.heroImageUrl || exhibition.mapImageUrl || ""}
              alt={exhibition.title}
              className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center">
              <Tent className="h-16 w-16 text-[#F5A623]" />
            </div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-[#071527]/85 via-[#071527]/25 to-transparent" />

          <div className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1.5 text-xs font-black text-[#122B4E] shadow-sm backdrop-blur-xl">
            {getPrimaryCategory(exhibition)}
          </div>

          <div
            className={`absolute right-4 top-4 rounded-full px-3 py-1.5 text-xs font-black shadow-sm backdrop-blur-xl ${getStatusClass(
              status,
            )}`}
          >
            {getStatusLabel(status)}
          </div>

          <div className="absolute bottom-4 left-4 right-4">
            <h2 className="line-clamp-1 text-2xl font-black text-white">
              {exhibition.title}
            </h2>

            <p className="mt-2 line-clamp-2 text-sm font-semibold leading-6 text-white/75">
              {exhibition.subtitle ||
                exhibition.description ||
                "Explore booths and book your exhibition space."}
            </p>
          </div>
        </div>

        <div className="p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <InfoTile
              icon={<MapPin className="h-4 w-4" />}
              label="City"
              value={location}
            />

            <InfoTile
              icon={<CalendarDays className="h-4 w-4" />}
              label="Date"
              value={formatDate(exhibition.startsAt)}
            />

            <InfoTile
              icon={<Grid2X2 className="h-4 w-4" />}
              label="Sectors"
              value={sectorsCount > 0 ? String(sectorsCount) : "View map"}
            />

            <InfoTile
              icon={<Users className="h-4 w-4" />}
              label="Booths"
              value={boothCount > 0 ? String(boothCount) : "View map"}
            />
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-black text-[#071527]">
                Registration countdown
              </p>

              <p className="text-xs font-bold text-[#7B8EA8]">
                {countdown.isStarted
                  ? "Started"
                  : `Starts ${formatDate(exhibition.startsAt)}`}
              </p>
            </div>

            <div className="mt-3 grid grid-cols-4 gap-2">
              <CountdownBox value={countdown.days} label="Days" />
              <CountdownBox value={countdown.hours} label="Hours" />
              <CountdownBox value={countdown.minutes} label="Min" />
              <CountdownBox value={countdown.seconds} label="Sec" />
            </div>

            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#EEF2F8]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#122B4E] to-[#F5A623]"
                style={{ width: `${countdown.progress}%` }}
              />
            </div>
          </div>

          <div className="mt-5 grid grid-cols-[0.75fr_1.25fr] gap-2">
            <Link
              href={href}
              className="flex h-12 items-center justify-center rounded-2xl border border-slate-200 bg-white text-sm font-black text-[#122B4E] transition hover:border-[#F5A623]"
            >
              Details
            </Link>

            <Link
              href={href}
              className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#122B4E] text-sm font-black text-white shadow-lg shadow-[#122B4E]/20 transition hover:bg-[#F5A623] hover:text-[#071527]"
            >
              Enter exhibition
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </Link>
    </motion.article>
  );
}

function HeroStat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-[1.5rem] border border-white/80 bg-white/75 px-6 py-5 shadow-[0_18px_45px_rgba(7,21,39,0.08)] backdrop-blur-xl">
      <p className="text-3xl font-black text-[#F5A623]">{value}</p>
      <p className="mt-1 text-sm font-bold text-[#5F7693]">{label}</p>
    </div>
  );
}

function StatusChip({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`h-10 rounded-2xl px-4 text-sm font-black transition ${
        active
          ? "bg-[#122B4E] text-white shadow-lg shadow-[#122B4E]/15"
          : "bg-[#F4F7FB] text-[#122B4E] hover:bg-[#F5A623]/15"
      }`}
    >
      {children}
    </button>
  );
}

function InfoTile({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl bg-[#F7F8FA] px-4 py-3">
      <div className="flex items-center gap-2 text-[#7B8EA8]">
        {icon}
        <p className="text-[10px] font-black uppercase tracking-wide">
          {label}
        </p>
      </div>

      <p className="mt-1 line-clamp-1 text-sm font-black text-[#122B4E]">
        {value}
      </p>
    </div>
  );
}

function CountdownBox({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-2xl bg-[#F4F7FB] px-2 py-3 text-center">
      <p className="text-lg font-black text-[#071527]">{value}</p>
      <p className="mt-0.5 text-[10px] font-bold text-[#7B8EA8]">{label}</p>
    </div>
  );
}

function CenteredState({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex min-h-72 items-center justify-center text-center">
      <div>
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5A623]/15 text-[#122B4E]">
          {icon}
        </div>

        <h3 className="mt-4 text-xl font-black text-[#071527]">{title}</h3>

        <p className="mt-2 text-sm font-semibold text-[#5F7693]">
          {description}
        </p>
      </div>
    </div>
  );
}

function BackgroundDecor() {
  return (
    <div className="pointer-events-none absolute inset-0">
      <div className="absolute left-1/2 top-0 h-[560px] w-[560px] -translate-x-1/2 rounded-full bg-[#F5A623]/12 blur-[130px]" />
      <div className="absolute right-0 top-24 h-[460px] w-[460px] rounded-full bg-[#2D4F7F]/10 blur-[130px]" />
      <div className="absolute -left-32 top-44 h-[440px] w-[440px] rounded-full bg-[#122B4E]/10 blur-[130px]" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(18,43,78,0.045)_1px,transparent_1px),linear-gradient(to_bottom,rgba(18,43,78,0.045)_1px,transparent_1px)] bg-[size:72px_72px] [mask-image:radial-gradient(circle_at_top,black,transparent_76%)]" />
    </div>
  );
}

/* ---------------- helpers ---------------- */

function getPrimaryCategory(exhibition: Exhibition) {
  return exhibition.sectors?.[0]?.title || "Exhibition";
}

function getExhibitionStatus(exhibition: Exhibition): StatusFilter {
  const now = Date.now();
  const startsAt = exhibition.startsAt
    ? new Date(exhibition.startsAt).getTime()
    : null;
  const endsAt = exhibition.endsAt
    ? new Date(exhibition.endsAt).getTime()
    : null;

  if (endsAt && endsAt < now) return "ENDED";
  if (startsAt && startsAt > now) return "COMING_SOON";
  if (endsAt && endsAt - now <= 1000 * 60 * 60 * 24 * 3) return "ENDING_SOON";

  return "OPEN_NOW";
}

function getStatusLabel(status: StatusFilter) {
  if (status === "OPEN_NOW") return "Open now";
  if (status === "COMING_SOON") return "Coming soon";
  if (status === "ENDING_SOON") return "Ending soon";
  if (status === "ENDED") return "Ended";
  return "All";
}

function getStatusClass(status: StatusFilter) {
  if (status === "OPEN_NOW") return "bg-emerald-500/90 text-white";
  if (status === "COMING_SOON") return "bg-[#F5A623]/95 text-[#071527]";
  if (status === "ENDING_SOON") return "bg-orange-500/90 text-white";
  if (status === "ENDED") return "bg-slate-200/90 text-slate-600";

  return "bg-white/90 text-[#122B4E]";
}

function getCountdownParts(value?: string | null) {
  if (!value) {
    return {
      days: "00",
      hours: "00",
      minutes: "00",
      seconds: "00",
      progress: 0,
      isStarted: false,
    };
  }

  const target = new Date(value).getTime();
  const now = Date.now();
  const diff = Math.max(0, target - now);

  const totalDaysWindow = 30;
  const maxDiff = totalDaysWindow * 24 * 60 * 60 * 1000;
  const progress = Math.min(100, Math.max(8, 100 - (diff / maxDiff) * 100));

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);

  return {
    days: String(days).padStart(2, "0"),
    hours: String(hours).padStart(2, "0"),
    minutes: String(minutes).padStart(2, "0"),
    seconds: String(seconds).padStart(2, "0"),
    progress,
    isStarted: diff === 0,
  };
}

function formatDate(value?: string | null) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  }).format(date);
}
