"use client";

import type { CSSProperties, ReactNode } from "react";
import {
  Check,
  Download,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";

import { SelaDateRangePicker } from "@/components/ui/SelaDateRangePicker";

type FilterOption = {
  label: string;
  value: string;
};

export type SizeFilter = "SMALL" | "MEDIUM" | "LARGE";

export type ExportSortOption = "PRICE_ASC" | "PRICE_DESC" | "CITY" | "TYPE";

type PublicBillboardsFiltersProps = {
  search: string;
  onSearchChange: (value: string) => void;

  cityFilter: string;
  onCityFilterChange: (value: string) => void;
  cityOptions: FilterOption[];

  typeFilter: string;
  onTypeFilterChange: (value: string) => void;

  lightingFilter: string;
  onLightingFilterChange: (value: string) => void;

  maxPrice?: number;
  priceFilter?: number;
  onPriceFilterChange: (value: number) => void;

  availableFrom: string;
  onAvailableFromChange: (value: string) => void;

  availableTo: string;
  onAvailableToChange: (value: string) => void;

  sizeFilters: SizeFilter[];
  onToggleSizeFilter: (value: SizeFilter) => void;

  onResetFilters: () => void;

  total: number;
  totalBeforeFilters?: number;

  exportSortBy: ExportSortOption;
  onExportSortByChange: (value: ExportSortOption) => void;
  onExportExcel: () => void;
  exportDisabled?: boolean;
};

const billboardTypeOptions = [
  {
    label: "All",
    value: "ALL",
  },
  {
    label: "Digital",
    value: "DIGITAL",
  },
  {
    label: "Printed",
    value: "PRINTED",
  },
  {
    label: "Ad Car",
    value: "CAR_AD",
  },
  {
    label: "3D Ad",
    value: "THREE_D",
  },
];

export function PublicBillboardsFilters({
  search,
  onSearchChange,
  cityFilter,
  onCityFilterChange,
  cityOptions,
  typeFilter,
  onTypeFilterChange,
  lightingFilter,
  onLightingFilterChange,
  maxPrice,
  priceFilter,
  onPriceFilterChange,
  availableFrom,
  onAvailableFromChange,
  availableTo,
  onAvailableToChange,
  sizeFilters,
  onToggleSizeFilter,
  onResetFilters,
  total,
  totalBeforeFilters,
  exportSortBy,
  onExportSortByChange,
  onExportExcel,
  exportDisabled = false,
}: PublicBillboardsFiltersProps) {
  const safeMaxPrice =
    typeof maxPrice === "number" && Number.isFinite(maxPrice) && maxPrice > 0
      ? maxPrice
      : 10000;

  const safePriceFilter =
    typeof priceFilter === "number" && Number.isFinite(priceFilter)
      ? Math.min(Math.max(priceFilter, 0), safeMaxPrice)
      : safeMaxPrice;

  const rangeProgress =
    safeMaxPrice > 0 ? (safePriceFilter / safeMaxPrice) * 100 : 0;

  const activeFiltersCount =
    Number(Boolean(search.trim())) +
    Number(cityFilter !== "ALL") +
    Number(typeFilter !== "ALL") +
    Number(lightingFilter !== "ALL") +
    Number(Boolean(availableFrom || availableTo)) +
    Number(safePriceFilter < safeMaxPrice) +
    sizeFilters.length;

  const resultsLabel =
    typeof totalBeforeFilters === "number"
      ? `${total} of ${totalBeforeFilters}`
      : `${total}`;

  return (
    <aside className="overflow-hidden rounded-[1.45rem] border border-slate-200 bg-white shadow-[0_22px_55px_rgba(7,21,39,0.08)]">
      <header className="relative overflow-hidden bg-[#122B4E] p-4 text-white">
        <div className="pointer-events-none absolute -right-16 -top-16 h-36 w-36 rounded-full bg-[#F5A623]/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-10 h-40 w-40 rounded-full bg-white/10 blur-3xl" />

        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#F5A623]" />

              <p className="text-[10px] font-black uppercase tracking-[0.22em] text-[#F5A623]">
                Smart Filters
              </p>
            </div>

            <h2 className="mt-3 text-xl font-black tracking-tight">
              Refine search
            </h2>

            <p className="mt-1 text-sm font-semibold text-white/65">
              {resultsLabel} billboards visible
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {activeFiltersCount > 0 && (
              <span className="flex h-9 min-w-9 items-center justify-center rounded-full bg-[#F5A623] px-2 text-xs font-black text-[#071527] shadow-lg shadow-[#F5A623]/20">
                {activeFiltersCount}
              </span>
            )}

            <button
              type="button"
              onClick={onResetFilters}
              className="group flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition hover:-translate-y-0.5 hover:border-[#F5A623]/60 hover:bg-white hover:text-[#122B4E]"
              aria-label="Reset filters"
              title="Reset filters"
            >
              <RotateCcw className="h-4 w-4 transition group-hover:-rotate-45" />
            </button>

            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#122B4E] shadow-lg">
              <SlidersHorizontal className="h-4 w-4" />
            </div>
          </div>
        </div>
      </header>

      <div className="space-y-3.5 p-3.5">
        <FilterCard title="Search">
          <div className="group flex h-11 items-center gap-3 rounded-[1rem] border border-slate-200 bg-[#F8FAFC] px-3 transition duration-300 focus-within:border-[#122B4E] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#122B4E]/10 hover:border-[#122B4E]/25">
            <Search className="h-4 w-4 shrink-0 text-[#7B8EA8] transition group-focus-within:text-[#122B4E]" />

            <input
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Search title or location..."
              className="w-full bg-transparent text-sm font-bold text-[#071527] outline-none placeholder:text-[#9AAAC0]"
            />

            {search.trim() && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#7B8EA8] transition hover:bg-slate-100 hover:text-red-500"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </FilterCard>

        <FilterCard title="Availability">
          <SelaDateRangePicker
            label="Available dates"
            startDate={availableFrom}
            endDate={availableTo}
            minDate={getTodayInputValue()}
            onChange={(range) => {
              onAvailableFromChange(range.startDate);
              onAvailableToChange(range.endDate);
            }}
          />
        </FilterCard>

        <FilterCard title="City">
          <div className="sela-scrollbar flex max-h-[126px] flex-wrap gap-2 overflow-y-auto pr-1">
            {cityOptions.map((city) => {
              const active = city.value === cityFilter;

              return (
                <ChipButton
                  key={city.value}
                  label={city.label}
                  active={active}
                  onClick={() => onCityFilterChange(city.value)}
                />
              );
            })}
          </div>
        </FilterCard>

        <FilterCard title="Type">
          <div className="grid grid-cols-2 gap-2 rounded-[1rem] bg-[#EEF3FA] p-1.5">
            {billboardTypeOptions.map((option) => (
              <SegmentButton
                key={option.value}
                label={option.label}
                active={typeFilter === option.value}
                onClick={() => onTypeFilterChange(option.value)}
              />
            ))}
          </div>
        </FilterCard>

        <FilterCard title="Monthly price">
          <div className="rounded-[1.05rem] border border-slate-200 bg-[#F8FAFC] p-3">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#7B8EA8]">
                  Max price
                </p>

                <p className="mt-0.5 text-lg font-black text-[#071527]">
                  ${safePriceFilter.toLocaleString()}
                </p>
              </div>

              <span className="rounded-full bg-[#122B4E] px-3 py-1.5 text-xs font-black text-white shadow-md shadow-[#122B4E]/15">
                ${safeMaxPrice.toLocaleString()}
              </span>
            </div>

            <input
              type="range"
              min={0}
              max={safeMaxPrice}
              step={100}
              value={safePriceFilter}
              onChange={(event) =>
                onPriceFilterChange(Number(event.target.value))
              }
              style={
                {
                  "--range-progress": `${rangeProgress}%`,
                } as CSSProperties
              }
              className="sela-range-slider w-full"
            />

            <div className="mt-2 flex items-center justify-between text-[11px] font-bold text-[#7B8EA8]">
              <span>$0</span>
              <span>{Math.round(rangeProgress)}%</span>
            </div>
          </div>
        </FilterCard>

        <FilterCard title="Billboard size">
          <div className="grid gap-2">
            <SizeOption
              label="Small"
              description="Up to 6m"
              checked={sizeFilters.includes("SMALL")}
              onClick={() => onToggleSizeFilter("SMALL")}
            />

            <SizeOption
              label="Medium"
              description="6m to 12m"
              checked={sizeFilters.includes("MEDIUM")}
              onClick={() => onToggleSizeFilter("MEDIUM")}
            />

            <SizeOption
              label="Large"
              description="More than 12m"
              checked={sizeFilters.includes("LARGE")}
              onClick={() => onToggleSizeFilter("LARGE")}
            />
          </div>
        </FilterCard>

        <FilterCard title="Lighting">
          <div className="flex flex-wrap gap-2">
            <ChipButton
              label="All"
              active={lightingFilter === "ALL"}
              onClick={() => onLightingFilterChange("ALL")}
            />

            <ChipButton
              label="With lighting"
              active={lightingFilter === "YES"}
              onClick={() => onLightingFilterChange("YES")}
            />

            <ChipButton
              label="Without"
              active={lightingFilter === "NO"}
              onClick={() => onLightingFilterChange("NO")}
            />
          </div>
        </FilterCard>

        <FilterCard title="Export results">
          <div className="space-y-2.5">
            <div>
              <label className="mb-1.5 block text-[10px] font-black uppercase tracking-[0.16em] text-[#7B8EA8]">
                Sort before download
              </label>

              <select
                value={exportSortBy}
                onChange={(event) =>
                  onExportSortByChange(event.target.value as ExportSortOption)
                }
                className="h-10 w-full rounded-[0.9rem] border border-slate-200 bg-[#F8FAFC] px-3 text-xs font-black text-[#122B4E] outline-none transition focus:border-[#122B4E] focus:bg-white focus:ring-4 focus:ring-[#122B4E]/10"
              >
                <option value="PRICE_ASC">Price: low to high</option>
                <option value="PRICE_DESC">Price: high to low</option>
                <option value="CITY">Area / city</option>
                <option value="TYPE">Billboard type</option>
              </select>
            </div>

            <button
              type="button"
              onClick={onExportExcel}
              disabled={exportDisabled}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-[1rem] bg-[#122B4E] text-sm font-black text-white shadow-md shadow-[#122B4E]/15 transition hover:-translate-y-0.5 hover:bg-[#0d213d] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              Download Excel
            </button>

            <p className="text-center text-[11px] font-semibold text-[#7B8EA8]">
              Exports current filtered results as .xlsx.
            </p>
          </div>
        </FilterCard>

        {activeFiltersCount > 0 && (
          <button
            type="button"
            onClick={onResetFilters}
            className="group flex h-11 w-full items-center justify-center gap-2 rounded-[1rem] border border-[#F5A623]/35 bg-[#FFF3D8] text-sm font-black text-[#122B4E] transition hover:-translate-y-0.5 hover:border-[#F5A623] hover:bg-[#F5A623]"
          >
            <RotateCcw className="h-4 w-4 transition group-hover:-rotate-45" />
            Clear all filters
          </button>
        )}
      </div>
    </aside>
  );
}

function FilterCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="group rounded-[1.15rem] border border-slate-200 bg-white p-3 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-[#122B4E]/20 hover:shadow-[0_16px_38px_rgba(7,21,39,0.08)]">
      <h3 className="mb-2.5 text-[10px] font-black uppercase tracking-[0.22em] text-[#7B8EA8] transition group-hover:text-[#122B4E]">
        {title}
      </h3>

      {children}
    </section>
  );
}

function SegmentButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`h-9 rounded-[0.8rem] px-3 text-xs font-black transition duration-300 ${
        active
          ? "bg-[#122B4E] text-white shadow-md shadow-[#122B4E]/15"
          : "bg-white/55 text-[#607590] hover:-translate-y-0.5 hover:bg-white hover:text-[#122B4E]"
      }`}
    >
      {label}
    </button>
  );
}

function ChipButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group/chip rounded-full px-3 py-1.5 text-xs font-black transition duration-300 ${
        active
          ? "bg-[#122B4E] text-white shadow-md shadow-[#122B4E]/12"
          : "bg-[#EEF3FA] text-[#122B4E] hover:-translate-y-0.5 hover:bg-[#122B4E] hover:text-white"
      }`}
    >
      {label}
    </button>
  );
}

function SizeOption({
  label,
  description,
  checked,
  onClick,
}: {
  label: string;
  description: string;
  checked: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex w-full items-center justify-between gap-3 rounded-[1rem] border px-3 py-2.5 text-left transition duration-300 ${
        checked
          ? "border-[#122B4E] bg-[#122B4E] text-white shadow-md shadow-[#122B4E]/15"
          : "border-slate-200 bg-[#F8FAFC] text-[#122B4E] hover:-translate-y-0.5 hover:border-[#F5A623] hover:bg-white hover:shadow-sm"
      }`}
    >
      <span>
        <span className="block text-sm font-black">{label}</span>

        <span
          className={`mt-0.5 block text-xs font-semibold ${
            checked ? "text-white/65" : "text-[#60728D]"
          }`}
        >
          {description}
        </span>
      </span>

      <span
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
          checked
            ? "border-[#F5A623] bg-[#F5A623] text-[#071527]"
            : "border-slate-300 bg-white text-transparent group-hover:border-[#F5A623]"
        }`}
      >
        {checked && <Check className="h-3 w-3 stroke-[4]" />}
      </span>
    </button>
  );
}

function getTodayInputValue() {
  const today = new Date();
  const year = today.getFullYear();
  const month = `${today.getMonth() + 1}`.padStart(2, "0");
  const day = `${today.getDate()}`.padStart(2, "0");

  return `${year}-${month}-${day}`;
}
