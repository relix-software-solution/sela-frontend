"use client";

import {
  Building2,
  CalendarDays,
  CalendarRange,
  Clock3,
  Edit3,
  Mail,
  MapPin,
  MessageSquareText,
  RadioTower,
  Ruler,
  StickyNote,
  UserRound,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import type { BookingRequest } from "@/types/booking";
import type { Billboard } from "@/types/billboard";
import { getBillboardCoverImage } from "@/lib/billboard";
import { formatBillboardTotalPrice } from "@/lib/billboard-display";

type BookingDetailsModalProps = {
  open: boolean;
  booking?: BookingRequest | null;
  role: "super-admin" | "partner";
  onClose: () => void;
  onUpdateStatus?: () => void;
};

export function BookingDetailsModal({
  open,
  booking,
  role,
  onClose,
  onUpdateStatus,
}: BookingDetailsModalProps) {
  if (!open || !booking) return null;

  const billboard = booking.billboard as Billboard | undefined;
  const billboardImage = billboard
    ? getBillboardCoverImage(billboard)
    : undefined;

  const duration = getBookingDuration(booking.startDate, booking.endDate);

  const billboardLocation =
    [billboard?.city, billboard?.province, billboard?.country]
      .filter(Boolean)
      .join(", ") || "Location not provided";

  const customerName =
    booking.customer?.fullName || booking.customerCompany || "Customer request";

  const customerEmail = booking.customer?.email || "No email available";

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center px-4 py-5">
      <button
        type="button"
        aria-label="Close booking details"
        onClick={onClose}
        className="absolute inset-0 bg-[#071527]/62 backdrop-blur-md"
      />

      <div className="sela-scrollbar relative z-10 max-h-[92vh] w-full max-w-6xl overflow-y-auto rounded-[2.25rem] border border-white/70 bg-[#F7F8FA]/96 shadow-2xl shadow-[#071527]/28 backdrop-blur-2xl">
        <div className="sticky top-0 z-10 border-b border-white/70 bg-[#F7F8FA]/92 px-5 py-5 backdrop-blur-2xl sm:px-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-black uppercase tracking-[0.24em] text-[#F5A623]">
                Booking Details
              </p>

              <h2 className="mt-2 text-2xl font-black tracking-tight text-[#071527] sm:text-3xl">
                {role === "super-admin"
                  ? customerName
                  : billboard?.title || "Billboard booking request"}
              </h2>

              <p className="mt-2 flex flex-wrap items-center gap-2 text-sm font-semibold text-[#6D829D]">
                <RadioTower className="h-4 w-4 text-[#F5A623]" />
                {billboard?.title || booking.billboardId || "Billboard"}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/70 bg-white text-[#122B4E] shadow-sm transition hover:bg-red-50 hover:text-red-500"
              aria-label="Close modal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-[1.05fr_0.95fr]">
          <section className="overflow-hidden rounded-[2rem] border border-white/70 bg-white/78 shadow-sm">
            <div className="relative h-[300px] overflow-hidden bg-[#122B4E] sm:h-[360px]">
              {billboardImage ? (
                <img
                  src={billboardImage}
                  alt={billboard?.title || "Billboard"}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center bg-[#122B4E] text-white">
                  <RadioTower className="h-12 w-12 opacity-90" />
                  <p className="mt-4 text-sm font-black uppercase tracking-[0.18em] text-white/80">
                    No billboard image
                  </p>
                </div>
              )}

              <div className="absolute inset-0 bg-gradient-to-t from-[#071527]/80 via-[#071527]/25 to-transparent" />

              <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                <StatusBadge status={booking.status || "PENDING"} />

                {billboard?.type && (
                  <span className="rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.16em] text-[#122B4E] shadow-sm">
                    {billboard.type}
                  </span>
                )}
              </div>

              <div className="absolute bottom-4 left-4 right-4">
                <h3 className="text-2xl font-black text-white">
                  {billboard?.title || "Billboard"}
                </h3>

                <p className="mt-2 flex items-start gap-2 text-sm font-semibold text-white/88">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#F5A623]" />
                  <span>{billboardLocation}</span>
                </p>
              </div>
            </div>

            <div className="grid gap-3 p-4 sm:grid-cols-2">
              <BillboardMetaCard
                icon={<Wallet className="h-4 w-4" />}
                label="Price"
                value={
                  billboard?.price
                    ? `${formatBillboardTotalPrice(billboard)}`
                    : "—"
                }
                hint={
                  billboard?.pricingUnit ? `/ ${billboard.pricingUnit}` : ""
                }
              />

              <BillboardMetaCard
                icon={<Ruler className="h-4 w-4" />}
                label="Size"
                value={
                  billboard?.width && billboard?.height
                    ? `${billboard.width}m × ${billboard.height}m`
                    : "—"
                }
              />

              <BillboardMetaCard
                icon={<Zap className="h-4 w-4" />}
                label="Lighting"
                value={billboard?.hasLighting ? "Available" : "No lighting"}
              />

              <BillboardMetaCard
                icon={<CalendarRange className="h-4 w-4" />}
                label="Duration"
                value={duration}
              />
            </div>
          </section>

          <section className="space-y-4">
            <div className="rounded-[2rem] border border-white/70 bg-white/78 p-4 shadow-sm sm:p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#122B4E] text-white">
                  <CalendarDays className="h-5 w-5" />
                </div>

                <div>
                  <h3 className="text-lg font-black text-[#071527]">
                    Booking timeline
                  </h3>
                  <p className="text-sm font-semibold text-[#6D829D]">
                    Requested reservation window
                  </p>
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <DetailCard
                  label="Start date"
                  value={formatDate(booking.startDate)}
                />

                <DetailCard
                  label="End date"
                  value={formatDate(booking.endDate)}
                />
              </div>
            </div>

            {role === "super-admin" ? (
              <div className="rounded-[2rem] border border-white/70 bg-white/78 p-4 shadow-sm sm:p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F5A623]/18 text-[#122B4E]">
                    <UserRound className="h-5 w-5" />
                  </div>

                  <div>
                    <h3 className="text-lg font-black text-[#071527]">
                      Customer information
                    </h3>
                    <p className="text-sm font-semibold text-[#6D829D]">
                      Visible to Super Admin only
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-3">
                  <InlineInfoRow
                    icon={<Building2 className="h-4 w-4" />}
                    label="Customer / company"
                    value={customerName}
                  />

                  <InlineInfoRow
                    icon={<Mail className="h-4 w-4" />}
                    label="Email"
                    value={customerEmail}
                  />
                </div>
              </div>
            ) : (
              <div className="rounded-[2rem] border border-[#F5A623]/22 bg-[#F5A623]/10 p-4 shadow-sm sm:p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#122B4E] text-white">
                    <Clock3 className="h-5 w-5" />
                  </div>

                  <div>
                    <h3 className="text-lg font-black text-[#071527]">
                      Partner view
                    </h3>
                    <p className="text-sm font-semibold text-[#6D829D]">
                      Customer identity is hidden from the company.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="rounded-[2rem] border border-white/70 bg-white/78 p-4 shadow-sm sm:p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#122B4E]/8 text-[#122B4E]">
                  <StickyNote className="h-5 w-5" />
                </div>

                <div>
                  <h3 className="text-lg font-black text-[#071527]">
                    Request status
                  </h3>
                  <p className="text-sm font-semibold text-[#6D829D]">
                    Current workflow state
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-3 rounded-[1.4rem] bg-[#F8FAFC] px-4 py-4">
                <div>
                  <p className="text-[11px] font-black uppercase tracking-[0.18em] text-[#7B8EA8]">
                    Status
                  </p>
                  <p className="mt-1 text-base font-black text-[#122B4E]">
                    {booking.status || "PENDING"}
                  </p>
                </div>

                <StatusBadge status={booking.status || "PENDING"} />
              </div>
            </div>
          </section>
        </div>

        <div className="grid gap-4 px-5 pb-5 sm:px-6 sm:pb-6 lg:grid-cols-3">
          <NoteCard
            icon={<MessageSquareText className="h-4 w-4" />}
            title="Customer notes"
            value={booking.customerNotes || "No customer notes provided."}
            hidden={role === "partner" && !booking.customerNotes}
          />

          {role === "partner" && (
            <NoteCard
              icon={<StickyNote className="h-4 w-4" />}
              title="Partner notes"
              value={booking.partnerNotes || "No partner notes provided."}
            />
          )}

          {role === "super-admin" && (
            <>
              <NoteCard
                icon={<StickyNote className="h-4 w-4" />}
                title="Partner notes"
                value={booking.partnerNotes || "No partner notes provided."}
              />

              <NoteCard
                icon={<StickyNote className="h-4 w-4" />}
                title="Admin notes"
                value={booking.adminNotes || "No admin notes provided."}
              />
            </>
          )}

          {role === "partner" && (
            <NoteCard
              icon={<StickyNote className="h-4 w-4" />}
              title="Admin notes"
              value={booking.adminNotes || "No admin notes provided."}
            />
          )}
        </div>

        <div className="sticky bottom-0 flex flex-col-reverse gap-3 border-t border-white/70 bg-[#F7F8FA]/94 px-5 py-4 backdrop-blur-2xl sm:flex-row sm:items-center sm:justify-end sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl border border-[#122B4E]/10 bg-white px-5 py-3.5 text-sm font-black text-[#122B4E] shadow-sm transition hover:bg-slate-50"
          >
            Close
          </button>

          {onUpdateStatus && (
            <button
              type="button"
              onClick={onUpdateStatus}
              className="flex items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-5 py-3.5 text-sm font-black text-white shadow-xl shadow-[#122B4E]/20 transition hover:-translate-y-0.5 hover:bg-[#0d213d]"
            >
              <Edit3 className="h-4 w-4" />
              Update status
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function DetailCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[1.4rem] bg-[#F8FAFC] px-4 py-4">
      <p className="text-[11px] font-black uppercase tracking-[0.18em] text-[#7B8EA8]">
        {label}
      </p>
      <p className="mt-1.5 text-sm font-black text-[#122B4E]">{value}</p>
    </div>
  );
}

function InlineInfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-[1.4rem] bg-[#F8FAFC] px-4 py-3.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#122B4E]/8 text-[#122B4E]">
        {icon}
      </span>

      <div className="min-w-0">
        <p className="text-[11px] font-black uppercase tracking-[0.18em] text-[#7B8EA8]">
          {label}
        </p>
        <p className="mt-1 truncate text-sm font-black text-[#122B4E]">
          {value}
        </p>
      </div>
    </div>
  );
}

function BillboardMetaCard({
  icon,
  label,
  value,
  hint,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-[1.45rem] bg-[#F8FAFC] px-4 py-3.5">
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-2xl bg-[#122B4E]/8 text-[#122B4E]">
          {icon}
        </span>

        <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#7B8EA8]">
          {label}
        </p>
      </div>

      <p className="mt-2 text-sm font-black text-[#122B4E]">{value}</p>

      {hint ? (
        <p className="mt-1 text-xs font-bold text-[#6D829D]">{hint}</p>
      ) : null}
    </div>
  );
}

function NoteCard({
  icon,
  title,
  value,
  hidden = false,
}: {
  icon: React.ReactNode;
  title: string;
  value: string;
  hidden?: boolean;
}) {
  if (hidden) return null;

  return (
    <div className="rounded-[1.8rem] border border-white/70 bg-white/78 p-4 shadow-sm">
      <div className="flex items-center gap-2 text-[#122B4E]">
        <span className="flex h-8 w-8 items-center justify-center rounded-2xl bg-[#F5A623]/14">
          {icon}
        </span>

        <h4 className="text-sm font-black">{title}</h4>
      </div>

      <p className="mt-3 min-h-16 text-sm font-semibold leading-7 text-[#5F7693]">
        {value}
      </p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const normalized = status.toUpperCase();

  const className =
    normalized === "APPROVED"
      ? "bg-emerald-500 text-white"
      : normalized === "REJECTED" || normalized === "CANCELLED"
        ? "bg-red-500 text-white"
        : normalized === "CONTACTED"
          ? "bg-[#2D4F7F] text-white"
          : "bg-[#F5A623] text-[#071527]";

  return (
    <span
      className={`rounded-full px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.16em] shadow-sm ${className}`}
    >
      {status}
    </span>
  );
}

function formatDate(value?: string) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  }).format(date);
}

function getBookingDuration(startDate?: string, endDate?: string) {
  if (!startDate || !endDate) return "—";

  const start = new Date(startDate);
  const end = new Date(endDate);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return "—";
  }

  const diff = end.getTime() - start.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24)) + 1;

  if (days <= 0) return "—";
  return `${days} day${days === 1 ? "" : "s"}`;
}
