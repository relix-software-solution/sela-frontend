"use client";

import {
  Edit3,
  ImageIcon,
  Loader2,
  MapPin,
  RadioTower,
  Send,
  Star,
  Trash2,
  X,
} from "lucide-react";
import type { Billboard, BillboardMedia } from "@/types/billboard";
import { getBillboardCoverImage } from "@/lib/billboard";
import {
  useDeletePartnerBillboardMediaMutation,
  usePartnerBillboardMediaQuery,
  useSubmitPartnerBillboardMutation,
  useUpdatePartnerBillboardMediaMutation,
} from "../partner-billboards.hooks";

type PartnerBillboardDetailsModalProps = {
  open: boolean;
  onClose: () => void;
  billboard?: Billboard | null;
  onEdit: (billboard: Billboard) => void;
};

export function PartnerBillboardDetailsModal({
  open,
  onClose,
  billboard,
  onEdit,
}: PartnerBillboardDetailsModalProps) {
  const submitMutation = useSubmitPartnerBillboardMutation();
  const updateMediaMutation = useUpdatePartnerBillboardMediaMutation();
  const deleteMediaMutation = useDeletePartnerBillboardMediaMutation();

  const mediaQuery = usePartnerBillboardMediaQuery(billboard?.id ?? "");

  if (!open || !billboard) return null;

  const selectedBillboard = billboard;
  const media = mediaQuery.data ?? selectedBillboard.media ?? [];
  const coverImage = getBillboardCoverImage(selectedBillboard, media);

  async function handleSubmitForApproval() {
    await submitMutation.mutateAsync(selectedBillboard.id);
    onClose();
  }

  async function handleDeleteMedia(mediaItem: BillboardMedia) {
    const confirmed = window.confirm("Delete this image?");

    if (!confirmed) return;

    await deleteMediaMutation.mutateAsync({
      billboardId: selectedBillboard.id,
      mediaId: mediaItem.id,
    });
  }

  async function handleSetMainImage(mediaItem: BillboardMedia) {
    await updateMediaMutation.mutateAsync({
      billboardId: selectedBillboard.id,
      mediaId: mediaItem.id,
      payload: {
        isMain: true,
        sortOrder: 0,
      },
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
      <button
        type="button"
        aria-label="Close details"
        onClick={onClose}
        className="absolute inset-0 bg-[#071527]/55 backdrop-blur-md"
      />

      <div className="sela-glass relative z-10 flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-4xl">
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-white/70 bg-white/45 px-6 py-5 backdrop-blur-xl">
          <div className="min-w-0">
            <p className="text-sm font-bold uppercase tracking-[0.22em] text-[#F5A623]">
              Billboard Details
            </p>

            <h2 className="mt-2 truncate text-3xl font-black text-[#071527]">
              {selectedBillboard.title}
            </h2>

            <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-500">
              <MapPin className="h-4 w-4 text-[#F5A623]" />
              {[
                selectedBillboard.city,
                selectedBillboard.province,
                selectedBillboard.country,
              ]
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

        <div className="overflow-y-auto p-6">
          <div className="grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
            <section className="space-y-4">
              <div className="overflow-hidden rounded-[1.75rem] border border-white/70 bg-white/75 shadow-sm">
                {mediaQuery.isLoading ? (
                  <div className="flex h-105 items-center justify-center">
                    <Loader2 className="h-6 w-6 animate-spin text-[#F5A623]" />
                  </div>
                ) : coverImage ? (
                  <div className="relative h-105 overflow-hidden bg-[#071527]">
                    <img
                      src={coverImage}
                      alt={selectedBillboard.title}
                      className="h-full w-full object-cover"
                    />

                    <div className="absolute left-4 top-4 rounded-full bg-[#071527]/75 px-4 py-2 text-xs font-black text-white backdrop-blur-xl">
                      Main image
                    </div>

                    <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-[#071527]/70 to-transparent p-5">
                      <p className="text-sm font-bold text-white/80">
                        {media.length} image{media.length === 1 ? "" : "s"} in
                        gallery
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex h-105 flex-col items-center justify-center text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-[#F5A623]/15 text-[#122B4E]">
                      <ImageIcon className="h-8 w-8" />
                    </div>

                    <h3 className="mt-4 text-xl font-black text-[#071527]">
                      No images yet
                    </h3>

                    <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
                      Use Edit / Upload to add images to this billboard.
                    </p>
                  </div>
                )}
              </div>

              <div className="rounded-[1.75rem] border border-white/70 bg-white/70 p-4 shadow-sm">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-black text-[#071527]">
                      Gallery
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Delete old images or choose a new main image.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onEdit(selectedBillboard)}
                    className="rounded-2xl bg-[#122B4E] px-4 py-3 text-sm font-black text-white shadow-lg shadow-[#122B4E]/20 transition hover:-translate-y-0.5"
                  >
                    Upload more
                  </button>
                </div>

                {mediaQuery.isLoading ? (
                  <div className="flex min-h-32 items-center justify-center">
                    <Loader2 className="h-5 w-5 animate-spin text-[#F5A623]" />
                  </div>
                ) : media.length === 0 ? (
                  <div className="rounded-3xl border border-dashed border-slate-200 bg-white/70 p-6 text-center">
                    <ImageIcon className="mx-auto h-8 w-8 text-[#F5A623]" />
                    <p className="mt-3 text-sm font-bold text-slate-500">
                      No gallery images yet.
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {media.map((item) => (
                      <div
                        key={item.id}
                        className="group overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm"
                      >
                        <div className="relative h-36 overflow-hidden bg-slate-100">
                          <img
                            src={item.url}
                            alt=""
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          />

                          {item.isMain && (
                            <div className="absolute left-3 top-3 rounded-full bg-[#F5A623] px-3 py-1 text-[11px] font-black text-[#071527] shadow-lg">
                              Main
                            </div>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-2 p-3">
                          <button
                            type="button"
                            onClick={() => handleSetMainImage(item)}
                            disabled={
                              updateMediaMutation.isPending || item.isMain
                            }
                            className="flex items-center justify-center gap-1.5 rounded-2xl bg-[#F5A623]/15 px-3 py-2 text-xs font-black text-[#122B4E] transition hover:bg-[#F5A623]/25 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {updateMediaMutation.isPending ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Star className="h-3.5 w-3.5" />
                            )}
                            Main
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteMedia(item)}
                            disabled={deleteMediaMutation.isPending}
                            className="flex items-center justify-center gap-1.5 rounded-2xl bg-red-50 px-3 py-2 text-xs font-black text-red-500 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {deleteMediaMutation.isPending ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            <aside className="space-y-4">
              <div className="rounded-[1.75rem] bg-white/75 p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#122B4E] text-white">
                    <RadioTower className="h-5 w-5" />
                  </div>

                  <div>
                    <h3 className="font-black text-[#071527]">
                      Listing overview
                    </h3>
                    <p className="text-sm text-slate-500">
                      Status: {selectedBillboard.status || "DRAFT"}
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid gap-3 text-sm">
                  <InfoRow label="Type" value={selectedBillboard.type || "—"} />
                  <InfoRow
                    label="Price"
                    value={
                      selectedBillboard.price
                        ? `${selectedBillboard.price} ${
                            selectedBillboard.currency || ""
                          } / ${selectedBillboard.pricingUnit || ""}`
                        : "—"
                    }
                  />
                  <InfoRow
                    label="Lighting"
                    value={selectedBillboard.hasLighting ? "Yes" : "No"}
                  />
                  <InfoRow
                    label="Coordinates"
                    value={
                      selectedBillboard.latitude && selectedBillboard.longitude
                        ? `${selectedBillboard.latitude}, ${selectedBillboard.longitude}`
                        : "—"
                    }
                  />
                  <InfoRow label="Images" value={String(media.length)} />
                </div>
              </div>

              <div className="rounded-[1.75rem] bg-white/75 p-5 shadow-sm">
                <h3 className="font-black text-[#071527]">Description</h3>
                <p className="mt-3 text-sm leading-7 text-slate-600">
                  {selectedBillboard.description || "No description provided."}
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
                <button
                  type="button"
                  onClick={() => onEdit(selectedBillboard)}
                  className="flex items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-4 py-4 text-sm font-black text-white shadow-lg shadow-[#122B4E]/20 transition hover:-translate-y-0.5"
                >
                  <Edit3 className="h-4 w-4" />
                  Edit / Upload
                </button>

                <button
                  type="button"
                  onClick={handleSubmitForApproval}
                  disabled={submitMutation.isPending}
                  className="flex items-center justify-center gap-2 rounded-2xl bg-[#F5A623] px-4 py-4 text-sm font-black text-[#071527] shadow-lg shadow-[#F5A623]/20 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {submitMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  Submit for approval
                </button>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl bg-[#F7F8FA]/80 px-4 py-3">
      <span className="font-bold text-slate-500">{label}</span>
      <span className="text-right font-black text-[#122B4E]">{value}</span>
    </div>
  );
}
