"use client";

import { useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";

type SelaDateRangePickerProps = {
  startDate: string;
  endDate: string;
  onChange: (range: { startDate: string; endDate: string }) => void;
  label?: string;
  disabled?: boolean;
  minDate?: string;
  className?: string;
};

type RangeStep = "START" | "END";

const weekDays = ["S", "M", "T", "W", "T", "F", "S"];

export function SelaDateRangePicker({
  startDate,
  endDate,
  onChange,
  label = "Campaign dates",
  disabled = false,
  minDate,
  className = "",
}: SelaDateRangePickerProps) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<RangeStep>("START");
  const [hoveredDate, setHoveredDate] = useState<Date | null>(null);

  const [currentMonth, setCurrentMonth] = useState(() => {
    if (startDate) return parseLocalDate(startDate);
    return new Date();
  });

  const selectedStart = startDate ? parseLocalDate(startDate) : null;
  const selectedEnd = endDate ? parseLocalDate(endDate) : null;
  const min = minDate ? parseLocalDate(minDate) : normalizeDate(new Date());

  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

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
  }, [currentMonth]);

  const previewRange =
    selectedStart && !selectedEnd && hoveredDate
      ? normalizeRange(selectedStart, hoveredDate)
      : null;

  const hasRange = Boolean(startDate || endDate);

  function previousMonth() {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1),
    );
  }

  function nextMonth() {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1),
    );
  }

  function handleSelectDate(date: Date) {
    if (disabled) return;

    const normalizedDate = normalizeDate(date);
    if (normalizedDate < min) return;

    if (step === "START" || !selectedStart || selectedEnd) {
      onChange({
        startDate: toDateInputValue(normalizedDate),
        endDate: "",
      });

      setStep("END");
      setHoveredDate(normalizedDate);
      return;
    }

    const range = normalizeRange(selectedStart, normalizedDate);

    onChange({
      startDate: toDateInputValue(range.startDate),
      endDate: toDateInputValue(range.endDate),
    });

    setStep("START");
    setHoveredDate(null);
    setOpen(false);
  }

  function clearRange() {
    onChange({
      startDate: "",
      endDate: "",
    });

    setStep("START");
    setHoveredDate(null);
    setOpen(false);
  }

  return (
    <div className={`relative ${className}`}>
      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="text-sm font-black text-[#122B4E]">{label}</p>

        {hasRange && (
          <button
            type="button"
            onClick={clearRange}
            disabled={disabled}
            className="inline-flex items-center gap-1 text-xs font-black text-[#60728D] transition hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X className="h-3.5 w-3.5" />
            Clear
          </button>
        )}
      </div>

      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((value) => !value)}
        className={`grid w-full gap-2 rounded-[0.95rem] border bg-white p-2 text-left transition disabled:cursor-not-allowed disabled:opacity-60 sm:grid-cols-2 ${
          open
            ? "border-[#122B4E] ring-4 ring-[#122B4E]/8"
            : "border-slate-200 hover:border-[#122B4E]/30"
        }`}
      >
        <DateBox
          title="Start"
          value={startDate ? formatDisplayDate(startDate) : "Start date"}
          active={open && step === "START"}
        />

        <DateBox
          title="End"
          value={endDate ? formatDisplayDate(endDate) : "End date"}
          active={open && step === "END"}
        />
      </button>

      {open && !disabled && (
        <div className="absolute left-1/2 top-[calc(100%+0.45rem)] z-[80] w-full max-w-[420px] -translate-x-1/2 overflow-hidden rounded-[1rem] border border-[#122B4E]/15 bg-white shadow-2xl shadow-[#071527]/20">
          <div className="bg-[#122B4E] px-3 py-2.5 text-white">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[8px] font-black uppercase tracking-[0.2em] text-[#F5A623]">
                  Date Range
                </p>

                <h3 className="mt-0.5 text-xs font-black text-white">
                  {step === "START" ? "Pick start date" : "Pick end date"}
                </h3>
              </div>

              <div className="flex items-center gap-1 rounded-full bg-white/10 p-0.5">
                <button
                  type="button"
                  onClick={previousMonth}
                  className="flex h-7 w-7 items-center justify-center rounded-full text-white transition hover:bg-white/10"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={nextMonth}
                  className="flex h-7 w-7 items-center justify-center rounded-full text-white transition hover:bg-white/10"
                  aria-label="Next month"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <p className="mt-2 text-center text-xs font-black text-white">
              {new Intl.DateTimeFormat("en", {
                month: "long",
                year: "numeric",
              }).format(currentMonth)}
            </p>
          </div>

          <div className="p-2.5">
            <div className="grid grid-cols-7 gap-1">
              {weekDays.map((day, index) => (
                <div
                  key={`${day}-${index}`}
                  className="flex h-5 items-center justify-center text-[9px] font-black text-[#7B8EA8]"
                >
                  {day}
                </div>
              ))}

              {calendarDays.map((day, index) => {
                if (!day) {
                  return <div key={`empty-${index}`} />;
                }

                const normalizedDay = normalizeDate(day);
                const isDisabled = normalizedDay < min;

                const state = getDayState({
                  day: normalizedDay,
                  selectedStart,
                  selectedEnd,
                  previewRange,
                });

                return (
                  <button
                    key={day.toISOString()}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => handleSelectDate(day)}
                    onMouseEnter={() => setHoveredDate(day)}
                    onFocus={() => setHoveredDate(day)}
                    className={buildDayClassName(state, isDisabled)}
                  >
                    {day.getDate()}
                  </button>
                );
              })}
            </div>

            <div className="mt-2 flex items-center justify-between gap-2 rounded-[0.75rem] bg-[#F8FAFC] px-2.5 py-2">
              <div className="flex items-center gap-3">
                <LegendDot color="bg-[#122B4E]" label="Selected" />
                <LegendDot color="bg-[#F5A623]" label="Preview" />
              </div>

              <p className="text-[10px] font-black text-[#122B4E]">
                {step === "START" ? "Start" : "End"}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DateBox({
  title,
  value,
  active,
}: {
  title: string;
  value: string;
  active: boolean;
}) {
  return (
    <div
      className={`rounded-[0.8rem] border px-3 py-2 transition ${
        active
          ? "border-[#122B4E] bg-[#122B4E]/7"
          : "border-slate-200 bg-[#F8FAFC]"
      }`}
    >
      <div className="flex items-center gap-2">
        <CalendarDays
          className={`h-3.5 w-3.5 ${
            active ? "text-[#122B4E]" : "text-[#7B8EA8]"
          }`}
        />

        <p className="text-[8px] font-black uppercase tracking-[0.16em] text-[#7B8EA8]">
          {title}
        </p>
      </div>

      <p className="mt-1 text-xs font-black text-[#122B4E]">{value}</p>
    </div>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className={`h-2 w-2 rounded-full ${color}`} />
      <span className="text-[10px] font-bold text-[#60728D]">{label}</span>
    </div>
  );
}

function getDayState({
  day,
  selectedStart,
  selectedEnd,
  previewRange,
}: {
  day: Date;
  selectedStart: Date | null;
  selectedEnd: Date | null;
  previewRange: { startDate: Date; endDate: Date } | null;
}) {
  if (selectedStart && isSameDay(day, selectedStart)) return "START";
  if (selectedEnd && isSameDay(day, selectedEnd)) return "END";

  if (
    selectedStart &&
    selectedEnd &&
    isDateInRange(day, selectedStart, selectedEnd)
  ) {
    return "SELECTED";
  }

  if (
    previewRange &&
    isDateInRange(day, previewRange.startDate, previewRange.endDate)
  ) {
    return "PREVIEW";
  }

  return "DEFAULT";
}

function buildDayClassName(state: string, disabled: boolean) {
  const base =
    "flex h-7 items-center justify-center rounded-[0.55rem] border text-[11px] font-black transition focus:outline-none";

  if (disabled) {
    return `${base} cursor-not-allowed border-slate-100 bg-slate-50 text-slate-300`;
  }

  if (state === "START" || state === "END") {
    return `${base} border-[#122B4E] bg-[#122B4E] text-white shadow-sm`;
  }

  if (state === "SELECTED") {
    return `${base} border-[#122B4E]/20 bg-[#122B4E]/10 text-[#122B4E]`;
  }

  if (state === "PREVIEW") {
    return `${base} border-[#F5A623]/45 bg-[#F5A623]/18 text-[#122B4E]`;
  }

  return `${base} border-slate-200 bg-white text-[#122B4E] hover:border-[#122B4E]/40 hover:bg-[#F8FAFC]`;
}

function normalizeRange(startDate: Date, endDate: Date) {
  if (startDate <= endDate) {
    return { startDate, endDate };
  }

  return {
    startDate: endDate,
    endDate: startDate,
  };
}

function isDateInRange(day: Date, startDate: Date, endDate: Date) {
  const current = normalizeDate(day);
  const start = normalizeDate(startDate);
  const end = normalizeDate(endDate);

  return current >= start && current <= end;
}

function isSameDay(first: Date, second: Date) {
  return (
    first.getFullYear() === second.getFullYear() &&
    first.getMonth() === second.getMonth() &&
    first.getDate() === second.getDate()
  );
}

function normalizeDate(date: Date) {
  const normalized = new Date(date);
  normalized.setHours(0, 0, 0, 0);
  return normalized;
}

function toDateInputValue(date: Date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function parseLocalDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return normalizeDate(new Date(year, month - 1, day));
}

function formatDisplayDate(value: string) {
  const date = parseLocalDate(value);

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  }).format(date);
}
