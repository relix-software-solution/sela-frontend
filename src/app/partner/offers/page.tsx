"use client";

import {
  cloneElement,
  isValidElement,
  type ReactElement,
  useMemo,
  useState,
} from "react";
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Edit3,
  Eye,
  FileStack,
  Loader2,
  PackageCheck,
  Percent,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { ServiceGuardLoader } from "@/components/auth/ServiceGuardLoader";
import { GlassCard } from "@/components/ui/GlassCard";
import { StatCard } from "@/components/ui/StatCard";
import { useRequireCompanyService } from "@/hooks/useRequireCompanyService";
import type { Offer } from "@/types/offer";
import {
  useDeletePartnerOfferMutation,
  usePartnerOffersQuery,
} from "@/features/offers/offers.hooks";
import { PartnerOfferFormModal } from "@/features/offers/components/PartnerOfferFormModal";
import {
  formatMoney,
  formatOfferDate,
  getOfferBillboardsCount,
  getOfferInternationalDiscountAmount,
  getOfferInternationalDiscountPercent,
  getOfferInternationalDiscountedTotal,
  getOfferInternationalOriginalTotal,
  getOfferItems,
  getOfferLocalDiscountAmount,
  getOfferLocalDiscountPercent,
  getOfferLocalDiscountedTotal,
  getOfferLocalOriginalTotal,
} from "@/lib/offer";

export default function PartnerOffersPage() {
  const serviceGuard = useRequireCompanyService("BILLBOARDS");
  const [page] = useState(1);
  const [search, setSearch] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedOffer, setSelectedOffer] = useState<Offer | null>(null);
  const [detailsOffer, setDetailsOffer] = useState<Offer | null>(null);

  const offersQuery = usePartnerOffersQuery({
    page,
    limit: 20,
    activeOnly: false,
  });

  const deleteMutation = useDeletePartnerOfferMutation();

  const offers = offersQuery.data?.data ?? [];
  const meta = offersQuery.data?.meta;

  const filteredOffers = useMemo(() => {
    const value = search.trim().toLowerCase();

    if (!value) return offers;

    return offers.filter((offer) => {
      return (
        offer.title?.toLowerCase().includes(value) ||
        offer.description?.toLowerCase().includes(value) ||
        offer.status?.toLowerCase().includes(value) ||
        offer.company?.name?.toLowerCase().includes(value)
      );
    });
  }, [offers, search]);

  if (serviceGuard.isChecking) {
    return <ServiceGuardLoader title="Offers" />;
  }

  const draftCount = offers.filter((offer) => offer.status === "DRAFT").length;

  const pendingCount = offers.filter((offer) =>
    ["PENDING", "PENDING_APPROVAL", "SUBMITTED"].includes(offer.status || ""),
  ).length;

  const approvedCount = offers.filter(
    (offer) => offer.status === "APPROVED",
  ).length;

  const totalBillboardsInOffers = offers.reduce((total, offer) => {
    return total + getOfferBillboardsCount(offer);
  }, 0);

  function openCreateModal() {
    setSelectedOffer(null);
    setIsFormOpen(true);
  }

  function openEditModal(offer: Offer) {
    setSelectedOffer(offer);
    setIsFormOpen(true);
  }

  async function handleDeleteOffer(offer: Offer) {
    const confirmed = window.confirm(`Delete "${offer.title}"?`);

    if (!confirmed) return;

    await deleteMutation.mutateAsync(offer.id);
  }

  return (
    <DashboardShell
      variant="partner"
      title="Offers"
      description="Create and manage discounted billboard bundles."
    >
      <PartnerOfferFormModal
        open={isFormOpen}
        offer={selectedOffer}
        onClose={() => {
          setIsFormOpen(false);
          setSelectedOffer(null);
        }}
      />

      {detailsOffer && (
        <PartnerOfferDetailsPanel
          offer={detailsOffer}
          onClose={() => setDetailsOffer(null)}
          onEdit={() => {
            setSelectedOffer(detailsOffer);
            setDetailsOffer(null);
            setIsFormOpen(true);
          }}
        />
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        <StatCard
          title="Total Offers"
          value={String(meta?.total ?? offers.length)}
          description="Created bundles"
          icon={PackageCheck}
          tone="navy"
        />

        <StatCard
          title="Draft"
          value={String(draftCount)}
          description="Not approved yet"
          icon={FileStack}
          tone="blue"
        />

        <StatCard
          title="Pending"
          value={String(pendingCount)}
          description="Waiting approval"
          icon={Clock3}
          tone="orange"
        />

        <StatCard
          title="Approved"
          value={String(approvedCount)}
          description="Visible publicly"
          icon={CheckCircle2}
          tone="green"
        />

        <StatCard
          title="Billboards"
          value={String(totalBillboardsInOffers)}
          description="Inside offers"
          icon={CalendarDays}
          tone="navy"
        />

        <StatCard
          title="Visible Results"
          value={String(filteredOffers.length)}
          description="Current search"
          icon={Search}
          tone="blue"
        />
      </div>

      <GlassCard className="mt-5">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-extrabold uppercase tracking-[0.24em] text-[#F5A623]">
              Offer Center
            </p>

            <h2 className="mt-2 text-xl font-black tracking-tight text-[#071527] sm:text-2xl">
              Manage billboard offers
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Bundle multiple approved billboards, set local and international
              discounted total prices, define offer duration, and edit offers
              after creation.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#122B4E]/20 transition hover:-translate-y-0.5 hover:bg-[#0d213d] sm:w-fit"
          >
            <Plus className="h-4 w-4" />
            New Offer
          </button>
        </div>

        <div className="mt-5 flex items-center gap-3 rounded-2xl border border-white/80 bg-white/70 px-4 py-3.5 shadow-sm transition focus-within:border-[#F5A623]/50 focus-within:bg-white/90">
          <Search className="h-5 w-5 shrink-0 text-slate-400" />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by offer title, description, or status..."
            className="w-full bg-transparent text-sm font-medium text-[#071527] outline-none placeholder:text-slate-400"
          />
        </div>

        <div className="mt-5 overflow-hidden rounded-[1.75rem] border border-white/80 bg-white/55">
          {offersQuery.isLoading && (
            <div className="flex min-h-72 items-center justify-center px-6">
              <div className="flex items-center gap-3 rounded-3xl border border-white/80 bg-white px-5 py-4 shadow-sm">
                <Loader2 className="h-5 w-5 animate-spin text-[#F5A623]" />
                <p className="text-sm font-bold text-[#122B4E]">
                  Loading offers...
                </p>
              </div>
            </div>
          )}

          {offersQuery.isError && (
            <div className="flex min-h-72 items-center justify-center px-6 text-center">
              <div>
                <h3 className="text-xl font-black text-[#071527]">
                  Could not load offers
                </h3>

                <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                  Make sure the backend is running and your Company Admin token
                  is valid.
                </p>
              </div>
            </div>
          )}

          {!offersQuery.isLoading &&
            !offersQuery.isError &&
            filteredOffers.length === 0 && (
              <div className="flex min-h-72 items-center justify-center px-6 text-center">
                <div>
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5A623]/15 text-[#122B4E]">
                    <PackageCheck className="h-7 w-7" />
                  </div>

                  <h3 className="mt-4 text-xl font-black text-[#071527]">
                    No offers found
                  </h3>

                  <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                    Create your first discounted billboard bundle.
                  </p>
                </div>
              </div>
            )}

          {!offersQuery.isLoading &&
            !offersQuery.isError &&
            filteredOffers.length > 0 && (
              <>
                <div className="hidden overflow-x-auto xl:block">
                  <table className="w-full min-w-[1280px] text-left">
                    <thead>
                      <tr className="border-b border-slate-100 bg-[#F7F8FA]/85">
                        <th className="px-5 py-4 text-xs font-black uppercase tracking-[0.18em] text-[#2D4F7F]/70">
                          Offer
                        </th>

                        <th className="px-5 py-4 text-xs font-black uppercase tracking-[0.18em] text-[#2D4F7F]/70">
                          Duration
                        </th>

                        <th className="px-5 py-4 text-xs font-black uppercase tracking-[0.18em] text-[#2D4F7F]/70">
                          Billboards
                        </th>

                        <th className="px-5 py-4 text-xs font-black uppercase tracking-[0.18em] text-[#2D4F7F]/70">
                          Local Pricing
                        </th>

                        <th className="px-5 py-4 text-xs font-black uppercase tracking-[0.18em] text-[#2D4F7F]/70">
                          International Pricing
                        </th>

                        <th className="px-5 py-4 text-xs font-black uppercase tracking-[0.18em] text-[#2D4F7F]/70">
                          Status
                        </th>

                        <th className="px-5 py-4 text-right text-xs font-black uppercase tracking-[0.18em] text-[#2D4F7F]/70">
                          Actions
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredOffers.map((offer) => (
                        <OfferTableRow
                          key={offer.id}
                          offer={offer}
                          isDeleting={deleteMutation.isPending}
                          onView={() => setDetailsOffer(offer)}
                          onEdit={() => openEditModal(offer)}
                          onDelete={() => handleDeleteOffer(offer)}
                        />
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="grid gap-3 p-3 xl:hidden">
                  {filteredOffers.map((offer) => (
                    <OfferMobileCard
                      key={offer.id}
                      offer={offer}
                      isDeleting={deleteMutation.isPending}
                      onView={() => setDetailsOffer(offer)}
                      onEdit={() => openEditModal(offer)}
                      onDelete={() => handleDeleteOffer(offer)}
                    />
                  ))}
                </div>
              </>
            )}
        </div>
      </GlassCard>
    </DashboardShell>
  );
}

function OfferTableRow({
  offer,
  isDeleting,
  onView,
  onEdit,
  onDelete,
}: {
  offer: Offer;
  isDeleting: boolean;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const localOriginal = getOfferLocalOriginalTotal(offer);
  const localDiscounted = getOfferLocalDiscountedTotal(offer);
  const localDiscountPercent = getOfferLocalDiscountPercent(offer);

  const internationalOriginal = getOfferInternationalOriginalTotal(offer);
  const internationalDiscounted = getOfferInternationalDiscountedTotal(offer);
  const internationalDiscountPercent =
    getOfferInternationalDiscountPercent(offer);

  const canEdit = offer.status !== "ARCHIVED";

  return (
    <tr className="border-b border-slate-100 transition hover:bg-white/80 last:border-b-0">
      <td className="px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#122B4E] text-white shadow-sm">
            <Percent className="h-5 w-5" />
          </div>

          <div className="min-w-0">
            <p className="line-clamp-1 font-black text-[#071527]">
              {offer.title}
            </p>

            <p className="mt-1 line-clamp-1 text-xs text-slate-500">
              {offer.description || `ID: ${offer.id.slice(0, 8)}`}
            </p>
          </div>
        </div>
      </td>

      <td className="px-5 py-4">
        <p className="text-sm font-bold text-[#122B4E]">
          {formatOfferDate(offer.startsAt)}
        </p>

        <p className="mt-1 text-sm text-slate-500">
          to {formatOfferDate(offer.endsAt)}
        </p>
      </td>

      <td className="px-5 py-4">
        <p className="text-sm font-black text-[#071527]">
          {getOfferBillboardsCount(offer)} billboard
          {getOfferBillboardsCount(offer) === 1 ? "" : "s"}
        </p>

        <p className="mt-1 line-clamp-1 text-xs text-slate-500">
          {getOfferItems(offer)
            .map((item) => item.billboard?.title)
            .filter(Boolean)
            .slice(0, 2)
            .join(", ") || "No billboards"}
        </p>
      </td>

      <td className="px-5 py-4">
        <PricingCell
          original={localOriginal}
          discounted={localDiscounted}
          discountPercent={localDiscountPercent}
          currency={offer.currency}
        />
      </td>

      <td className="px-5 py-4">
        <PricingCell
          original={internationalOriginal}
          discounted={internationalDiscounted}
          discountPercent={internationalDiscountPercent}
          currency={offer.currency}
        />
      </td>

      <td className="px-5 py-4">
        <OfferStatusBadge status={offer.status || "DRAFT"} />
      </td>

      <td className="px-5 py-4">
        <div className="flex justify-end gap-2">
          <ActionButton label="View" onClick={onView} icon={<Eye />} />

          <ActionButton
            label="Edit"
            onClick={onEdit}
            icon={<Edit3 />}
            disabled={!canEdit}
          />

          <ActionButton
            label="Delete"
            onClick={onDelete}
            icon={
              isDeleting ? <Loader2 className="animate-spin" /> : <Trash2 />
            }
            disabled={isDeleting}
            danger
          />
        </div>
      </td>
    </tr>
  );
}

function OfferMobileCard({
  offer,
  isDeleting,
  onView,
  onEdit,
  onDelete,
}: {
  offer: Offer;
  isDeleting: boolean;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const localOriginal = getOfferLocalOriginalTotal(offer);
  const localDiscounted = getOfferLocalDiscountedTotal(offer);
  const localDiscountPercent = getOfferLocalDiscountPercent(offer);

  const internationalOriginal = getOfferInternationalOriginalTotal(offer);
  const internationalDiscounted = getOfferInternationalDiscountedTotal(offer);
  const internationalDiscountPercent =
    getOfferInternationalDiscountPercent(offer);

  const canEdit = offer.status !== "ARCHIVED";

  return (
    <div className="rounded-[1.5rem] border border-white/80 bg-white/75 p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="line-clamp-1 font-black text-[#071527]">
            {offer.title}
          </h3>

          <p className="mt-1 line-clamp-2 text-sm leading-6 text-slate-500">
            {offer.description || "No description provided."}
          </p>
        </div>

        <OfferStatusBadge status={offer.status || "DRAFT"} />
      </div>

      <div className="mt-4 grid gap-3 rounded-2xl bg-slate-50/80 p-3 sm:grid-cols-2">
        <MiniInfo
          label="Duration"
          value={`${formatOfferDate(offer.startsAt)} → ${formatOfferDate(
            offer.endsAt,
          )}`}
        />

        <MiniInfo
          label="Billboards"
          value={`${getOfferBillboardsCount(offer)} selected`}
        />

        <MiniInfo
          label="Local original"
          value={formatMoney(localOriginal, offer.currency)}
        />

        <MiniInfo
          label="Local discounted"
          value={`${formatMoney(
            localDiscounted,
            offer.currency,
          )} · ${localDiscountPercent}% OFF`}
        />

        <MiniInfo
          label="International original"
          value={formatMoney(internationalOriginal, offer.currency)}
        />

        <MiniInfo
          label="International discounted"
          value={`${formatMoney(
            internationalDiscounted,
            offer.currency,
          )} · ${internationalDiscountPercent}% OFF`}
        />
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <MobileAction label="View" onClick={onView} icon={<Eye />} />

        <MobileAction
          label="Edit"
          onClick={onEdit}
          icon={<Edit3 />}
          disabled={!canEdit}
        />

        <MobileAction
          label="Delete"
          onClick={onDelete}
          icon={isDeleting ? <Loader2 className="animate-spin" /> : <Trash2 />}
          disabled={isDeleting}
          danger
        />
      </div>
    </div>
  );
}

function PartnerOfferDetailsPanel({
  offer,
  onClose,
  onEdit,
}: {
  offer: Offer;
  onClose: () => void;
  onEdit: () => void;
}) {
  const localOriginal = getOfferLocalOriginalTotal(offer);
  const localDiscounted = getOfferLocalDiscountedTotal(offer);
  const localDiscountAmount = getOfferLocalDiscountAmount(offer);
  const localDiscountPercent = getOfferLocalDiscountPercent(offer);

  const internationalOriginal = getOfferInternationalOriginalTotal(offer);
  const internationalDiscounted = getOfferInternationalDiscountedTotal(offer);
  const internationalDiscountAmount =
    getOfferInternationalDiscountAmount(offer);
  const internationalDiscountPercent =
    getOfferInternationalDiscountPercent(offer);

  const canEdit = offer.status !== "ARCHIVED";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
      <button
        type="button"
        aria-label="Close offer details"
        onClick={onClose}
        className="absolute inset-0 bg-[#071527]/55 backdrop-blur-md"
      />

      <div className="relative z-10 flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-4xl border border-white/70 bg-[#F7F8FA]/95 shadow-2xl shadow-[#071527]/25 backdrop-blur-2xl">
        <div className="shrink-0 border-b border-white/70 bg-white/60 px-6 py-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-black uppercase tracking-[0.22em] text-[#F5A623]">
                Offer Details
              </p>

              <h2 className="mt-2 text-2xl font-black text-[#071527]">
                {offer.title}
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                {offer.description || "No description provided."}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-[#122B4E] shadow-sm hover:bg-red-50 hover:text-red-500"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-6">
          <div className="grid gap-4 md:grid-cols-4">
            <DetailMetric
              label="Local original"
              value={formatMoney(localOriginal, offer.currency)}
            />

            <DetailMetric
              label="Local discounted"
              value={formatMoney(localDiscounted, offer.currency)}
            />

            <DetailMetric
              label="Local discount"
              value={formatMoney(localDiscountAmount, offer.currency)}
            />

            <DetailMetric
              label="Local percent"
              value={`${localDiscountPercent}% OFF`}
            />

            <DetailMetric
              label="International original"
              value={formatMoney(internationalOriginal, offer.currency)}
            />

            <DetailMetric
              label="International discounted"
              value={formatMoney(internationalDiscounted, offer.currency)}
            />

            <DetailMetric
              label="International discount"
              value={formatMoney(internationalDiscountAmount, offer.currency)}
            />

            <DetailMetric
              label="International percent"
              value={`${internationalDiscountPercent}% OFF`}
            />
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-3">
            <InfoRow label="Status" value={offer.status || "DRAFT"} />
            <InfoRow
              label="Starts at"
              value={formatOfferDate(offer.startsAt)}
            />
            <InfoRow label="Ends at" value={formatOfferDate(offer.endsAt)} />
          </div>

          {offer.rejectionReason && (
            <div className="mt-5 rounded-[1.5rem] border border-red-100 bg-red-50 p-4">
              <p className="text-xs font-black uppercase tracking-[0.18em] text-red-500">
                Rejection reason
              </p>
              <p className="mt-2 text-sm font-semibold leading-6 text-red-600">
                {offer.rejectionReason}
              </p>
            </div>
          )}

          <div className="mt-6">
            <h3 className="text-lg font-black text-[#071527]">
              Offer billboards
            </h3>

            <p className="mt-1 text-sm leading-6 text-slate-500">
              These billboards are included in this discounted bundle.
            </p>

            <div className="mt-4 grid gap-3">
              {getOfferItems(offer).map((item, index) => (
                <div
                  key={item.id || item.billboardId}
                  className="rounded-[1.5rem] border border-white/80 bg-white/80 p-4 shadow-sm"
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      <p className="text-xs font-black uppercase tracking-[0.16em] text-[#F5A623]">
                        Billboard #{index + 1}
                      </p>

                      <h4 className="mt-1 truncate font-black text-[#071527]">
                        {item.billboard?.title || item.billboardId}
                      </h4>

                      <p className="mt-1 text-sm font-semibold text-slate-500">
                        {[
                          item.billboard?.city,
                          item.billboard?.province,
                          item.billboard?.country,
                        ]
                          .filter(Boolean)
                          .join(", ") || "No location"}
                      </p>
                    </div>

                    <div className="grid gap-2 sm:grid-cols-2">
                      <div className="shrink-0 rounded-2xl bg-[#122B4E]/5 px-4 py-3">
                        <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#7B8EA8]">
                          Local snapshot
                        </p>

                        <p className="mt-1 text-sm font-black text-[#122B4E]">
                          {formatMoney(
                            item.localPriceSnapshot ??
                              item.priceSnapshot ??
                              item.billboard?.localPrice ??
                              item.billboard?.price ??
                              0,
                            offer.currency,
                          )}
                        </p>
                      </div>

                      <div className="shrink-0 rounded-2xl bg-[#122B4E]/5 px-4 py-3">
                        <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#7B8EA8]">
                          International snapshot
                        </p>

                        <p className="mt-1 text-sm font-black text-[#122B4E]">
                          {formatMoney(
                            item.internationalPriceSnapshot ??
                              item.priceSnapshot ??
                              item.billboard?.internationalPrice ??
                              item.billboard?.localPrice ??
                              item.billboard?.price ??
                              0,
                            offer.currency,
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {getOfferBillboardsCount(offer) === 0 && (
                <div className="rounded-[1.5rem] border border-dashed border-slate-200 bg-white/70 p-8 text-center">
                  <PackageCheck className="mx-auto h-9 w-9 text-[#F5A623]" />
                  <p className="mt-3 font-black text-[#071527]">
                    No billboards attached
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="shrink-0 border-t border-white/70 bg-white/65 px-6 py-4">
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl bg-white px-5 py-3.5 text-sm font-black text-[#122B4E] shadow-sm"
            >
              Close
            </button>

            <button
              type="button"
              onClick={onEdit}
              disabled={!canEdit}
              className="rounded-2xl border border-[#122B4E]/10 bg-white px-5 py-3.5 text-sm font-black text-[#122B4E] shadow-sm disabled:cursor-not-allowed disabled:opacity-50"
            >
              Edit offer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function PricingCell({
  original,
  discounted,
  discountPercent,
  currency,
}: {
  original: number;
  discounted: number;
  discountPercent: number;
  currency: string;
}) {
  return (
    <div>
      <p className="text-sm font-black text-[#071527]">
        {formatMoney(discounted, currency)}
      </p>

      <p className="mt-1 text-xs font-bold text-slate-400 line-through">
        {formatMoney(original, currency)}
      </p>

      <span className="mt-2 inline-flex rounded-full bg-[#F5A623]/15 px-2.5 py-1 text-[10px] font-black text-[#122B4E]">
        {discountPercent}% OFF
      </span>
    </div>
  );
}

function OfferStatusBadge({ status }: { status: string }) {
  const normalized = status.toUpperCase();

  const className =
    normalized === "APPROVED"
      ? "bg-emerald-500/10 text-emerald-700"
      : normalized === "REJECTED"
        ? "bg-red-500/10 text-red-600"
        : normalized === "ARCHIVED"
          ? "bg-slate-500/10 text-slate-600"
          : normalized === "PENDING_APPROVAL" ||
              normalized === "PENDING" ||
              normalized === "SUBMITTED"
            ? "bg-[#F5A623]/15 text-[#122B4E]"
            : "bg-[#2D4F7F]/10 text-[#2D4F7F]";

  return (
    <span
      className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-black ${className}`}
    >
      {status}
    </span>
  );
}

function ActionButton({
  label,
  icon,
  onClick,
  disabled,
  danger = false,
}: {
  label: string;
  icon: ReactElement<{ className?: string }>;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`flex h-10 w-10 items-center justify-center rounded-2xl border transition disabled:cursor-not-allowed disabled:opacity-50 ${
        danger
          ? "border-red-100 bg-red-50 text-red-500 hover:bg-red-100"
          : "border-slate-200 bg-white text-[#122B4E] hover:-translate-y-0.5 hover:border-[#F5A623]"
      }`}
      aria-label={label}
    >
      {iconWithClass(icon)}
    </button>
  );
}

function MobileAction({
  label,
  icon,
  onClick,
  disabled,
  danger = false,
}: {
  label: string;
  icon: ReactElement<{ className?: string }>;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex items-center justify-center gap-2 rounded-2xl border px-3 py-2.5 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
        danger
          ? "border-red-100 bg-red-50 text-red-500 hover:bg-red-100"
          : "border-slate-200 bg-white text-[#122B4E] hover:border-[#F5A623]"
      }`}
    >
      {iconWithClass(icon)}
      {label}
    </button>
  );
}

function iconWithClass(icon: ReactElement<{ className?: string }>) {
  if (!isValidElement<{ className?: string }>(icon)) return icon;

  return cloneElement(icon, {
    className: `h-4 w-4 ${icon.props.className ?? ""}`,
  });
}

function MiniInfo({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
        {label}
      </p>
      <p className="mt-1 text-sm font-semibold text-[#122B4E]">{value}</p>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white/75 px-4 py-3">
      <p className="text-xs font-black uppercase tracking-[0.18em] text-[#2D4F7F]/60">
        {label}
      </p>
      <p className="mt-1 text-sm font-bold leading-6 text-[#122B4E]">{value}</p>
    </div>
  );
}

function DetailMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[1.5rem] bg-[#122B4E] p-4 text-white shadow-lg shadow-[#122B4E]/15">
      <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#F5A623]">
        {label}
      </p>
      <p className="mt-2 text-lg font-black">{value}</p>
    </div>
  );
}
