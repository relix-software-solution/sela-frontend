"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  Building2,
  CalendarDays,
  Eye,
  Loader2,
  PackageCheck,
  Percent,
  Search,
  X,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { GlassCard } from "@/components/ui/GlassCard";
import { StatCard } from "@/components/ui/StatCard";
import type { Offer } from "@/types/offer";
import { useAdminOffersQuery } from "@/features/offers/offers.hooks";
import {
  formatMoney,
  formatOfferDate,
  getOfferBillboardsCount,
  getOfferDiscountAmount,
  getOfferDiscountPercent,
  getOfferDiscountedTotal,
  getOfferItems,
  getOfferOriginalTotal,
} from "@/lib/offer";

export default function SuperAdminOffersPage() {
  const [page] = useState(1);
  const [search, setSearch] = useState("");
  const [detailsOffer, setDetailsOffer] = useState<Offer | null>(null);

  const offersQuery = useAdminOffersQuery({
    page,
    limit: 20,
    activeOnly: false,
  });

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

  const activeOffersCount = offers.filter((offer) => {
    return isOfferWithinDuration(offer);
  }).length;

  const totalBillboardsInOffers = offers.reduce((total, offer) => {
    return total + getOfferBillboardsCount(offer);
  }, 0);

  const totalOriginalValue = offers.reduce((total, offer) => {
    return total + getOfferOriginalTotal(offer);
  }, 0);

  const totalDiscountValue = offers.reduce((total, offer) => {
    return total + getOfferDiscountAmount(offer);
  }, 0);

  return (
    <DashboardShell
      variant="super-admin"
      title="Offers"
      description="View partner company offers, included billboards, discounts, and durations."
    >
      {detailsOffer && (
        <AdminOfferDetailsPanel
          offer={detailsOffer}
          onClose={() => setDetailsOffer(null)}
        />
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        <StatCard
          title="Total Offers"
          value={String(meta?.total ?? offers.length)}
          description="All partner offers"
          icon={PackageCheck}
          tone="navy"
        />

        <StatCard
          title="Active Now"
          value={String(activeOffersCount)}
          description="Within offer duration"
          icon={CalendarDays}
          tone="green"
        />

        <StatCard
          title="Billboards"
          value={String(totalBillboardsInOffers)}
          description="Inside offers"
          icon={Building2}
          tone="orange"
        />

        <StatCard
          title="Original Value"
          value={formatMoney(totalOriginalValue, getDashboardCurrency(offers))}
          description="Before discounts"
          icon={PackageCheck}
          tone="blue"
        />

        <StatCard
          title="Discount Value"
          value={formatMoney(totalDiscountValue, getDashboardCurrency(offers))}
          description="Total savings"
          icon={Percent}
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
              Offers Center
            </p>

            <h2 className="mt-2 text-xl font-black tracking-tight text-[#071527] sm:text-2xl">
              View partner offers
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Super Admin can review offer details, pricing, included
              billboards, and company information without changing the offer
              workflow.
            </p>
          </div>

          <div className="rounded-2xl bg-[#122B4E] px-4 py-3 text-sm font-black text-white shadow-lg shadow-[#122B4E]/20">
            {filteredOffers.length} visible offer
            {filteredOffers.length === 1 ? "" : "s"}
          </div>
        </div>

        <div className="mt-5 flex items-center gap-3 rounded-2xl border border-white/80 bg-white/70 px-4 py-3.5 shadow-sm transition focus-within:border-[#F5A623]/50 focus-within:bg-white/90">
          <Search className="h-5 w-5 shrink-0 text-slate-400" />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by offer title, company, description, or status..."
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
                  Make sure the backend is running and your Super Admin token is
                  valid.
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
                    Partner company offers will appear here after creation.
                  </p>
                </div>
              </div>
            )}

          {!offersQuery.isLoading &&
            !offersQuery.isError &&
            filteredOffers.length > 0 && (
              <>
                <div className="hidden overflow-x-auto xl:block">
                  <table className="w-full min-w-[1120px] text-left">
                    <thead>
                      <tr className="border-b border-slate-100 bg-[#F7F8FA]/85">
                        <TableHead>Offer</TableHead>
                        <TableHead>Company</TableHead>
                        <TableHead>Duration</TableHead>
                        <TableHead>Billboards</TableHead>
                        <TableHead>Pricing</TableHead>
                        <TableHead>Status</TableHead>
                        <th className="px-5 py-4 text-right text-xs font-black uppercase tracking-[0.18em] text-[#2D4F7F]/70">
                          Details
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredOffers.map((offer) => (
                        <AdminOfferTableRow
                          key={offer.id}
                          offer={offer}
                          onView={() => setDetailsOffer(offer)}
                        />
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="grid gap-3 p-3 xl:hidden">
                  {filteredOffers.map((offer) => (
                    <AdminOfferMobileCard
                      key={offer.id}
                      offer={offer}
                      onView={() => setDetailsOffer(offer)}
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

function AdminOfferTableRow({
  offer,
  onView,
}: {
  offer: Offer;
  onView: () => void;
}) {
  const original = getOfferOriginalTotal(offer);
  const discounted = getOfferDiscountedTotal(offer);
  const discountPercent = getOfferDiscountPercent(offer);
  const billboardCount = getOfferBillboardsCount(offer);
  const offerItems = getOfferItems(offer);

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
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-[#F5A623]" />

          <p className="max-w-[180px] truncate text-sm font-bold text-[#122B4E]">
            {offer.company?.name || offer.companyId || "—"}
          </p>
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
          {billboardCount} billboard
          {billboardCount === 1 ? "" : "s"}
        </p>

        <p className="mt-1 line-clamp-1 max-w-[230px] text-xs text-slate-500">
          {offerItems
            .map((item) => item.billboard?.title)
            .filter(Boolean)
            .slice(0, 2)
            .join(", ") || "No billboard details in list"}
        </p>
      </td>

      <td className="px-5 py-4">
        <p className="text-sm font-black text-[#071527]">
          {formatMoney(discounted, offer.currency)}
        </p>

        <p className="mt-1 text-xs font-bold text-slate-400 line-through">
          {formatMoney(original, offer.currency)}
        </p>

        <span className="mt-2 inline-flex rounded-full bg-[#F5A623]/15 px-2.5 py-1 text-[10px] font-black text-[#122B4E]">
          {discountPercent}% OFF
        </span>
      </td>

      <td className="px-5 py-4">
        <OfferStatusBadge status={offer.status || "DRAFT"} />
      </td>

      <td className="px-5 py-4">
        <div className="flex justify-end">
          <ActionButton label="View details" onClick={onView} icon={<Eye />} />
        </div>
      </td>
    </tr>
  );
}

function AdminOfferMobileCard({
  offer,
  onView,
}: {
  offer: Offer;
  onView: () => void;
}) {
  const original = getOfferOriginalTotal(offer);
  const discounted = getOfferDiscountedTotal(offer);
  const discountPercent = getOfferDiscountPercent(offer);
  const billboardCount = getOfferBillboardsCount(offer);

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
        <MiniInfo label="Company" value={offer.company?.name || "—"} />

        <MiniInfo
          label="Duration"
          value={`${formatOfferDate(offer.startsAt)} → ${formatOfferDate(
            offer.endsAt,
          )}`}
        />

        <MiniInfo label="Billboards" value={`${billboardCount} selected`} />

        <MiniInfo
          label="Original"
          value={formatMoney(original, offer.currency)}
        />

        <MiniInfo
          label="Discounted"
          value={`${formatMoney(
            discounted,
            offer.currency,
          )} · ${discountPercent}% OFF`}
        />
      </div>

      <div className="mt-4">
        <MobileAction label="View details" onClick={onView} icon={<Eye />} />
      </div>
    </div>
  );
}

function AdminOfferDetailsPanel({
  offer,
  onClose,
}: {
  offer: Offer;
  onClose: () => void;
}) {
  const original = getOfferOriginalTotal(offer);
  const discounted = getOfferDiscountedTotal(offer);
  const discountAmount = getOfferDiscountAmount(offer);
  const discountPercent = getOfferDiscountPercent(offer);
  const offerItems = getOfferItems(offer);
  const billboardCount = getOfferBillboardsCount(offer);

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
              label="Original total"
              value={formatMoney(original, offer.currency)}
            />

            <DetailMetric
              label="Discounted total"
              value={formatMoney(discounted, offer.currency)}
            />

            <DetailMetric
              label="Discount"
              value={formatMoney(discountAmount, offer.currency)}
            />

            <DetailMetric label="Percent" value={`${discountPercent}% OFF`} />
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-4">
            <InfoRow label="Status" value={offer.status || "DRAFT"} />
            <InfoRow label="Company" value={offer.company?.name || "—"} />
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
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div>
                <h3 className="text-lg font-black text-[#071527]">
                  Included billboards
                </h3>

                <p className="mt-1 text-sm leading-6 text-slate-500">
                  {billboardCount} billboard
                  {billboardCount === 1 ? "" : "s"} included in this offer.
                </p>
              </div>
            </div>

            <div className="mt-4 grid gap-3">
              {offerItems.map((item, index) => (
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

                    <div className="shrink-0 rounded-2xl bg-[#122B4E]/5 px-4 py-3">
                      <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#7B8EA8]">
                        Price snapshot
                      </p>

                      <p className="mt-1 text-sm font-black text-[#122B4E]">
                        {formatMoney(
                          item.priceSnapshot ?? item.billboard?.price ?? 0,
                          offer.currency,
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              ))}

              {offerItems.length === 0 && (
                <div className="rounded-[1.5rem] border border-dashed border-slate-200 bg-white/70 p-8 text-center">
                  <PackageCheck className="mx-auto h-9 w-9 text-[#F5A623]" />

                  <p className="mt-3 font-black text-[#071527]">
                    Billboard details are not included in this list response
                  </p>

                  <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                    The offer count is available, but the API did not return the
                    full billboard item details for this offer.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="shrink-0 border-t border-white/70 bg-white/65 px-6 py-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl bg-white px-5 py-3.5 text-sm font-black text-[#122B4E] shadow-sm"
            >
              Close
            </button>
          </div>
        </div>
      </div>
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
          : normalized === "DRAFT"
            ? "bg-[#2D4F7F]/10 text-[#2D4F7F]"
            : "bg-[#F5A623]/15 text-[#122B4E]";

  return (
    <span
      className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-black ${className}`}
    >
      {status}
    </span>
  );
}

function TableHead({ children }: { children: ReactNode }) {
  return (
    <th className="px-5 py-4 text-xs font-black uppercase tracking-[0.18em] text-[#2D4F7F]/70">
      {children}
    </th>
  );
}

function ActionButton({
  label,
  icon,
  onClick,
}: {
  label: string;
  icon: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={label}
      onClick={onClick}
      className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-white text-[#122B4E] transition hover:-translate-y-0.5 hover:border-[#F5A623] [&_svg]:h-4 [&_svg]:w-4"
      aria-label={label}
    >
      {icon}
    </button>
  );
}

function MobileAction({
  label,
  icon,
  onClick,
}: {
  label: string;
  icon: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-bold text-[#122B4E] transition hover:border-[#F5A623] [&_svg]:h-4 [&_svg]:w-4"
    >
      {icon}
      {label}
    </button>
  );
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

function isOfferWithinDuration(offer: Offer) {
  const now = new Date();
  const start = new Date(offer.startsAt);
  const end = new Date(offer.endsAt);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return false;
  }

  return start <= now && now <= end;
}

function getDashboardCurrency(offers: Offer[]) {
  return offers[0]?.currency || "USD";
}
