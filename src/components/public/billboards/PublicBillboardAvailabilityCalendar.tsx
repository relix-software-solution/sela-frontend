"use client";
import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CalendarRange,
  Loader2,
  X,
} from "lucide-react";

import { usePublicBillboardAvailabilityQuery } from "@/features/availability/public-availability.hooks";
import type { PublicAvailabilityConflict } from "@/features/availability/public-availability.api";
import {
  getHijriDateParts,
  getHijriOccasion,
  shortHijriMonth,
  type HijriOccasionTone,
} from "@/lib/hijri-calendar";

type PublicBillboardAvailabilityCalendarProps = {
  billboardId: string;
};

type DayStatus = "AVAILABLE" | "BOOKED" | "UNAVAILABLE";

const weekDays = ["S", "M", "T", "W", "T", "F", "S"];

export function PublicBillboardAvailabilityCalendar({
  billboardId,
}: PublicBillboardAvailabilityCalendarProps) {
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [annualDialogOpen, setAnnualDialogOpen] = useState(false);

  useEffect(() => {
    if (!annualDialogOpen) return;

    const originalBodyOverflow = document.body.style.overflow;
    const originalHtmlOverflow = document.documentElement.style.overflow;

    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = originalBodyOverflow;
      document.documentElement.style.overflow = originalHtmlOverflow;
    };
  }, [annualDialogOpen]);

  const monthRange = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const firstDay = new Date(year, month, 1, 0, 0, 0, 0);
    const lastDay = new Date(year, month + 1, 0, 23, 59, 59, 999);

    return {
      startDate: firstDay.toISOString(),
      endDate: lastDay.toISOString(),
    };
  }, [currentDate]);

  const availabilityQuery = usePublicBillboardAvailabilityQuery(
    {
      billboardId,
      startDate: monthRange.startDate,
      endDate: monthRange.endDate,
    },
    Boolean(billboardId),
  );

  const conflicts = availabilityQuery.data?.conflicts ?? [];

  const calendarDays = useMemo(() => {
    return buildMonthCalendarDays(
      currentDate.getFullYear(),
      currentDate.getMonth(),
    );
  }, [currentDate]);

  function previousMonth() {
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1),
    );
  }

  function nextMonth() {
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1),
    );
  }

  function previousYear() {
    setCurrentDate(
      new Date(currentDate.getFullYear() - 1, currentDate.getMonth(), 1),
    );
  }

  function nextYear() {
    setCurrentDate(
      new Date(currentDate.getFullYear() + 1, currentDate.getMonth(), 1),
    );
  }

  function getDayStatus(day: Date): DayStatus {
    const matchedConflict = conflicts.find((conflict) =>
      isDateInsideConflict(day, conflict),
    );

    if (!matchedConflict) return "AVAILABLE";

    if (matchedConflict.type === "APPROVED_BOOKING") {
      return "BOOKED";
    }

    return "UNAVAILABLE";
  }

  return (
    <>
      <section className="rounded-[1.5rem] border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[0.9rem] bg-[#122B4E] text-white">
              <CalendarDays className="h-5 w-5" />
            </div>

            <div className="min-w-0">
              <h2 className="text-lg font-black text-[#071527]">
                Availability
              </h2>

              <p className="mt-0.5 text-xs font-semibold text-[#60728D]">
                Gregorian and Hijri date preview
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 rounded-full border border-slate-200 bg-[#F8FAFC] p-1">
            <button
              type="button"
              onClick={previousMonth}
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#122B4E] transition hover:bg-white"
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={nextMonth}
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#122B4E] transition hover:bg-white"
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setAnnualDialogOpen(true)}
          className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-[1rem] border border-[#122B4E]/10 bg-[#122B4E] px-4 text-sm font-black text-white shadow-md shadow-[#122B4E]/15 transition hover:-translate-y-0.5 hover:bg-[#0d213d]"
        >
          <CalendarRange className="h-4 w-4 text-[#F5A623]" />
          View annual agenda
        </button>

        <div className="mt-4 rounded-[1rem] border border-slate-200 bg-[#F8FAFC] p-3">
          <p className="mb-3 text-center text-sm font-black text-[#122B4E]">
            {new Intl.DateTimeFormat("en", {
              month: "long",
              year: "numeric",
            }).format(currentDate)}
          </p>

          {availabilityQuery.isLoading ? (
            <div className="flex min-h-[240px] items-center justify-center rounded-[0.9rem] bg-white">
              <div className="flex items-center gap-2 text-sm font-black text-[#122B4E]">
                <Loader2 className="h-4 w-4 animate-spin text-[#F5A623]" />
                Loading...
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-1">
              {weekDays.map((day, index) => (
                <div
                  key={`${day}-${index}`}
                  className="flex h-7 items-center justify-center text-[10px] font-black uppercase tracking-[0.12em] text-[#7B8EA8]"
                >
                  {day}
                </div>
              ))}

              {calendarDays.map((day, index) => {
                if (!day) {
                  return <div key={`empty-${index}`} />;
                }

                const status = getDayStatus(day);
                const hijriDate = getHijriDateParts(day);
                const occasion = getHijriOccasion(day);

                const titleParts = [
                  status === "BOOKED"
                    ? "Booked"
                    : status === "UNAVAILABLE"
                      ? "Unavailable"
                      : "Available",
                  `Hijri: ${hijriDate.label}`,
                  occasion ? `Occasion: ${occasion.title}` : null,
                ].filter(Boolean);

                return (
                  <div
                    key={day.toISOString()}
                    className={buildDayClassName(status)}
                    title={titleParts.join(" · ")}
                  >
                    <span className="text-sm font-black leading-none">
                      {day.getDate()}
                    </span>

                    <span className="mt-1 max-w-full truncate text-[8.5px] font-black leading-none text-[#60728D]">
                      {hijriDate.day} {shortHijriMonth(hijriDate.month)}
                    </span>

                    <div className="mt-1 flex min-h-1.5 items-center gap-1">
                      {status !== "AVAILABLE" && (
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            status === "BOOKED" ? "bg-red-500" : "bg-[#F5A623]"
                          }`}
                        />
                      )}

                      {occasion && (
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${getOccasionDotClassName(
                            occasion.tone,
                          )}`}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <LegendDot color="emerald" label="Available" />
          <LegendDot color="red" label="Booked" />
          <LegendDot color="amber" label="Unavailable" />
          <LegendDot color="navy" label="Hijri occasion" />
        </div>
      </section>

      <AnnualAgendaDialog
        open={annualDialogOpen}
        year={currentDate.getFullYear()}
        onClose={() => setAnnualDialogOpen(false)}
        onPreviousYear={previousYear}
        onNextYear={nextYear}
      />
    </>
  );
}

function AnnualAgendaDialog({
  open,
  year,
  onClose,
  onPreviousYear,
  onNextYear,
}: {
  open: boolean;
  year: number;
  onClose: () => void;
  onPreviousYear: () => void;
  onNextYear: () => void;
}) {
  if (!open) return null;

  const months = Array.from({ length: 12 }, (_, index) => index);

  return (
    <div
      className="fixed inset-0 z-[900] flex items-center justify-center bg-[#071527]/55 px-3 py-4 backdrop-blur-md sm:px-5"
      onClick={onClose}
    >
      <section
        className="flex max-h-[72vh] w-full max-w-[95rem] flex-col overflow-hidden rounded-[1.75rem] border border-white/70 bg-white shadow-2xl shadow-[#071527]/25"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="shrink-0 border-b border-slate-200 bg-[#F8FAFC] px-4 py-4 sm:px-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[1rem] bg-[#122B4E] text-white shadow-lg shadow-[#122B4E]/20">
                <CalendarRange className="h-6 w-6 text-[#F5A623]" />
              </div>

              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-[0.24em] text-[#F5A623]">
                  Annual Agenda
                </p>

                <h3 className="mt-1 text-2xl font-black tracking-tight text-[#071527]">
                  Full year calendar — {year}
                </h3>

                <p className="mt-1 text-sm font-semibold text-[#60728D]">
                  12-month Gregorian calendar with Hijri date preview and Hijri
                  occasion markers.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 sm:justify-end">
              <div className="flex items-center gap-1 rounded-full border border-slate-200 bg-white p-1">
                <button
                  type="button"
                  onClick={onPreviousYear}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-[#122B4E] transition hover:bg-[#F8FAFC]"
                  aria-label="Previous year"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <div className="min-w-[84px] px-2 text-center text-sm font-black text-[#122B4E]">
                  {year}
                </div>

                <button
                  type="button"
                  onClick={onNextYear}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-[#122B4E] transition hover:bg-[#F8FAFC]"
                  aria-label="Next year"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[1rem] border border-slate-200 bg-white text-[#122B4E] transition hover:border-red-200 hover:bg-red-50 hover:text-red-500"
                aria-label="Close annual agenda"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <LegendDot color="emerald" label="Available" />
            <LegendDot color="red" label="Booked" />
            <LegendDot color="amber" label="Unavailable" />
            <LegendDot color="navy" label="Hijri occasion" />
          </div>
        </header>

        <div className="sela-scrollbar min-h-0 flex-1 overflow-y-auto bg-white p-3 sm:p-4">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {months.map((month) => (
              <AnnualMonthCalendar key={month} year={year} month={month} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

function AnnualMonthCalendar({ year, month }: { year: number; month: number }) {
  const days = useMemo(() => {
    return buildMonthCalendarDays(year, month);
  }, [year, month]);

  const monthLabel = new Intl.DateTimeFormat("en", {
    month: "long",
  }).format(new Date(year, month, 1));

  const occasionsCount = useMemo(() => {
    return days.filter((day) => day && getHijriOccasion(day)).length;
  }, [days]);

  return (
    <section className="overflow-hidden rounded-[1.25rem] border border-slate-200 bg-[#F8FAFC] shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-3 py-3">
        <div>
          <h4 className="text-sm font-black text-[#071527]">{monthLabel}</h4>

          <p className="mt-0.5 text-[10px] font-black uppercase tracking-[0.14em] text-[#60728D]">
            {year}
          </p>
        </div>

        <span className="rounded-full bg-[#122B4E]/8 px-2.5 py-1 text-[10px] font-black text-[#122B4E]">
          {occasionsCount} Hijri
        </span>
      </div>

      <div className="p-3">
        <div className="grid grid-cols-7 gap-1">
          {weekDays.map((day, index) => (
            <div
              key={`${day}-${index}`}
              className="flex h-6 items-center justify-center text-[9px] font-black uppercase tracking-[0.1em] text-[#7B8EA8]"
            >
              {day}
            </div>
          ))}

          {days.map((day, index) => {
            if (!day) {
              return <div key={`empty-${month}-${index}`} className="h-10" />;
            }

            const hijriDate = getHijriDateParts(day);
            const occasion = getHijriOccasion(day);

            return (
              <div
                key={day.toISOString()}
                title={
                  occasion
                    ? `${occasion.title} · Hijri: ${hijriDate.label}`
                    : `Hijri: ${hijriDate.label}`
                }
                className={`flex h-10 flex-col items-center justify-center rounded-[0.65rem] border text-[10px] font-black leading-none transition hover:-translate-y-0.5 ${
                  occasion
                    ? "border-[#2D4F7F]/35 bg-[#2D4F7F]/8 text-[#122B4E] hover:bg-[#2D4F7F]/12"
                    : "border-slate-200 bg-white text-[#122B4E] hover:border-[#122B4E]/20"
                }`}
              >
                <span className="text-[11px] font-black leading-none">
                  {day.getDate()}
                </span>

                <span className="mt-0.5 max-w-full truncate text-[7px] font-black leading-none text-[#60728D]">
                  {hijriDate.day} {shortHijriMonth(hijriDate.month)}
                </span>

                <div className="mt-0.5 flex h-1.5 items-center justify-center">
                  {occasion && (
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${getOccasionDotClassName(
                        occasion.tone,
                      )}`}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function buildMonthCalendarDays(year: number, month: number) {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);

  const leadingEmptyDays = firstDay.getDay();
  const daysInMonth = lastDay.getDate();

  const result: Array<Date | null> = [];

  for (let index = 0; index < leadingEmptyDays; index += 1) {
    result.push(null);
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    result.push(new Date(year, month, day));
  }

  return result;
}

function buildDayClassName(status: DayStatus) {
  const base =
    "flex h-12 flex-col items-center justify-center rounded-[0.75rem] border text-xs font-black leading-none transition hover:-translate-y-0.5";

  if (status === "BOOKED") {
    return `${base} border-red-200 bg-red-100 text-red-700 hover:bg-red-100`;
  }

  if (status === "UNAVAILABLE") {
    return `${base} border-[#F5A623]/45 bg-[#FFF3D8] text-[#122B4E] hover:bg-[#FFE8AA]`;
  }

  return `${base} border-slate-200 bg-white text-[#122B4E] hover:border-[#122B4E]/25 hover:bg-[#F8FAFC]`;
}

function LegendDot({
  color,
  label,
}: {
  color: "emerald" | "red" | "amber" | "navy";
  label: string;
}) {
  return (
    <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5">
      <span className={`h-2.5 w-2.5 rounded-full ${getLegendColor(color)}`} />

      <span className="text-xs font-black text-[#122B4E]">{label}</span>
    </div>
  );
}

function getLegendColor(color: "emerald" | "red" | "amber" | "navy") {
  if (color === "emerald") return "bg-emerald-500";
  if (color === "red") return "bg-red-500";
  if (color === "navy") return "bg-[#2D4F7F]";

  return "bg-[#F5A623]";
}

function getOccasionDotClassName(tone: HijriOccasionTone) {
  if (tone === "green") return "bg-[#2D4F7F]";
  if (tone === "red") return "bg-[#122B4E]";
  if (tone === "navy") return "bg-[#071527]";

  return "bg-[#2D4F7F]";
}

function isDateInsideConflict(day: Date, conflict: PublicAvailabilityConflict) {
  const current = normalizeDate(day);
  const start = normalizeDate(new Date(conflict.startDate));
  const end = normalizeDate(new Date(conflict.endDate));

  return current >= start && current <= end;
}

function normalizeDate(date: Date) {
  const normalized = new Date(date);
  normalized.setHours(0, 0, 0, 0);
  return normalized;
}
