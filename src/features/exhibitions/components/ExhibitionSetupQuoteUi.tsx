"use client";

import {
  BadgeDollarSign,
  CheckCircle2,
  Clock3,
  Loader2,
  Send,
  X,
  XCircle,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import type {
  ExhibitionBookingItem,
  ExhibitionSetupQuoteStatus,
} from "@/types/exhibition-booking";

export function SetupQuoteBadge({
  item,
}: {
  item: Pick<ExhibitionBookingItem, "requiresSetupQuote" | "setupQuoteStatus">;
}) {
  if (!item.requiresSetupQuote) {
    return (
      <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-black text-emerald-700">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Fixed setup price
      </span>
    );
  }

  const status = normalizeQuoteStatus(item.setupQuoteStatus);

  const className =
    status === "ACCEPTED"
      ? "bg-emerald-500/10 text-emerald-700"
      : status === "REJECTED"
        ? "bg-red-500/10 text-red-600"
        : status === "CUSTOMER_APPROVAL"
          ? "bg-sky-500/10 text-sky-700"
          : "bg-[#F5A623]/15 text-[#122B4E]";

  const Icon =
    status === "ACCEPTED"
      ? CheckCircle2
      : status === "REJECTED"
        ? XCircle
        : Clock3;

  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-black ${className}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {getQuoteStatusLabel(status)}
    </span>
  );
}

export function ExhibitionBookingItemPriceBreakdown({
  item,
  compact = false,
}: {
  item: ExhibitionBookingItem;
  compact?: boolean;
}) {
  const currency = item.currency || item.booth?.currency || "USD";
  const basePrice = getBoothBasePrice(item);
  const selectedSetupPrice = getSelectedSetupPrice(item);
  const finalTotal = getFinalItemTotal(item);

  if (compact) {
    return (
      <div className="space-y-1">
        <p className="text-sm font-black text-[#122B4E]">
          {formatMoney(finalTotal ?? basePrice, currency)}
        </p>
        <p className="text-[11px] font-semibold text-slate-500">
          Booth {formatMoney(basePrice, currency)}
          {selectedSetupPrice !== null
            ? ` + setup ${formatMoney(selectedSetupPrice, currency)}`
            : item.requiresSetupQuote
              ? " + custom setup quote"
              : ""}
        </p>
      </div>
    );
  }

  return (
    <section className="rounded-[1.5rem] border border-slate-200 bg-white p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.18em] text-[#F5A623]">
            Price snapshot
          </p>
          <h3 className="mt-1 text-base font-black text-[#071527]">
            Booth and setup pricing
          </h3>
        </div>

        <SetupQuoteBadge item={item} />
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <PriceBlock
          label="Booth base price"
          value={formatMoney(basePrice, currency)}
        />

        <PriceBlock
          label="Setup option"
          value={
            item.setupOptionTitleSnapshot ||
            item.setupOption?.title ||
            "Standard setup"
          }
        />

        <PriceBlock
          label="Setup pricing mode"
          value={formatEnumLabel(
            item.setupPricingModeSnapshot ||
              item.setupOption?.pricingMode ||
              "FIXED",
          )}
        />

        <PriceBlock
          label="Setup price"
          value={
            selectedSetupPrice !== null
              ? formatMoney(selectedSetupPrice, currency)
              : item.requiresSetupQuote
                ? "Awaiting accepted quote"
                : formatMoney(0, currency)
          }
        />

        {item.requiresSetupQuote && (
          <PriceBlock
            label="Partner quote"
            value={
              item.quotedSetupPrice === null ||
              item.quotedSetupPrice === undefined
                ? "Not sent yet"
                : formatMoney(toMoney(item.quotedSetupPrice), currency)
            }
          />
        )}

        <PriceBlock
          label="Final item total"
          value={
            finalTotal === null
              ? "Pending setup quote"
              : formatMoney(finalTotal, currency)
          }
          emphasized
        />
      </div>

      {item.setupOptionDescriptionSnapshot && (
        <p className="mt-3 rounded-2xl bg-[#F8FAFC] p-4 text-sm font-semibold leading-6 text-slate-500">
          {item.setupOptionDescriptionSnapshot}
        </p>
      )}

      {item.partnerNotes && (
        <p className="mt-3 rounded-2xl bg-[#FFF8EA] p-4 text-sm font-semibold leading-6 text-[#6B5324]">
          <span className="font-black">Partner note:</span> {item.partnerNotes}
        </p>
      )}
    </section>
  );
}

export function PartnerSetupQuoteDialog({
  item,
  loading,
  onClose,
  onSubmit,
}: {
  item: ExhibitionBookingItem | null;
  loading: boolean;
  onClose: () => void;
  onSubmit: (
    item: ExhibitionBookingItem,
    quotedSetupPrice: number,
    partnerNotes?: string,
  ) => void | Promise<void>;
}) {
  const [quotedPrice, setQuotedPrice] = useState("");
  const [partnerNotes, setPartnerNotes] = useState("");

  useEffect(() => {
    if (!item) return;

    setQuotedPrice(
      item.quotedSetupPrice === null || item.quotedSetupPrice === undefined
        ? ""
        : String(item.quotedSetupPrice),
    );
    setPartnerNotes(item.partnerNotes || "");
  }, [item]);

  if (!item) return null;

  function handleSubmit() {
    const price = Number(quotedPrice);

    if (!Number.isFinite(price) || price < 0) {
      toast.error("Enter a valid setup quote");
      return;
    }

    void onSubmit(item!, price, partnerNotes.trim() || undefined);
  }

  return (
    <div className="fixed inset-0 z-[10020] flex items-center justify-center px-4 py-6">
      <button
        type="button"
        onClick={onClose}
        disabled={loading}
        className="absolute inset-0 bg-[#071527]/60 backdrop-blur-md"
        aria-label="Close setup quote dialog"
      />

      <div className="relative z-10 w-full max-w-lg rounded-[2rem] border border-white/80 bg-white p-5 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition hover:bg-red-50 hover:text-red-500 disabled:opacity-60"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-start gap-4 pr-10">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#F5A623]/15 text-[#9A6200]">
            <BadgeDollarSign className="h-6 w-6" />
          </div>

          <div>
            <p className="text-xs font-black uppercase tracking-[0.18em] text-[#F5A623]">
              Custom setup
            </p>
            <h3 className="mt-1 text-xl font-black text-[#071527]">
              Send setup quote
            </h3>
            <p className="mt-2 text-sm font-semibold leading-6 text-slate-500">
              The customer must accept this quote before the booth request can
              be approved.
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-2xl bg-[#F8FAFC] p-4">
          <p className="text-xs font-black uppercase tracking-wide text-slate-400">
            Setup option
          </p>
          <p className="mt-1 text-sm font-black text-[#122B4E]">
            {item.setupOptionTitleSnapshot ||
              item.setupOption?.title ||
              "Custom setup"}
          </p>
        </div>

        <label className="mt-4 block">
          <span className="mb-2 block text-sm font-black text-[#122B4E]">
            Quoted setup price
          </span>
          <input
            type="number"
            min="0"
            step="0.01"
            value={quotedPrice}
            onChange={(event) => setQuotedPrice(event.target.value)}
            disabled={loading}
            className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-[#071527] outline-none transition focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10 disabled:opacity-60"
          />
        </label>

        <label className="mt-4 block">
          <span className="mb-2 block text-sm font-black text-[#122B4E]">
            Note to customer
          </span>
          <textarea
            value={partnerNotes}
            onChange={(event) => setPartnerNotes(event.target.value)}
            disabled={loading}
            rows={4}
            placeholder="Describe what the custom setup includes..."
            className="w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-[#071527] outline-none transition focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10 disabled:opacity-60"
          />
        </label>

        <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-2xl bg-slate-100 px-5 py-3 text-sm font-black text-[#122B4E] disabled:opacity-60"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-5 py-3 text-sm font-black text-white disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            Send quote
          </button>
        </div>
      </div>
    </div>
  );
}

export function CustomerSetupQuoteActions({
  item,
  loading,
  onAccept,
  onReject,
}: {
  item: ExhibitionBookingItem;
  loading: boolean;
  onAccept: (item: ExhibitionBookingItem) => void | Promise<void>;
  onReject: (item: ExhibitionBookingItem) => void | Promise<void>;
}) {
  if (
    !item.requiresSetupQuote ||
    normalizeQuoteStatus(item.setupQuoteStatus) !== "CUSTOMER_APPROVAL" ||
    item.quotedSetupPrice === null ||
    item.quotedSetupPrice === undefined ||
    normalizeItemStatus(item.status) !== "PENDING"
  ) {
    return null;
  }

  const currency = item.currency || item.booth?.currency || "USD";
  const basePrice = getBoothBasePrice(item);
  const quote = toMoney(item.quotedSetupPrice);

  return (
    <div className="mt-4 rounded-[1.35rem] border border-sky-200 bg-sky-50 p-4">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-sky-600 text-white">
          <BadgeDollarSign className="h-5 w-5" />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-black text-sky-950">
            Setup quote awaiting your decision
          </p>
          <p className="mt-1 text-xs font-semibold leading-5 text-sky-800/75">
            Quote {formatMoney(quote, currency)} · final total{" "}
            {formatMoney(basePrice + quote, currency)}
          </p>
        </div>
      </div>

      {item.partnerNotes && (
        <p className="mt-3 rounded-2xl bg-white/80 p-3 text-sm font-semibold leading-6 text-sky-950">
          {item.partnerNotes}
        </p>
      )}

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => void onReject(item)}
          disabled={loading}
          className="flex h-11 items-center justify-center gap-2 rounded-2xl border border-red-200 bg-white text-sm font-black text-red-600 transition hover:bg-red-50 disabled:opacity-60"
        >
          <XCircle className="h-4 w-4" />
          Reject quote
        </button>

        <button
          type="button"
          onClick={() => void onAccept(item)}
          disabled={loading}
          className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-emerald-500 text-sm font-black text-white transition hover:bg-emerald-600 disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <CheckCircle2 className="h-4 w-4" />
          )}
          Accept quote
        </button>
      </div>
    </div>
  );
}

export function canPartnerApproveExhibitionItem(item: ExhibitionBookingItem) {
  if (normalizeItemStatus(item.status) !== "PENDING") {
    return false;
  }

  if (!item.requiresSetupQuote) {
    return true;
  }

  return normalizeQuoteStatus(item.setupQuoteStatus) === "ACCEPTED";
}

export function getPartnerApprovalBlockReason(item: ExhibitionBookingItem) {
  if (normalizeItemStatus(item.status) !== "PENDING") {
    return "Only pending requests can be approved";
  }

  if (!item.requiresSetupQuote) {
    return "";
  }

  const status = normalizeQuoteStatus(item.setupQuoteStatus);

  if (status === "PENDING") {
    return "Send a custom setup quote first";
  }

  if (status === "CUSTOMER_APPROVAL") {
    return "Waiting for the customer to accept the setup quote";
  }

  if (status === "REJECTED") {
    return "The customer rejected the setup quote. Send a revised quote";
  }

  return status === "ACCEPTED" ? "" : "The setup quote must be accepted";
}

export function getBoothBasePrice(item: ExhibitionBookingItem) {
  if (
    item.boothBasePriceSnapshot !== null &&
    item.boothBasePriceSnapshot !== undefined
  ) {
    return toMoney(item.boothBasePriceSnapshot);
  }

  const fullPrice = toMoney(item.priceSnapshot);
  const setupPrice = getSelectedSetupPrice(item) ?? 0;

  return Math.max(0, fullPrice - setupPrice);
}

export function getSelectedSetupPrice(item: ExhibitionBookingItem) {
  const values = [
    item.selectedSetupPriceSnapshot,
    item.setupPriceSnapshot,
    normalizeQuoteStatus(item.setupQuoteStatus) === "ACCEPTED"
      ? item.quotedSetupPrice
      : null,
  ];

  for (const value of values) {
    if (value !== null && value !== undefined) {
      return toMoney(value);
    }
  }

  return item.requiresSetupQuote ? null : 0;
}

export function getFinalItemTotal(item: ExhibitionBookingItem) {
  if (
    item.finalItemTotalSnapshot !== null &&
    item.finalItemTotalSnapshot !== undefined
  ) {
    return toMoney(item.finalItemTotalSnapshot);
  }

  const setupPrice = getSelectedSetupPrice(item);

  if (setupPrice === null) {
    return null;
  }

  if (item.priceSnapshot !== null && item.priceSnapshot !== undefined) {
    return toMoney(item.priceSnapshot);
  }

  return getBoothBasePrice(item) + setupPrice;
}

function PriceBlock({
  label,
  value,
  emphasized = false,
}: {
  label: string;
  value: string;
  emphasized?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl p-4 ${
        emphasized ? "bg-[#122B4E] text-white" : "bg-[#F8FAFC]"
      }`}
    >
      <p
        className={`text-xs font-black uppercase tracking-wide ${
          emphasized ? "text-white/50" : "text-slate-400"
        }`}
      >
        {label}
      </p>
      <p
        className={`mt-2 text-sm font-black leading-6 ${
          emphasized ? "text-[#F5A623]" : "text-[#122B4E]"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function normalizeQuoteStatus(
  status?: ExhibitionSetupQuoteStatus | string | null,
): ExhibitionSetupQuoteStatus {
  const normalized = String(status || "PENDING").toUpperCase();

  if (normalized === "NOT_REQUIRED") return "NOT_REQUIRED";
  if (normalized === "CUSTOMER_APPROVAL") return "CUSTOMER_APPROVAL";
  if (normalized === "ACCEPTED") return "ACCEPTED";
  if (normalized === "REJECTED") return "REJECTED";

  return "PENDING";
}

function normalizeItemStatus(status?: string | null) {
  return String(status || "PENDING").toUpperCase();
}

function getQuoteStatusLabel(status: ExhibitionSetupQuoteStatus) {
  if (status === "NOT_REQUIRED") return "Quote not required";
  if (status === "CUSTOMER_APPROVAL") return "Awaiting customer approval";
  if (status === "ACCEPTED") return "Quote accepted";
  if (status === "REJECTED") return "Quote rejected";

  return "Quote required";
}

function toMoney(value?: string | number | null) {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatMoney(value: number, currency?: string | null) {
  return `${new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(value)} ${currency || "USD"}`;
}

function formatEnumLabel(value?: string | null) {
  if (!value) return "—";

  return value
    .toLowerCase()
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
