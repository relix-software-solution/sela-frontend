"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import {
  CalendarDays,
  Loader2,
  PackageCheck,
  Percent,
  Search,
  X,
} from "lucide-react";
import type { Offer } from "@/types/offer";
import { usePartnerBillboardsQuery } from "@/features/billboards/partner-billboards.hooks";
import {
  useCreatePartnerOfferMutation,
  useUpdatePartnerOfferMutation,
} from "@/features/offers/offers.hooks";
import {
  formatMoney,
  getBillboardInternationalPrice,
  getBillboardLocalPrice,
} from "@/lib/offer";

type OfferFormValues = {
  title: string;
  description: string;
  startsAt: string;
  endsAt: string;
  localDiscountedTotalPrice: string;
  internationalDiscountedTotalPrice: string;
  currency: string;
  billboardIds: string[];
};

type PartnerOfferFormModalProps = {
  open: boolean;
  offer?: Offer | null;
  onClose: () => void;
};

export function PartnerOfferFormModal({
  open,
  offer,
  onClose,
}: PartnerOfferFormModalProps) {
  const isEdit = Boolean(offer);

  const [billboardSearch, setBillboardSearch] = useState("");

  const billboardsQuery = usePartnerBillboardsQuery({
    page: 1,
    limit: 100,
  });

  const billboards = billboardsQuery.data?.data ?? [];

  const approvedBillboards = useMemo(() => {
    return billboards.filter((billboard) => billboard.status === "APPROVED");
  }, [billboards]);

  const filteredApprovedBillboards = useMemo(() => {
    const search = billboardSearch.trim().toLowerCase();

    if (!search) return approvedBillboards;

    return approvedBillboards.filter((billboard) => {
      const title = billboard.title?.toLowerCase() ?? "";
      const city = billboard.city?.toLowerCase() ?? "";
      const currency = billboard.currency?.toLowerCase() ?? "";
      const localPrice = String(
        billboard.localPrice ?? billboard.price ?? "",
      ).toLowerCase();
      const internationalPrice = String(
        billboard.internationalPrice ?? "",
      ).toLowerCase();

      return (
        title.includes(search) ||
        city.includes(search) ||
        currency.includes(search) ||
        localPrice.includes(search) ||
        internationalPrice.includes(search)
      );
    });
  }, [approvedBillboards, billboardSearch]);

  const createMutation = useCreatePartnerOfferMutation();
  const updateMutation = useUpdatePartnerOfferMutation();

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<OfferFormValues>({
    defaultValues: {
      title: "",
      description: "",
      startsAt: "",
      endsAt: "",
      localDiscountedTotalPrice: "",
      internationalDiscountedTotalPrice: "",
      currency: "USD",
      billboardIds: [],
    },
  });

  const selectedBillboardIds = watch("billboardIds") ?? [];
  const currency = watch("currency") || "USD";

  const selectedBillboards = useMemo(() => {
    return approvedBillboards.filter((billboard) =>
      selectedBillboardIds.includes(billboard.id),
    );
  }, [approvedBillboards, selectedBillboardIds]);

  const localOriginalTotal = selectedBillboards.reduce((total, billboard) => {
    return total + getBillboardLocalPrice(billboard);
  }, 0);

  const internationalOriginalTotal = selectedBillboards.reduce(
    (total, billboard) => {
      return total + getBillboardInternationalPrice(billboard);
    },
    0,
  );

  const localDiscountValue = Number(watch("localDiscountedTotalPrice") || 0);
  const internationalDiscountValue = Number(
    watch("internationalDiscountedTotalPrice") || 0,
  );

  const localDiscountAmount = Math.max(
    localOriginalTotal - localDiscountValue,
    0,
  );

  const internationalDiscountAmount = Math.max(
    internationalOriginalTotal - internationalDiscountValue,
    0,
  );

  const localDiscountPercent =
    localOriginalTotal > 0
      ? Math.round((localDiscountAmount / localOriginalTotal) * 100)
      : 0;

  const internationalDiscountPercent =
    internationalOriginalTotal > 0
      ? Math.round(
          (internationalDiscountAmount / internationalOriginalTotal) * 100,
        )
      : 0;

  const isPending = createMutation.isPending || updateMutation.isPending;

  useEffect(() => {
    if (!open) return;

    setBillboardSearch("");

    if (offer) {
      reset({
        title: offer.title ?? "",
        description: offer.description ?? "",
        startsAt: toDateInputValue(offer.startsAt),
        endsAt: toDateInputValue(offer.endsAt),
        localDiscountedTotalPrice: String(
          offer.localDiscountedTotalPrice ?? offer.discountedTotalPrice ?? "",
        ),
        internationalDiscountedTotalPrice: String(
          offer.internationalDiscountedTotalPrice ??
            offer.discountedTotalPrice ??
            "",
        ),
        currency: offer.currency ?? "USD",
        billboardIds: offer.items?.map((item) => item.billboardId) ?? [],
      });

      return;
    }

    reset({
      title: "",
      description: "",
      startsAt: "",
      endsAt: "",
      localDiscountedTotalPrice: "",
      internationalDiscountedTotalPrice: "",
      currency: "USD",
      billboardIds: [],
    });
  }, [offer, open, reset]);

  if (!open) return null;

  async function onSubmit(values: OfferFormValues) {
    const payload = {
      title: values.title,
      description: values.description,
      startsAt: new Date(values.startsAt).toISOString(),
      endsAt: new Date(values.endsAt).toISOString(),
      localDiscountedTotalPrice: Number(values.localDiscountedTotalPrice),
      internationalDiscountedTotalPrice: Number(
        values.internationalDiscountedTotalPrice,
      ),
      currency: values.currency,
      billboardIds: values.billboardIds,
    };

    if (isEdit && offer) {
      await updateMutation.mutateAsync({
        offerId: offer.id,
        payload,
      });

      onClose();
      return;
    }

    await createMutation.mutateAsync(payload);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
      <button
        type="button"
        aria-label="Close offer modal"
        onClick={onClose}
        className="absolute inset-0 bg-[#071527]/55 backdrop-blur-md"
      />

      <div className="relative z-10 flex h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-4xl border border-white/70 bg-[#F7F8FA]/95 shadow-2xl shadow-[#071527]/25 backdrop-blur-2xl">
        <div className="shrink-0 border-b border-white/70 bg-white/60 px-6 py-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-black uppercase tracking-[0.22em] text-[#F5A623]">
                {isEdit ? "Edit Offer" : "New Offer"}
              </p>

              <h2 className="mt-2 text-3xl font-black text-[#071527]">
                {isEdit ? "Update billboard offer" : "Create billboard offer"}
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Select multiple billboards, set campaign duration, and define
                local and international discounted bundle prices.
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#122B4E] shadow-sm hover:bg-red-50 hover:text-red-500"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
            <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
              <section className="space-y-5">
                <div className="rounded-[1.75rem] border border-white/70 bg-white/75 p-5 shadow-sm">
                  <SectionTitle
                    icon={<PackageCheck className="h-5 w-5" />}
                    title="Offer information"
                    description="Name and describe this offer."
                  />

                  <div className="mt-5 space-y-4">
                    <label className="block">
                      <span className="mb-2 block text-sm font-bold text-[#122B4E]">
                        Title
                      </span>
                      <input
                        {...register("title", {
                          required: "Title is required",
                        })}
                        className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-semibold outline-none focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10"
                        placeholder="Summer Billboard Bundle"
                      />
                      {errors.title && (
                        <p className="mt-2 text-xs text-red-500">
                          {errors.title.message}
                        </p>
                      )}
                    </label>

                    <label className="block">
                      <span className="mb-2 block text-sm font-bold text-[#122B4E]">
                        Description
                      </span>
                      <textarea
                        {...register("description")}
                        rows={4}
                        className="w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-semibold outline-none focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10"
                        placeholder="Discounted package for selected billboards"
                      />
                    </label>
                  </div>
                </div>

                <div className="rounded-[1.75rem] border border-white/70 bg-white/75 p-5 shadow-sm">
                  <SectionTitle
                    icon={<CalendarDays className="h-5 w-5" />}
                    title="Duration and price"
                    description="The backend calculates original totals from selected billboards."
                  />

                  <div className="mt-5 grid gap-4 md:grid-cols-2">
                    <label className="block">
                      <span className="mb-2 block text-sm font-bold text-[#122B4E]">
                        Starts at
                      </span>
                      <input
                        {...register("startsAt", {
                          required: "Start date is required",
                        })}
                        type="date"
                        className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-semibold outline-none focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10"
                      />
                      {errors.startsAt && (
                        <p className="mt-2 text-xs text-red-500">
                          {errors.startsAt.message}
                        </p>
                      )}
                    </label>

                    <label className="block">
                      <span className="mb-2 block text-sm font-bold text-[#122B4E]">
                        Ends at
                      </span>
                      <input
                        {...register("endsAt", {
                          required: "End date is required",
                        })}
                        type="date"
                        className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-semibold outline-none focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10"
                      />
                      {errors.endsAt && (
                        <p className="mt-2 text-xs text-red-500">
                          {errors.endsAt.message}
                        </p>
                      )}
                    </label>

                    <label className="block">
                      <span className="mb-2 block text-sm font-bold text-[#122B4E]">
                        Local discounted total
                      </span>
                      <input
                        {...register("localDiscountedTotalPrice", {
                          required: "Local discounted price is required",
                          validate: (value) => {
                            const numeric = Number(value);

                            if (!Number.isFinite(numeric) || numeric <= 0) {
                              return "Enter a valid local price";
                            }

                            if (
                              localOriginalTotal > 0 &&
                              numeric >= localOriginalTotal
                            ) {
                              return "Local discounted price must be less than local original total";
                            }

                            return true;
                          },
                        })}
                        type="number"
                        min="0"
                        step="any"
                        className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-semibold outline-none focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10"
                      />
                      {errors.localDiscountedTotalPrice && (
                        <p className="mt-2 text-xs text-red-500">
                          {errors.localDiscountedTotalPrice.message}
                        </p>
                      )}
                    </label>

                    <label className="block">
                      <span className="mb-2 block text-sm font-bold text-[#122B4E]">
                        International discounted total
                      </span>
                      <input
                        {...register("internationalDiscountedTotalPrice", {
                          required:
                            "International discounted price is required",
                          validate: (value) => {
                            const numeric = Number(value);

                            if (!Number.isFinite(numeric) || numeric <= 0) {
                              return "Enter a valid international price";
                            }

                            if (
                              internationalOriginalTotal > 0 &&
                              numeric >= internationalOriginalTotal
                            ) {
                              return "International discounted price must be less than international original total";
                            }

                            return true;
                          },
                        })}
                        type="number"
                        min="0"
                        step="any"
                        className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-semibold outline-none focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10"
                      />
                      {errors.internationalDiscountedTotalPrice && (
                        <p className="mt-2 text-xs text-red-500">
                          {errors.internationalDiscountedTotalPrice.message}
                        </p>
                      )}
                    </label>

                    <label className="block md:col-span-2">
                      <span className="mb-2 block text-sm font-bold text-[#122B4E]">
                        Currency
                      </span>
                      <select
                        {...register("currency")}
                        className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-semibold outline-none focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10"
                      >
                        <option value="USD">USD</option>
                        <option value="SYP">SYP</option>
                      </select>
                    </label>
                  </div>
                </div>

                <div className="rounded-[1.75rem] border border-white/70 bg-white/75 p-5 shadow-sm">
                  <SectionTitle
                    icon={<Percent className="h-5 w-5" />}
                    title="Selected billboards"
                    description="Choose at least two approved billboards."
                  />

                  <div className="mt-5">
                    <label className="relative block">
                      <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                      <input
                        type="text"
                        value={billboardSearch}
                        onChange={(event) =>
                          setBillboardSearch(event.target.value)
                        }
                        placeholder="Search billboards by title, city, price, or currency..."
                        className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pl-11 pr-11 text-sm font-semibold outline-none focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10"
                      />

                      {billboardSearch && (
                        <button
                          type="button"
                          onClick={() => setBillboardSearch("")}
                          className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-[#122B4E]"
                          aria-label="Clear billboard search"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </label>

                    <div className="mt-3 flex items-center justify-between text-xs font-bold text-slate-500">
                      <span>
                        Showing {filteredApprovedBillboards.length} of{" "}
                        {approvedBillboards.length} approved billboards
                      </span>

                      <span>{selectedBillboards.length} selected</span>
                    </div>
                  </div>

                  <div className="mt-5 grid gap-3 md:grid-cols-2">
                    {filteredApprovedBillboards.map((billboard) => (
                      <label
                        key={billboard.id}
                        className="flex cursor-pointer items-start gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm transition hover:border-[#F5A623]/50"
                      >
                        <input
                          {...register("billboardIds", {
                            validate: (value) =>
                              value.length >= 2 ||
                              "Select at least two billboards",
                          })}
                          type="checkbox"
                          value={billboard.id}
                          className="mt-1 h-5 w-5 accent-[#F5A623]"
                        />

                        <span className="min-w-0">
                          <span className="block truncate text-sm font-black text-[#071527]">
                            {billboard.title}
                          </span>

                          <span className="mt-1 block text-xs font-bold text-slate-500">
                            {billboard.city || "—"}
                          </span>

                          <span className="mt-1 block text-xs font-bold text-slate-400">
                            Local:{" "}
                            {formatMoney(
                              getBillboardLocalPrice(billboard),
                              billboard.currency || currency,
                            )}{" "}
                            · International:{" "}
                            {formatMoney(
                              getBillboardInternationalPrice(billboard),
                              billboard.currency || currency,
                            )}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>

                  {!billboardsQuery.isLoading &&
                    filteredApprovedBillboards.length === 0 && (
                      <div className="mt-5 rounded-2xl border border-dashed border-slate-200 bg-white p-5 text-center">
                        <p className="text-sm font-black text-[#122B4E]">
                          No billboards found
                        </p>
                        <p className="mt-1 text-xs font-semibold text-slate-500">
                          Try searching with another title, city, price, or
                          currency.
                        </p>
                      </div>
                    )}

                  {errors.billboardIds && (
                    <p className="mt-3 text-xs text-red-500">
                      {errors.billboardIds.message}
                    </p>
                  )}

                  {billboardsQuery.isLoading && (
                    <div className="mt-5 flex items-center gap-3 text-sm font-bold text-[#122B4E]">
                      <Loader2 className="h-4 w-4 animate-spin text-[#F5A623]" />
                      Loading billboards...
                    </div>
                  )}
                </div>
              </section>

              <aside className="space-y-5">
                <div className="sticky top-0 rounded-[1.75rem] border border-[#F5A623]/25 bg-[#F5A623]/10 p-5 shadow-sm">
                  <h3 className="text-lg font-black text-[#071527]">
                    Offer summary
                  </h3>

                  <div className="mt-5 space-y-3">
                    <SummaryItem
                      label="Selected billboards"
                      value={String(selectedBillboards.length)}
                    />

                    <SummaryItem
                      label="Local original total"
                      value={formatMoney(localOriginalTotal, currency)}
                    />

                    <SummaryItem
                      label="Local discounted total"
                      value={formatMoney(localDiscountValue, currency)}
                    />

                    <SummaryItem
                      label="Local discount"
                      value={`${formatMoney(
                        localDiscountAmount,
                        currency,
                      )} · ${localDiscountPercent}%`}
                    />

                    <SummaryItem
                      label="International original total"
                      value={formatMoney(internationalOriginalTotal, currency)}
                    />

                    <SummaryItem
                      label="International discounted total"
                      value={formatMoney(internationalDiscountValue, currency)}
                    />

                    <SummaryItem
                      label="International discount"
                      value={`${formatMoney(
                        internationalDiscountAmount,
                        currency,
                      )} · ${internationalDiscountPercent}%`}
                    />
                  </div>
                </div>
              </aside>
            </div>
          </div>

          <div className="shrink-0 border-t border-white/70 bg-white/65 px-6 py-4">
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                disabled={isPending}
                className="rounded-2xl bg-white px-5 py-3.5 text-sm font-black text-[#122B4E] shadow-sm disabled:opacity-60"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isPending}
                className="flex items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-6 py-3.5 text-sm font-black text-white shadow-xl shadow-[#122B4E]/20 disabled:opacity-70"
              >
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {isEdit ? "Save offer" : "Create offer"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

function SectionTitle({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#122B4E] text-white">
        {icon}
      </div>
      <div>
        <h3 className="font-black text-[#071527]">{title}</h3>
        <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p>
      </div>
    </div>
  );
}

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white/75 px-4 py-3">
      <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#7B8EA8]">
        {label}
      </p>
      <p className="mt-1 text-sm font-black text-[#122B4E]">{value}</p>
    </div>
  );
}

function toDateInputValue(value?: string) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toISOString().slice(0, 10);
}
