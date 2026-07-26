"use client";

import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  Gift,
  GitCompareArrows,
  MapPin,
  PackageCheck,
  Plus,
  RadioTower,
  Ruler,
  Route,
  ShoppingCart,
  Wallet,
  Zap,
} from "lucide-react";
import {
  formatBillboardDirection,
  formatBillboardLighting,
  formatBillboardPricingUnit,
  formatBillboardSize,
  formatBillboardTotalPrice,
  formatBillboardType,
} from "@/lib/billboard-display";
import type { Billboard } from "@/types/billboard";
import { getBillboardCoverImage } from "@/lib/billboard";

type BillboardBundleContext = {
  type: "OFFER" | "ROAD_PACKAGE";
  title: string;
  count: number;
};

type PublicBillboardCardProps = {
  billboard: Billboard;
  active?: boolean;
  selectedForBooking?: boolean;
  canAddToRequest?: boolean;
  bundleContext?: BillboardBundleContext | null;
  bookingLockedByBundle?: boolean;
  onSelect: (billboard: Billboard) => void;
  onOpenDetails: (billboard: Billboard) => void;
  onCompare?: (billboard: Billboard) => void;
  onToggleBookingSelection?: (billboard: Billboard) => void;
};

export function PublicBillboardCard({
  billboard,
  active = false,
  selectedForBooking = false,
  canAddToRequest = true,
  bundleContext,
  bookingLockedByBundle = false,
  onSelect,
  onOpenDetails,
  onCompare,
  onToggleBookingSelection,
}: PublicBillboardCardProps) {
  const router = useRouter();
  const image = getBillboardCoverImage(billboard);

  const addButtonLabel = bundleContext
    ? bundleContext.type === "OFFER"
      ? `Book full offer (${bundleContext.count})`
      : `Book full package (${bundleContext.count})`
    : "Add to request";

  return (
    <article
      className={`group overflow-hidden rounded-[1.8rem] border bg-white/85 shadow-xl backdrop-blur-2xl transition hover:-translate-y-1 hover:shadow-2xl ${
        active || selectedForBooking
          ? "border-[#F5A623]/70 shadow-[#F5A623]/12 ring-4 ring-[#F5A623]/10"
          : "border-white/70 shadow-[#071527]/8 hover:shadow-[#071527]/12"
      }`}
    >
      <div
        role="button"
        tabIndex={0}
        onClick={() => onSelect(billboard)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onSelect(billboard);
          }
        }}
        className="block w-full cursor-pointer text-left outline-none"
      >
        <div className="relative h-48 overflow-hidden bg-[#122B4E]">
          {image ? (
            <img
              src={image}
              alt={billboard.title}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-white">
              <RadioTower className="h-10 w-10 opacity-90" />
            </div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-[#071527]/55 via-transparent to-transparent" />

          <div className="absolute left-3 top-3 flex flex-wrap gap-2">
            <span className="rounded-full bg-white/95 px-3 py-1 text-[10px] font-black uppercase tracking-[0.14em] text-[#122B4E] shadow-sm">
              {formatBillboardType(billboard)}
            </span>

            <span className="rounded-full bg-emerald-500 px-3 py-1 text-[10px] font-black uppercase tracking-[0.14em] text-white shadow-sm">
              Available
            </span>

            {bundleContext && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F5A623] px-3 py-1 text-[10px] font-black uppercase tracking-[0.14em] text-[#071527] shadow-sm">
                {bundleContext.type === "OFFER" ? (
                  <Gift className="h-3 w-3" />
                ) : (
                  <PackageCheck className="h-3 w-3" />
                )}
                {bundleContext.type === "OFFER" ? "Offer" : "Package"}
              </span>
            )}
          </div>

          {selectedForBooking && (
            <div className="absolute bottom-3 left-3 inline-flex items-center gap-2 rounded-full bg-[#F5A623] px-3 py-1.5 text-[11px] font-black text-[#071527] shadow-lg shadow-[#071527]/20">
              <Check className="h-3.5 w-3.5" />
              {bookingLockedByBundle ? "Bundle selected" : "Added to request"}
            </div>
          )}
        </div>
      </div>

      <div className="p-4">
        <button
          type="button"
          onClick={() => onSelect(billboard)}
          className="block w-full text-left"
        >
          <p className="flex items-center gap-1.5 text-sm font-bold text-[#6D829D]">
            <MapPin className="h-4 w-4 text-[#F5A623]" />
            <span className="truncate">
              {[billboard.city, billboard.province]
                .filter(Boolean)
                .join(", ") || "Unknown location"}
            </span>
          </p>

          <h3 className="mt-2 line-clamp-1 text-xl font-black text-[#071527]">
            {billboard.title}
          </h3>

          {bundleContext && (
            <div className="mt-3 rounded-2xl border border-[#F5A623]/30 bg-[#F5A623]/10 px-3 py-2">
              <p className="text-xs font-black text-[#122B4E]">
                {bundleContext.type === "OFFER"
                  ? "Part of offer"
                  : "Part of road package"}
              </p>
              <p className="mt-0.5 line-clamp-1 text-xs font-semibold text-[#6D829D]">
                {bundleContext.title} · {bundleContext.count} billboards
              </p>
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm font-bold text-[#6D829D]">
            <span className="inline-flex items-center gap-1.5">
              <RadioTower className="h-4 w-4 text-[#122B4E]" />
              {formatBillboardType(billboard)}
            </span>

            <span className="inline-flex items-center gap-1.5">
              <Zap className="h-4 w-4 text-[#F5A623]" />
              {formatBillboardLighting(billboard)}
            </span>

            <span className="inline-flex items-center gap-1.5">
              <Ruler className="h-4 w-4 text-[#122B4E]" />
              {formatBillboardSize(billboard)}
            </span>

            <span className="inline-flex items-center gap-1.5">
              <Route className="h-4 w-4 text-[#F5A623]" />
              {formatBillboardDirection(billboard)}
            </span>
          </div>

          <div className="mt-4">
            <p className="text-2xl font-black text-[#071527]">
              {formatBillboardTotalPrice(billboard)}
            </p>

            <p className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold text-[#6D829D]">
              <Wallet className="h-4 w-4 text-[#122B4E]" />/{" "}
              {formatBillboardPricingUnit(billboard)}
            </p>
          </div>
        </button>

        <div className="mt-4 grid grid-cols-[1fr_auto] gap-2">
          <button
            type="button"
            onClick={() => router.push(`/billboards/${billboard.id}`)}
            className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-4 text-sm font-black text-white shadow-lg shadow-[#122B4E]/20 transition hover:-translate-y-0.5 hover:bg-[#0d213d]"
          >
            View details
            <ArrowRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => onCompare?.(billboard)}
            className="flex h-11 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-white text-[#122B4E] shadow-sm transition hover:border-[#F5A623] hover:bg-[#F5A623]/10"
            aria-label="Compare billboard"
          >
            <GitCompareArrows className="h-4 w-4" />
          </button>
        </div>

        {onToggleBookingSelection && (
          <button
            type="button"
            onClick={() => onToggleBookingSelection(billboard)}
            disabled={
              (!canAddToRequest && !selectedForBooking) ||
              (bookingLockedByBundle && selectedForBooking)
            }
            className={`mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-2xl px-4 text-sm font-black shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50 ${
              selectedForBooking
                ? "bg-[#F5A623] text-[#071527] hover:bg-[#ffb432]"
                : "border border-[#122B4E]/10 bg-white text-[#122B4E] hover:border-[#F5A623] hover:bg-[#F5A623]/10"
            }`}
          >
            {selectedForBooking ? (
              <>
                <Check className="h-4 w-4" />
                {bookingLockedByBundle ? "Full bundle selected" : "Added"}
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                {addButtonLabel}
              </>
            )}
          </button>
        )}

        {!canAddToRequest &&
          !selectedForBooking &&
          onToggleBookingSelection && (
            <p className="mt-2 flex items-center justify-center gap-1.5 text-center text-xs font-bold text-slate-400">
              <ShoppingCart className="h-3.5 w-3.5" />
              Select available dates first.
            </p>
          )}
      </div>
    </article>
  );
}
