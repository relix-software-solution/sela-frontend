"use client";

import { useMemo, useState } from "react";
import {
  CalendarX2,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Loader2,
  Plus,
  Trash2,
  X,
} from "lucide-react";

import { SelectField } from "@/components/ui/SelectField";
import type { UnavailablePeriod } from "@/types/billboard";
import type { PublicAvailabilityConflict } from "@/features/availability/public-availability.api";
import { usePublicBillboardAvailabilityQuery } from "@/features/availability/public-availability.hooks";
import {
  useCreatePartnerUnavailablePeriodMutation,
  useDeletePartnerUnavailablePeriodMutation,
  usePartnerUnavailablePeriodsQuery,
} from "@/features/availability/partner-availability.hooks";
import {
  getHijriDateParts,
  getHijriOccasion,
  shortHijriMonth,
  type HijriOccasionTone,
} from "@/lib/hijri-calendar";

type PartnerAvailabilityCalendarManagerProps = {
  billboardId: string;
  billboardTitle?: string;
};

type SelectedRange = {
  startDate: Date;
  endDate: Date | null;
};

type CalendarDayState =
  | "AVAILABLE"
  | "SELECTED"
  | "PREVIEW"
  | "MANUAL_BLOCK"
  | "APPROVED_BOOKING";

const weekDays = [
  { key: "sun", label: "S" },
  { key: "mon", label: "M" },
  { key: "tue", label: "T" },
  { key: "wed", label: "W" },
  { key: "thu", label: "T" },
  { key: "fri", label: "F" },
  { key: "sat", label: "S" },
];

const reasonOptions = [
  {
    label: "Maintenance",
    value: "Maintenance",
    description: "Technical maintenance",
  },
  {
    label: "Offline reservation",
    value: "Offline reservation",
    description: "Booked outside the platform",
  },
  {
    label: "Temporarily unavailable",
    value: "Temporarily unavailable",
    description: "Operational reason",
  },
];

export function PartnerAvailabilityCalendarManager({
  billboardId,
  billboardTitle,
}: PartnerAvailabilityCalendarManagerProps) {
  const [currentMonth, setCurrentMonth] = useState(() => new Date());
  const [selectedRange, setSelectedRange] = useState<SelectedRange | null>(
    null,
  );
  const [hoveredDate, setHoveredDate] = useState<Date | null>(null);
  const [reason, setReason] = useState("Maintenance");

  const [selectedManualPeriod, setSelectedManualPeriod] =
    useState<UnavailablePeriod | null>(null);

  const [selectedApprovedBooking, setSelectedApprovedBooking] =
    useState<PublicAvailabilityConflict | null>(null);

  const monthRange = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    const startDate = new Date(year, month, 1, 0, 0, 0, 0);
    const endDate = new Date(year, month + 1, 0, 23, 59, 59, 999);

    return {
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
    };
  }, [currentMonth]);

  const manualPeriodsQuery = usePartnerUnavailablePeriodsQuery(billboardId);

  const publicAvailabilityQuery = usePublicBillboardAvailabilityQuery(
    {
      billboardId,
      startDate: monthRange.startDate,
      endDate: monthRange.endDate,
    },
    Boolean(billboardId),
  );

  const createPeriodMutation = useCreatePartnerUnavailablePeriodMutation();
  const deletePeriodMutation = useDeletePartnerUnavailablePeriodMutation();

  const manualPeriods = manualPeriodsQuery.data ?? [];

  /**
   * مهم:
   * لا نخلي public availability error يكسر صفحة الشريك.
   * بعض اللوحات مثل PENDING_APPROVAL ممكن public endpoint ما يقبلها.
   */
  const approvedBookingConflicts = useMemo(() => {
    if (publicAvailabilityQuery.isError) return [];

    const conflicts = publicAvailabilityQuery.data?.conflicts ?? [];

    return conflicts.filter((conflict) => conflict.type === "APPROVED_BOOKING");
  }, [
    publicAvailabilityQuery.data?.conflicts,
    publicAvailabilityQuery.isError,
  ]);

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

  const completedRange =
    selectedRange?.startDate && selectedRange?.endDate
      ? normalizeRange(selectedRange.startDate, selectedRange.endDate)
      : null;

  const previewRange =
    selectedRange?.startDate && !selectedRange.endDate && hoveredDate
      ? normalizeRange(selectedRange.startDate, hoveredDate)
      : null;

  const isLoading = manualPeriodsQuery.isLoading;

  const isError = manualPeriodsQuery.isError;

  function goToPreviousMonth() {
    clearPanels();

    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1),
    );
  }

  function goToNextMonth() {
    clearPanels();

    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1),
    );
  }

  function handleDayClick(day: Date) {
    if (!billboardId) return;

    const approvedBooking = findApprovedBookingForDay(
      day,
      approvedBookingConflicts,
    );

    if (approvedBooking) {
      setSelectedApprovedBooking(approvedBooking);
      setSelectedManualPeriod(null);
      setSelectedRange(null);
      return;
    }

    const manualPeriod = findManualPeriodForDay(day, manualPeriods);

    if (manualPeriod) {
      setSelectedManualPeriod(manualPeriod);
      setSelectedApprovedBooking(null);
      setSelectedRange(null);
      return;
    }

    setSelectedManualPeriod(null);
    setSelectedApprovedBooking(null);

    if (!selectedRange || selectedRange.endDate) {
      setSelectedRange({
        startDate: day,
        endDate: null,
      });
      setHoveredDate(day);
      return;
    }

    const normalized = normalizeRange(selectedRange.startDate, day);

    const rangeHasConflict = doesRangeTouchUnavailableDay(
      normalized.startDate,
      normalized.endDate,
      manualPeriods,
      approvedBookingConflicts,
    );

    if (rangeHasConflict) {
      setSelectedRange({
        startDate: day,
        endDate: null,
      });
      setHoveredDate(day);
      return;
    }

    setSelectedRange({
      startDate: normalized.startDate,
      endDate: normalized.endDate,
    });

    setHoveredDate(null);
  }

  async function handleCreateBlockedPeriod() {
    if (!billboardId || !completedRange) return;

    await createPeriodMutation.mutateAsync({
      billboardId,
      payload: {
        startDate: toIsoDateStart(completedRange.startDate),
        endDate: toIsoDateEnd(completedRange.endDate),
        reason,
      },
    });

    setSelectedRange(null);
    setHoveredDate(null);
    setReason("Maintenance");
  }

  async function handleDeleteManualPeriod(period: UnavailablePeriod) {
    if (!billboardId) return;

    const confirmed = window.confirm("Delete this blocked period?");

    if (!confirmed) return;

    await deletePeriodMutation.mutateAsync({
      billboardId,
      periodId: period.id,
    });

    setSelectedManualPeriod(null);
  }

  function clearPanels() {
    setSelectedRange(null);
    setHoveredDate(null);
    setSelectedManualPeriod(null);
    setSelectedApprovedBooking(null);
  }

  return (
    <section className="overflow-hidden rounded-[1.35rem] border border-slate-200 bg-white shadow-sm">
      <header className="border-b border-slate-200 px-4 py-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-[0.24em] text-[#F5A623]">
              Calendar
            </p>

            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-black tracking-tight text-[#071527]">
                {new Intl.DateTimeFormat("en", {
                  month: "long",
                  year: "numeric",
                }).format(currentMonth)}
              </h2>

              {billboardTitle && (
                <span className="rounded-full bg-[#EEF3FA] px-3 py-1 text-xs font-black text-[#122B4E]">
                  {billboardTitle}
                </span>
              )}

              {publicAvailabilityQuery.isError && (
                <span className="rounded-full bg-[#FFF3D8] px-3 py-1 text-xs font-black text-[#122B4E]">
                  Public bookings hidden
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden rounded-full bg-[#F8FAFC] px-4 py-2 text-xs font-black text-[#122B4E] sm:inline-flex">
              {selectedRange?.startDate && !selectedRange.endDate
                ? "Choose an end date"
                : "Choose a start date"}
            </span>

            <div className="flex w-fit items-center gap-1 rounded-full border border-slate-200 bg-[#F8FAFC] p-1">
              <button
                type="button"
                onClick={goToPreviousMonth}
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#122B4E] transition hover:bg-white"
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={goToNextMonth}
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#122B4E] transition hover:bg-white"
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="p-3 sm:p-4">
        {isLoading && (
          <div className="flex min-h-[420px] items-center justify-center rounded-[1.15rem] bg-[#F8FAFC]">
            <div className="flex items-center gap-3 rounded-[1rem] bg-white px-5 py-4 shadow-sm">
              <Loader2 className="h-5 w-5 animate-spin text-[#F5A623]" />
              <p className="text-sm font-black text-[#122B4E]">
                Loading availability...
              </p>
            </div>
          </div>
        )}

        {isError && (
          <div className="flex min-h-[420px] items-center justify-center rounded-[1.15rem] border border-red-100 bg-red-50 text-center">
            <div>
              <CircleAlert className="mx-auto h-8 w-8 text-red-500" />

              <h3 className="mt-3 text-lg font-black text-red-600">
                Could not load manual blocks
              </h3>

              <p className="mt-2 text-sm leading-6 text-red-500">
                Check the partner unavailable periods endpoint.
              </p>
            </div>
          </div>
        )}

        {!isLoading && !isError && (
          <>
            <div className="rounded-[1.15rem] border border-slate-200 bg-[#F8FAFC] p-3">
              <div className="grid grid-cols-7 gap-1.5">
                {weekDays.map((day) => (
                  <div
                    key={day.key}
                    className="flex h-8 items-center justify-center text-[11px] font-black uppercase tracking-[0.14em] text-[#7B8EA8]"
                  >
                    {day.label}
                  </div>
                ))}

                {calendarDays.map((day, index) => {
                  if (!day) {
                    return <div key={`empty-${index}`} />;
                  }

                  const dayState = getCalendarDayState({
                    day,
                    selectedRange: completedRange,
                    previewRange,
                    manualPeriods,
                    approvedBookingConflicts,
                  });

                  const manualPeriod = findManualPeriodForDay(
                    day,
                    manualPeriods,
                  );

                  const approvedBooking = findApprovedBookingForDay(
                    day,
                    approvedBookingConflicts,
                  );

                  const hijriDate = getHijriDateParts(day);
                  const occasion = getHijriOccasion(day);

                  const titleParts = [
                    approvedBooking
                      ? "Approved customer booking"
                      : manualPeriod
                        ? manualPeriod.reason || "Manual blocked period"
                        : "Available",
                    `Hijri: ${hijriDate.label}`,
                    occasion ? `Occasion: ${occasion.title}` : null,
                  ].filter(Boolean);

                  return (
                    <button
                      key={day.toISOString()}
                      type="button"
                      onClick={() => handleDayClick(day)}
                      onMouseEnter={() => setHoveredDate(day)}
                      onFocus={() => setHoveredDate(day)}
                      className={buildDayClassName(dayState)}
                      title={titleParts.join(" · ")}
                    >
                      <span className="text-sm font-black leading-none">
                        {day.getDate()}
                      </span>

                      <span className="mt-1 max-w-full truncate text-[8.5px] font-black leading-none text-current opacity-65">
                        {hijriDate.day} {shortHijriMonth(hijriDate.month)}
                      </span>

                      <div className="mt-1 flex min-h-1.5 items-center gap-1">
                        {(dayState === "MANUAL_BLOCK" ||
                          dayState === "APPROVED_BOOKING") && (
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              dayState === "APPROVED_BOOKING"
                                ? "bg-red-500"
                                : "bg-[#F5A623]"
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
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <LegendItem label="Available" tone="available" />
              <LegendItem label="Selected" tone="selected" />
              <LegendItem label="Manual block" tone="manual" />
              <LegendItem label="Booked" tone="approved" />
              <LegendItem label="Hijri occasion" tone="occasion" />
            </div>

            <div className="mt-4">
              {selectedApprovedBooking ? (
                <ApprovedBookingPanel
                  booking={selectedApprovedBooking}
                  onClose={clearPanels}
                />
              ) : selectedManualPeriod ? (
                <ManualPeriodPanel
                  period={selectedManualPeriod}
                  isDeleting={deletePeriodMutation.isPending}
                  onDelete={() =>
                    handleDeleteManualPeriod(selectedManualPeriod)
                  }
                  onClose={clearPanels}
                />
              ) : (
                <SelectedRangePanel
                  range={selectedRange}
                  completedRange={completedRange}
                  reason={reason}
                  onReasonChange={setReason}
                  isSaving={createPeriodMutation.isPending}
                  onCreate={handleCreateBlockedPeriod}
                  onClear={clearPanels}
                />
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

function SelectedRangePanel({
  range,
  completedRange,
  reason,
  onReasonChange,
  isSaving,
  onCreate,
  onClear,
}: {
  range: SelectedRange | null;
  completedRange: { startDate: Date; endDate: Date } | null;
  reason: string;
  onReasonChange: (value: string) => void;
  isSaving: boolean;
  onCreate: () => void;
  onClear: () => void;
}) {
  const hasStart = Boolean(range?.startDate);
  const hasEnd = Boolean(range?.endDate);

  return (
    <div className="rounded-[1.25rem] border border-slate-200 bg-white p-4 shadow-sm">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(360px,430px)] xl:items-start">
        <div className="min-w-0">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[1rem] bg-[#122B4E] text-white shadow-md shadow-[#122B4E]/15">
              <Plus className="h-4.5 w-4.5" />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-black leading-tight text-[#071527]">
                  Add blocked period
                </h3>

                <span
                  className={`rounded-full px-3 py-1 text-[11px] font-black ${
                    completedRange
                      ? "bg-emerald-50 text-emerald-700"
                      : hasStart
                        ? "bg-[#FFF3D8] text-[#122B4E]"
                        : "bg-[#EEF3FA] text-[#60728D]"
                  }`}
                >
                  {completedRange
                    ? "Ready to block"
                    : hasStart
                      ? "Choose end date"
                      : "Choose start date"}
                </span>
              </div>

              <p className="mt-1.5 max-w-xl text-sm leading-6 text-[#60728D]">
                Select the first day, then select the last day. The selected
                range will become unavailable for customers.
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <RangeInfo
              label="Start"
              value={range ? formatDate(range.startDate) : "Choose date"}
              active={hasStart}
            />

            <RangeInfo
              label="End"
              value={range?.endDate ? formatDate(range.endDate) : "Choose date"}
              active={hasEnd}
            />
          </div>
        </div>

        <div className="rounded-[1.1rem] border border-slate-200 bg-[#F8FAFC] p-3">
          <div className="grid gap-3">
            <SelectField
              label="Reason"
              value={reason}
              onChange={onReasonChange}
              options={reasonOptions}
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onClear}
                disabled={!range}
                className="inline-flex h-11 items-center justify-center rounded-[0.9rem] border border-slate-200 bg-white px-4 text-sm font-black text-[#122B4E] transition hover:border-[#F5A623]/50 hover:bg-white disabled:cursor-not-allowed disabled:opacity-45"
              >
                Clear
              </button>

              <button
                type="button"
                onClick={onCreate}
                disabled={!completedRange || isSaving}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-[0.9rem] bg-[#122B4E] px-4 text-sm font-black text-white shadow-md shadow-[#122B4E]/15 transition hover:-translate-y-0.5 hover:bg-[#0d213d] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                Block dates
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function RangeInfo({
  label,
  value,
  active,
}: {
  label: string;
  value: string;
  active?: boolean;
}) {
  return (
    <div
      className={`min-h-[82px] rounded-[1rem] border px-4 py-3 transition ${
        active
          ? "border-[#122B4E]/20 bg-[#122B4E]/5"
          : "border-transparent bg-[#F8FAFC]"
      }`}
    >
      <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#7B8EA8]">
        {label}
      </p>

      <p
        className={`mt-2 text-base font-black leading-6 ${
          active ? "text-[#122B4E]" : "text-[#94A3B8]"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function ManualPeriodPanel({
  period,
  isDeleting,
  onDelete,
  onClose,
}: {
  period: UnavailablePeriod;
  isDeleting: boolean;
  onDelete: () => void;
  onClose: () => void;
}) {
  return (
    <div className="rounded-[1.15rem] border border-[#F5A623]/30 bg-[#F5A623]/10 p-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[0.9rem] bg-[#F5A623] text-[#071527]">
            <CalendarX2 className="h-4 w-4" />
          </div>

          <div>
            <h3 className="font-black text-[#071527]">Manual block</h3>

            <p className="mt-0.5 text-sm text-slate-600">
              {period.reason || "Unavailable"}
            </p>
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto_auto]">
          <RangeInfo label="Start" value={formatDate(period.startDate)} />
          <RangeInfo label="End" value={formatDate(period.endDate)} />

          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-11 items-center justify-center rounded-[0.9rem] bg-white px-4 text-sm font-black text-[#122B4E] transition hover:bg-[#F8FAFC]"
          >
            Close
          </button>

          <button
            type="button"
            onClick={onDelete}
            disabled={isDeleting}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-[0.9rem] bg-red-500 px-4 text-sm font-black text-white shadow-md shadow-red-500/15 transition hover:-translate-y-0.5 hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isDeleting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

function ApprovedBookingPanel({
  booking,
  onClose,
}: {
  booking: PublicAvailabilityConflict;
  onClose: () => void;
}) {
  return (
    <div className="rounded-[1.15rem] border border-red-100 bg-red-50 p-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[0.9rem] bg-red-500 text-white">
            <CalendarX2 className="h-4 w-4" />
          </div>

          <div>
            <h3 className="font-black text-[#071527]">Approved booking</h3>

            <p className="mt-0.5 text-sm text-slate-600">
              Reserved by an approved customer request.
            </p>
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <RangeInfo label="Start" value={formatDate(booking.startDate)} />
          <RangeInfo label="End" value={formatDate(booking.endDate)} />

          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-11 items-center justify-center rounded-[0.9rem] bg-white px-4 text-sm font-black text-[#122B4E] transition hover:bg-red-100"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function LegendItem({
  label,
  tone,
}: {
  label: string;
  tone: "available" | "selected" | "manual" | "approved" | "occasion";
}) {
  const color =
    tone === "available"
      ? "bg-emerald-400"
      : tone === "selected"
        ? "bg-[#122B4E]"
        : tone === "manual"
          ? "bg-[#F5A623]"
          : tone === "occasion"
            ? "bg-[#F5A623]"
            : "bg-red-500";

  return (
    <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5">
      <span className={`h-2 w-2 rounded-full ${color}`} />
      <span className="text-xs font-black text-[#122B4E]">{label}</span>
    </div>
  );
}

function getCalendarDayState({
  day,
  selectedRange,
  previewRange,
  manualPeriods,
  approvedBookingConflicts,
}: {
  day: Date;
  selectedRange: { startDate: Date; endDate: Date } | null;
  previewRange: { startDate: Date; endDate: Date } | null;
  manualPeriods: UnavailablePeriod[];
  approvedBookingConflicts: PublicAvailabilityConflict[];
}): CalendarDayState {
  const approvedBooking = findApprovedBookingForDay(
    day,
    approvedBookingConflicts,
  );

  if (approvedBooking) return "APPROVED_BOOKING";

  const manualPeriod = findManualPeriodForDay(day, manualPeriods);

  if (manualPeriod) return "MANUAL_BLOCK";

  if (
    selectedRange &&
    isDateInRange(day, selectedRange.startDate, selectedRange.endDate)
  ) {
    return "SELECTED";
  }

  if (
    previewRange &&
    isDateInRange(day, previewRange.startDate, previewRange.endDate)
  ) {
    return "PREVIEW";
  }

  return "AVAILABLE";
}

function buildDayClassName(state: CalendarDayState) {
  const base =
    "flex h-12 min-w-0 flex-col items-center justify-center rounded-[0.85rem] border text-sm font-black transition hover:-translate-y-0.5 sm:h-14";

  if (state === "APPROVED_BOOKING") {
    return `${base} border-red-100 bg-red-50 text-red-500 hover:bg-red-100`;
  }

  if (state === "MANUAL_BLOCK") {
    return `${base} border-[#F5A623]/35 bg-[#F5A623]/18 text-[#122B4E] hover:bg-[#F5A623]/25`;
  }

  if (state === "SELECTED") {
    return `${base} border-[#122B4E]/25 bg-[#122B4E] text-white shadow-sm`;
  }

  if (state === "PREVIEW") {
    return `${base} border-[#F5A623]/35 bg-[#FFF3D8] text-[#122B4E]`;
  }

  return `${base} border-slate-200 bg-white text-[#122B4E] hover:border-[#122B4E]/25 hover:bg-[#F8FAFC]`;
}

function getOccasionDotClassName(tone: HijriOccasionTone) {
  if (tone === "green") return "bg-emerald-500";
  if (tone === "red") return "bg-red-500";
  if (tone === "navy") return "bg-[#122B4E]";

  return "bg-[#F5A623]";
}

function findManualPeriodForDay(day: Date, periods: UnavailablePeriod[]) {
  return periods.find((period) => {
    const start = normalizeDate(new Date(period.startDate));
    const end = normalizeDate(new Date(period.endDate));
    const current = normalizeDate(day);

    return current >= start && current <= end;
  });
}

function findApprovedBookingForDay(
  day: Date,
  conflicts: PublicAvailabilityConflict[],
) {
  return conflicts.find((conflict) => {
    const start = normalizeDate(new Date(conflict.startDate));
    const end = normalizeDate(new Date(conflict.endDate));
    const current = normalizeDate(day);

    return current >= start && current <= end;
  });
}

function doesRangeTouchUnavailableDay(
  startDate: Date,
  endDate: Date,
  manualPeriods: UnavailablePeriod[],
  approvedBookingConflicts: PublicAvailabilityConflict[],
) {
  const cursor = normalizeDate(startDate);
  const last = normalizeDate(endDate);

  while (cursor <= last) {
    if (
      findManualPeriodForDay(cursor, manualPeriods) ||
      findApprovedBookingForDay(cursor, approvedBookingConflicts)
    ) {
      return true;
    }

    cursor.setDate(cursor.getDate() + 1);
  }

  return false;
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

function normalizeDate(date: Date) {
  const normalized = new Date(date);
  normalized.setHours(0, 0, 0, 0);
  return normalized;
}

function toIsoDateStart(date: Date) {
  const normalized = normalizeDate(date);
  return normalized.toISOString();
}

function toIsoDateEnd(date: Date) {
  const normalized = normalizeDate(date);
  normalized.setHours(23, 59, 59, 999);
  return normalized.toISOString();
}

function formatDate(value: Date | string) {
  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  }).format(date);
}
