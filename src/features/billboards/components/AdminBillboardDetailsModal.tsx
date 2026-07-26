"use client";

import {
  Archive,
  Building2,
  CheckCircle2,
  ImageIcon,
  Loader2,
  MapPin,
  RadioTower,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import type { Billboard } from "@/types/billboard";
import { getBillboardCoverImage } from "@/lib/billboard";
import {
  useAdminBillboardMediaQuery,
  useApproveBillboardMutation,
  useArchiveBillboardMutation,
} from "../admin-billboards.hooks";

type AdminBillboardDetailsModalProps = {
  open: boolean;
  onClose: () => void;
  billboard?: Billboard | null;
  onReject: (billboard: Billboard) => void;
};

export function AdminBillboardDetailsModal({
  open,
  onClose,
  billboard,
  onReject,
}: AdminBillboardDetailsModalProps) {
  const approveMutation = useApproveBillboardMutation();
  const archiveMutation = useArchiveBillboardMutation();

  const mediaQuery = useAdminBillboardMediaQuery(billboard?.id ?? "");

  if (!open || !billboard) return null;

  const selectedBillboard = billboard;
  const media = mediaQuery.data ?? selectedBillboard.media ?? [];
  const coverImage = getBillboardCoverImage(selectedBillboard, media);

  async function handleApprove() {
    await approveMutation.mutateAsync(selectedBillboard.id);
    onClose();
  }

  async function handleArchive() {
    const confirmed = window.confirm(`Archive "${selectedBillboard.title}"?`);

    if (!confirmed) return;

    await archiveMutation.mutateAsync(selectedBillboard.id);
    onClose();
  }

  const location =
    [
      selectedBillboard.city,
      selectedBillboard.province,
      selectedBillboard.country,
    ]
      .filter(Boolean)
      .join(", ") || "No location";

  const price = selectedBillboard.price
    ? `${selectedBillboard.price} ${selectedBillboard.currency || ""}${
        selectedBillboard.pricingUnit
          ? ` / ${selectedBillboard.pricingUnit}`
          : ""
      }`
    : "—";

  const size =
    selectedBillboard.width && selectedBillboard.height
      ? `${selectedBillboard.width}m × ${selectedBillboard.height}m`
      : "—";

  const coordinates =
    selectedBillboard.latitude && selectedBillboard.longitude
      ? `${selectedBillboard.latitude}, ${selectedBillboard.longitude}`
      : "—";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-5">
      <button
        type="button"
        aria-label="Close modal"
        onClick={onClose}
        className="absolute inset-0 bg-[#071527]/55 backdrop-blur-md"
      />

      <div className="relative z-10 flex max-h-[92vh] w-full max-w-[34rem] flex-col overflow-hidden rounded-[2rem] border border-white/70 bg-[#F7F8FA]/95 shadow-2xl shadow-[#071527]/25 backdrop-blur-2xl">
        {/* Close */}
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-2xl bg-white/90 text-[#122B4E] shadow-sm backdrop-blur-md transition hover:bg-red-50 hover:text-red-500"
        >
          <X className="h-4.5 w-4.5" />
        </button>

        <div className="sela-scrollbar min-h-0 flex-1 overflow-y-auto">
          {/* Image */}
          <div className="relative h-64 overflow-hidden bg-[#071527] sm:h-72">
            {mediaQuery.isLoading ? (
              <div className="flex h-full items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-[#F5A623]" />
              </div>
            ) : coverImage ? (
              <>
                <img
                  src={coverImage}
                  alt={selectedBillboard.title}
                  className="h-full w-full object-cover"
                />

                <div className="absolute inset-0 bg-linear-to-t from-[#071527]/75 via-[#071527]/15 to-transparent" />

                <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                  <span className="rounded-full bg-[#071527]/75 px-3 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-white backdrop-blur-xl">
                    {selectedBillboard.type || "DIGITAL"}
                  </span>

                  <StatusBadge
                    status={selectedBillboard.status || "PENDING"}
                    dark
                  />
                </div>

                <div className="absolute bottom-4 left-4 right-16">
                  <p className="text-[11px] font-black uppercase tracking-[0.18em] text-[#F5A623]">
                    Billboard Review
                  </p>

                  <h2 className="mt-1 line-clamp-2 text-2xl font-black leading-tight tracking-tight text-white">
                    {selectedBillboard.title}
                  </h2>
                </div>
              </>
            ) : (
              <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-white/10 text-[#F5A623]">
                  <ImageIcon className="h-8 w-8" />
                </div>

                <h3 className="mt-4 text-lg font-black text-white">
                  No media uploaded
                </h3>

                <p className="mt-2 text-sm leading-6 text-white/70">
                  This billboard does not have visible media yet.
                </p>
              </div>
            )}
          </div>

          {/* Content */}
          <div className="space-y-4 p-4 sm:p-5">
            {/* Location */}
            <div className="flex items-start gap-2 rounded-2xl border border-white/80 bg-white/75 px-3.5 py-3 shadow-sm">
              <MapPin className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#F5A623]" />

              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#7B8EA8]">
                  Location
                </p>

                <p className="mt-1 text-sm font-bold leading-5 text-[#122B4E]">
                  {location}
                </p>
              </div>
            </div>

            {/* Main info */}
            <div className="grid gap-3 sm:grid-cols-2">
              <CompactInfoCard
                icon={<Building2 className="h-4 w-4" />}
                label="Company"
                value={
                  selectedBillboard.company?.name ||
                  selectedBillboard.companyId ||
                  "—"
                }
              />

              <CompactInfoCard
                icon={<Wallet className="h-4 w-4" />}
                label="Price"
                value={price}
              />
            </div>

            {/* Gallery */}
            {media.length > 1 && (
              <div className="rounded-[1.5rem] border border-white/80 bg-white/75 p-3.5 shadow-sm">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <p className="text-sm font-black text-[#071527]">
                    Media gallery
                  </p>

                  <span className="rounded-full bg-[#122B4E]/8 px-2.5 py-1 text-[11px] font-black text-[#122B4E]">
                    {media.length} files
                  </span>
                </div>

                <div className="flex gap-2 overflow-x-auto pb-1">
                  {media.map((item, index) => (
                    <div
                      key={item.id}
                      className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl border border-slate-100 bg-slate-100"
                    >
                      <img
                        src={item.url}
                        alt=""
                        className="h-full w-full object-cover"
                      />

                      {(item.isMain || index === 0) && (
                        <span className="absolute left-1.5 top-1.5 rounded-full bg-[#F5A623] px-1.5 py-0.5 text-[8px] font-black text-[#071527]">
                          Main
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Details */}
            <div className="rounded-[1.5rem] border border-white/80 bg-white/75 p-3.5 shadow-sm">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className="text-sm font-black text-[#071527]">
                  Listing details
                </h3>

                <StatusBadge status={selectedBillboard.status || "PENDING"} />
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <InfoChip label="Type" value={selectedBillboard.type || "—"} />
                <InfoChip label="Size" value={size} />
                <InfoChip
                  label="Lighting"
                  value={selectedBillboard.hasLighting ? "Yes" : "No"}
                />
                <InfoChip label="Coordinates" value={coordinates} />
              </div>
            </div>

            {/* Description */}
            <div className="rounded-[1.5rem] border border-white/80 bg-white/75 p-3.5 shadow-sm">
              <h3 className="text-sm font-black text-[#071527]">Description</h3>

              <p className="mt-2 text-sm leading-6 text-slate-600">
                {selectedBillboard.description || "No description provided."}
              </p>
            </div>

            {/* Rejection */}
            {selectedBillboard.rejectionReason && (
              <div className="rounded-[1.5rem] border border-red-100 bg-red-50 p-3.5 shadow-sm">
                <h3 className="text-sm font-black text-red-600">
                  Rejection reason
                </h3>

                <p className="mt-2 text-sm leading-6 text-red-500">
                  {selectedBillboard.rejectionReason}
                </p>
              </div>
            )}

            {/* Actions */}
            <div className="rounded-[1.5rem] border border-white/80 bg-white/75 p-3.5 shadow-sm">
              <p className="text-sm font-black text-[#071527]">
                Admin decision
              </p>

              <p className="mt-1 text-sm leading-6 text-slate-500">
                Approve, reject, or archive this billboard.
              </p>

              <div className="mt-3 grid gap-2">
                <button
                  type="button"
                  onClick={handleApprove}
                  disabled={approveMutation.isPending}
                  className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 text-sm font-black text-white shadow-lg shadow-emerald-500/20 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {approveMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  Approve billboard
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onReject(selectedBillboard)}
                    className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-red-500 px-4 text-sm font-black text-white shadow-lg shadow-red-500/20 transition hover:-translate-y-0.5"
                  >
                    <XCircle className="h-4 w-4" />
                    Reject
                  </button>

                  <button
                    type="button"
                    onClick={handleArchive}
                    disabled={archiveMutation.isPending}
                    className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-4 text-sm font-black text-white shadow-lg shadow-[#122B4E]/20 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {archiveMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Archive className="h-4 w-4" />
                    )}
                    Archive
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CompactInfoCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-white/80 bg-white/75 p-3.5 shadow-sm">
      <div className="flex items-start gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#122B4E]/8 text-[#122B4E]">
          {icon}
        </span>

        <div className="min-w-0">
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#7B8EA8]">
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

function InfoChip({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-[#F7F8FA]/90 px-3 py-2.5">
      <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#7B8EA8]">
        {label}
      </p>

      <p className="mt-1 break-words text-sm font-black leading-5 text-[#122B4E]">
        {value}
      </p>
    </div>
  );
}

function StatusBadge({
  status,
  dark = false,
}: {
  status: string;
  dark?: boolean;
}) {
  const normalized = status.toUpperCase();

  const className = dark
    ? "bg-white/90 text-[#122B4E]"
    : normalized === "APPROVED"
      ? "bg-emerald-500/10 text-emerald-700"
      : normalized === "REJECTED"
        ? "bg-red-500/10 text-red-600"
        : normalized === "ARCHIVED"
          ? "bg-slate-500/10 text-slate-600"
          : "bg-[#F5A623]/15 text-[#122B4E]";

  return (
    <span
      className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-black ${className}`}
    >
      {status}
    </span>
  );
}
