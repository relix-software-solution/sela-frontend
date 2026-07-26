"use client";

import Link from "next/link";
import {
  CalendarCheck,
  ImageIcon,
  Loader2,
  MapPin,
  RadioTower,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import type { Billboard } from "@/types/billboard";
import { getBillboardCoverImage } from "@/lib/billboard";
import { formatBillboardTotalPrice } from "@/lib/billboard-display";

type PublicBillboardDetailsModalProps = {
  open: boolean;
  onClose: () => void;
  billboard?: Billboard | null;
  onRequestBooking: (billboard: Billboard) => void;
};

export function PublicBillboardDetailsModal({
  open,
  onClose,
  billboard,
  onRequestBooking,
}: PublicBillboardDetailsModalProps) {
  if (!open || !billboard) return null;

  const media = billboard.media ?? [];
  const coverImage = getBillboardCoverImage(billboard, media);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
      <button
        type="button"
        aria-label="Close details"
        onClick={onClose}
        className="absolute inset-0 bg-[#071527]/55 backdrop-blur-md"
      />

      <div className="relative z-10 flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-4xl border border-white/70 bg-[#F7F8FA]/95 shadow-2xl shadow-[#071527]/25 backdrop-blur-2xl">
        <div className="shrink-0 border-b border-white/70 bg-white/60 px-5 py-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-black uppercase tracking-[0.22em] text-[#F5A623]">
                Billboard Details
              </p>

              <h2 className="mt-1 truncate text-2xl font-black tracking-tight text-[#071527]">
                {billboard.title}
              </h2>

              <p className="mt-2 flex items-center gap-2 text-sm font-medium text-slate-500">
                <MapPin className="h-4 w-4 text-[#F5A623]" />
                {[billboard.city, billboard.province, billboard.country]
                  .filter(Boolean)
                  .join(", ") || "No location"}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-[#122B4E] shadow-sm transition hover:bg-red-50 hover:text-red-500"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="sela-scrollbar min-h-0 flex-1 overflow-y-auto p-5">
          <div className="grid gap-5 lg:grid-cols-[1.25fr_0.75fr]">
            <section className="space-y-4">
              <div className="overflow-hidden rounded-[1.75rem] border border-white/70 bg-white/75 shadow-sm">
                {coverImage ? (
                  <div className="relative h-90 overflow-hidden bg-[#071527]">
                    <img
                      src={coverImage}
                      alt={billboard.title}
                      className="h-full w-full object-cover"
                    />

                    <div className="absolute inset-0 bg-linear-to-t from-[#071527]/65 via-[#071527]/10 to-transparent" />

                    <div className="absolute left-4 top-4 flex gap-2">
                      <span className="rounded-full bg-[#F5A623] px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.14em] text-[#071527] shadow-lg">
                        {billboard.type || "DIGITAL"}
                      </span>

                      <span className="rounded-full bg-emerald-500 px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.14em] text-white shadow-lg">
                        Available
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="flex h-90 flex-col items-center justify-center text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-[#F5A623]/15 text-[#122B4E]">
                      <ImageIcon className="h-8 w-8" />
                    </div>

                    <h3 className="mt-4 text-xl font-black text-[#071527]">
                      No media uploaded
                    </h3>
                  </div>
                )}
              </div>

              {media.length > 1 && (
                <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
                  {media.map((item) => (
                    <div
                      key={item.id}
                      className="h-24 overflow-hidden rounded-2xl border border-white/70 bg-white shadow-sm"
                    >
                      <img
                        src={item.url}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              )}
            </section>

            <aside className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <InfoCard
                  icon={<RadioTower className="h-4 w-4" />}
                  label="Type"
                  value={billboard.type || "—"}
                />

                <InfoCard
                  icon={<Wallet className="h-4 w-4" />}
                  label="Price"
                  value={
                    billboard.price
                      ? `${formatBillboardTotalPrice(billboard)} / ${billboard.pricingUnit || ""}`
                      : "Contact"
                  }
                />
              </div>

              <div className="rounded-[1.75rem] border border-white/70 bg-white/75 p-4 shadow-sm">
                <h3 className="font-black text-[#071527]">Description</h3>

                <p className="mt-2 text-sm leading-7 text-slate-600">
                  {billboard.description || "No description provided."}
                </p>
              </div>

              <div className="rounded-[1.75rem] border border-white/70 bg-white/75 p-4 shadow-sm">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#122B4E] text-white">
                    <Zap className="h-4 w-4" />
                  </div>

                  <div>
                    <h3 className="font-black text-[#071527]">Booking flow</h3>
                    <p className="mt-1 text-sm leading-6 text-slate-500">
                      Login first, then choose dates and submit your booking
                      request.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onRequestBooking(billboard)}
                  className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-5 text-sm font-black text-white shadow-xl shadow-[#122B4E]/20 transition hover:-translate-y-0.5 hover:bg-[#0d213d]"
                >
                  <CalendarCheck className="h-4 w-4" />
                  Request booking
                </button>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-3xl border border-white/70 bg-white/75 p-4 shadow-sm">
      <div className="flex items-center gap-2">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#122B4E]/8 text-[#122B4E]">
          {icon}
        </span>

        <div className="min-w-0">
          <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#7B8EA8]">
            {label}
          </p>

          <p className="mt-1 line-clamp-2 text-sm font-black leading-5 text-[#122B4E]">
            {value}
          </p>
        </div>
      </div>
    </div>
  );
}
