"use client";

import {
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type ReactNode,
} from "react";
import {
  BadgeDollarSign,
  CheckCircle2,
  Clock3,
  Eye,
  Filter,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  Store,
  Tent,
  UserRound,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { ServiceGuardLoader } from "@/components/auth/ServiceGuardLoader";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { GlassCard } from "@/components/ui/GlassCard";
import {
  ExhibitionBookingItemPriceBreakdown,
  PartnerSetupQuoteDialog,
  SetupQuoteBadge,
  canPartnerApproveExhibitionItem,
  getBoothBasePrice,
  getFinalItemTotal,
  getPartnerApprovalBlockReason,
} from "@/features/exhibitions/components/ExhibitionSetupQuoteUi";
import {
  useApprovePartnerExhibitionBookingItemMutation,
  usePartnerExhibitionBookingItemsQuery,
  useRejectPartnerExhibitionBookingItemMutation,
  useSetPartnerExhibitionBookingItemSetupQuoteMutation,
} from "@/features/exhibitions/exhibition-bookings.hooks";
import { useRequireCompanyService } from "@/hooks/useRequireCompanyService";
import type {
  ExhibitionBookingItem,
  ExhibitionBookingItemStatus,
} from "@/types/exhibition-booking";

type StatusFilter = "ALL" | ExhibitionBookingItemStatus;

const statusFilters: Array<{ value: StatusFilter; label: string }> = [
  { value: "ALL", label: "All requests" },
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CANCELLED", label: "Cancelled" },
];

export default function PartnerExhibitionBookingsPage() {
  const serviceGuard = useRequireCompanyService("EXHIBITIONS");

  const [status, setStatus] = useState<StatusFilter>("PENDING");
  const [search, setSearch] = useState("");
  const [selectedItem, setSelectedItem] =
    useState<ExhibitionBookingItem | null>(null);
  const [rejectTarget, setRejectTarget] =
    useState<ExhibitionBookingItem | null>(null);
  const [quoteTarget, setQuoteTarget] = useState<ExhibitionBookingItem | null>(
    null,
  );

  const bookingItemsQuery = usePartnerExhibitionBookingItemsQuery({
    page: 1,
    limit: 100,
  });

  const approveMutation = useApprovePartnerExhibitionBookingItemMutation();
  const rejectMutation = useRejectPartnerExhibitionBookingItemMutation();
  const quoteMutation = useSetPartnerExhibitionBookingItemSetupQuoteMutation();

  const items = bookingItemsQuery.data?.data ?? [];

  const counts = useMemo(() => {
    return {
      total: items.length,
      pending: items.filter(
        (item) => normalizeStatus(item.status) === "PENDING",
      ).length,
      approved: items.filter(
        (item) => normalizeStatus(item.status) === "APPROVED",
      ).length,
      rejected: items.filter(
        (item) => normalizeStatus(item.status) === "REJECTED",
      ).length,
      cancelled: items.filter(
        (item) => normalizeStatus(item.status) === "CANCELLED",
      ).length,
      quoteRequired: items.filter(
        (item) =>
          item.requiresSetupQuote &&
          ["PENDING", "REJECTED"].includes(
            String(item.setupQuoteStatus || "PENDING"),
          ),
      ).length,
      awaitingCustomer: items.filter(
        (item) => item.setupQuoteStatus === "CUSTOMER_APPROVAL",
      ).length,
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return items.filter((item) => {
      const matchesStatus =
        status === "ALL" || normalizeStatus(item.status) === status;

      if (!matchesStatus) return false;
      if (!normalizedSearch) return true;

      const exhibition = getExhibition(item);

      return [
        item.id,
        item.booth?.code,
        item.booth?.title,
        item.booth?.sector?.title,
        exhibition?.title,
        exhibition?.venueName,
        exhibition?.city,
        getCustomerCompany(item),
        getCustomerScope(item),
        getCustomerSector(item),
        item.setupOptionTitleSnapshot,
        item.setupQuoteStatus,
        item.partnerNotes,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(normalizedSearch);
    });
  }, [items, search, status]);

  const actionPending =
    approveMutation.isPending ||
    rejectMutation.isPending ||
    quoteMutation.isPending;

  async function refreshAndClose() {
    await bookingItemsQuery.refetch();
    setSelectedItem(null);
  }

  async function handleApprove(item: ExhibitionBookingItem) {
    const blockReason = getPartnerApprovalBlockReason(item);

    if (blockReason) {
      toast.error(blockReason);
      return;
    }

    try {
      await approveMutation.mutateAsync(item.id);
      await refreshAndClose();
    } catch {
      // Mutation hook displays the backend error.
    }
  }

  async function handleReject(item: ExhibitionBookingItem, reason: string) {
    try {
      await rejectMutation.mutateAsync({
        itemId: item.id,
        payload: { partnerNotes: reason },
      });

      setRejectTarget(null);
      await refreshAndClose();
    } catch {
      // Mutation hook displays the backend error.
    }
  }

  async function handleSendQuote(
    item: ExhibitionBookingItem,
    quotedSetupPrice: number,
    partnerNotes?: string,
  ) {
    try {
      const updated = await quoteMutation.mutateAsync({
        itemId: item.id,
        payload: { quotedSetupPrice, partnerNotes },
      });

      setQuoteTarget(null);
      setSelectedItem(updated);
      await bookingItemsQuery.refetch();
    } catch {
      // Mutation hook displays the backend error.
    }
  }

  if (serviceGuard.isChecking) {
    return <ServiceGuardLoader title="Exhibition bookings" />;
  }

  return (
    <DashboardShell
      variant="partner"
      title="Exhibition Bookings"
      description="Review booth requests, manage custom setup quotes, and approve each request independently."
    >
      <BookingDetailsModal
        item={selectedItem}
        actionPending={actionPending}
        onClose={() => setSelectedItem(null)}
        onApprove={(item) => void handleApprove(item)}
        onReject={setRejectTarget}
        onQuote={setQuoteTarget}
      />

      <RejectDialog
        item={rejectTarget}
        loading={rejectMutation.isPending}
        onClose={() => {
          if (!rejectMutation.isPending) setRejectTarget(null);
        }}
        onSubmit={(item, reason) => void handleReject(item, reason)}
      />

      <PartnerSetupQuoteDialog
        item={quoteTarget}
        loading={quoteMutation.isPending}
        onClose={() => {
          if (!quoteMutation.isPending) setQuoteTarget(null);
        }}
        onSubmit={(item, price, notes) =>
          void handleSendQuote(item, price, notes)
        }
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Pending review"
          value={counts.pending}
          description="Booth requests awaiting a decision"
          icon={<Clock3 className="h-5 w-5" />}
          tone="orange"
        />
        <SummaryCard
          title="Quote needed"
          value={counts.quoteRequired}
          description="Custom setup requests needing a quote"
          icon={<BadgeDollarSign className="h-5 w-5" />}
          tone="blue"
        />
        <SummaryCard
          title="Awaiting customer"
          value={counts.awaitingCustomer}
          description="Quotes sent and awaiting acceptance"
          icon={<UserRound className="h-5 w-5" />}
          tone="navy"
        />
        <SummaryCard
          title="Approved"
          value={counts.approved}
          description="Confirmed booth booking items"
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="green"
        />
      </div>

      <GlassCard className="mt-5 overflow-hidden p-0">
        <div className="border-b border-slate-100 p-5 sm:p-6">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.2em] text-[#F5A623]">
                Booking workflow
              </p>
              <h2 className="mt-2 text-2xl font-black text-[#071527]">
                Booth requests
              </h2>
              <p className="mt-2 max-w-3xl text-sm font-semibold leading-6 text-slate-500">
                Fixed setup packages can be approved immediately. Custom setup
                requests require an accepted quote first.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void bookingItemsQuery.refetch()}
              disabled={bookingItemsQuery.isFetching}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-black text-[#122B4E] transition hover:border-[#F5A623] disabled:opacity-60"
            >
              {bookingItemsQuery.isFetching ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              Refresh
            </button>
          </div>

          <div className="mt-5 grid gap-3 xl:grid-cols-[minmax(0,1fr)_auto]">
            <div className="flex h-12 items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 focus-within:border-[#F5A623] focus-within:ring-4 focus-within:ring-[#F5A623]/10">
              <Search className="h-5 w-5 shrink-0 text-slate-400" />
              <input
                value={search}
                onChange={(event: ChangeEvent<HTMLInputElement>) =>
                  setSearch(event.target.value)
                }
                placeholder="Search booth, exhibition, customer, setup option..."
                className="min-w-0 flex-1 bg-transparent text-sm font-bold text-[#071527] outline-none placeholder:text-slate-400"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="rounded-xl bg-[#F4F7FB] px-3 py-1.5 text-xs font-black text-[#122B4E]"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {statusFilters.map((filter) => (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => setStatus(filter.value)}
                  className={`inline-flex h-12 items-center gap-2 rounded-2xl px-4 text-sm font-black transition ${
                    status === filter.value
                      ? "bg-[#122B4E] text-white shadow-lg shadow-[#122B4E]/15"
                      : "border border-slate-200 bg-white text-[#122B4E] hover:border-[#F5A623]"
                  }`}
                >
                  <Filter className="h-4 w-4" />
                  {filter.label}
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] ${
                      status === filter.value
                        ? "bg-white/15 text-white"
                        : "bg-[#F4F7FB] text-slate-500"
                    }`}
                  >
                    {getStatusCount(filter.value, counts)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-[#F8FAFC] p-4 sm:p-5">
          {bookingItemsQuery.isLoading && (
            <EmptyState
              icon={<Loader2 className="h-6 w-6 animate-spin" />}
              title="Loading booking requests"
              description="Fetching the latest exhibition booking items."
            />
          )}

          {bookingItemsQuery.isError && (
            <EmptyState
              icon={<XCircle className="h-6 w-6" />}
              title="Could not load booking requests"
              description="Check the partner session and backend response."
            />
          )}

          {!bookingItemsQuery.isLoading &&
            !bookingItemsQuery.isError &&
            filteredItems.length === 0 && (
              <EmptyState
                icon={<Tent className="h-6 w-6" />}
                title="No matching requests"
                description="Try a different filter or search term."
              />
            )}

          {!bookingItemsQuery.isLoading &&
            !bookingItemsQuery.isError &&
            filteredItems.length > 0 && (
              <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
                {filteredItems.map((item) => (
                  <BookingCard
                    key={item.id}
                    item={item}
                    actionPending={actionPending}
                    onView={() => setSelectedItem(item)}
                    onApprove={() => void handleApprove(item)}
                    onReject={() => setRejectTarget(item)}
                    onQuote={() => setQuoteTarget(item)}
                  />
                ))}
              </div>
            )}
        </div>
      </GlassCard>
    </DashboardShell>
  );
}

function BookingCard({
  item,
  actionPending,
  onView,
  onApprove,
  onReject,
  onQuote,
}: {
  item: ExhibitionBookingItem;
  actionPending: boolean;
  onView: () => void;
  onApprove: () => void;
  onReject: () => void;
  onQuote: () => void;
}) {
  const pending = normalizeStatus(item.status) === "PENDING";
  const canApprove = canPartnerApproveExhibitionItem(item);
  const blockReason = getPartnerApprovalBlockReason(item);
  const exhibition = getExhibition(item);

  return (
    <article className="overflow-hidden rounded-[1.75rem] border border-white bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className="border-b border-slate-100 bg-gradient-to-br from-[#071527] to-[#122B4E] p-5 text-white">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap gap-2">
              <ItemStatusBadge status={item.status || "PENDING"} />
              <SetupQuoteBadge item={item} />
            </div>
            <h3 className="mt-4 truncate text-xl font-black">
              {item.booth?.code || "Booth"} — {item.booth?.title || "Untitled"}
            </h3>
            <p className="mt-1 truncate text-sm font-semibold text-white/65">
              {exhibition?.title || "Exhibition"}
            </p>
          </div>

          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-[#F5A623]">
            <Tent className="h-6 w-6" />
          </div>
        </div>
      </div>

      <div className="p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <SmallInfo label="Customer" value={getCustomerCompany(item)} />
          <SmallInfo
            label="Scope"
            value={formatEnumLabel(getCustomerScope(item))}
          />
          <SmallInfo
            label="Sector"
            value={item.booth?.sector?.title || "No sector"}
          />
          <SmallInfo label="Total" value={formatItemTotal(item)} />
        </div>

        <div className="mt-4 rounded-2xl bg-[#F8FAFC] p-4">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-400">
            Setup option
          </p>
          <p className="mt-1 text-sm font-black text-[#122B4E]">
            {item.setupOptionTitleSnapshot ||
              item.setupOption?.title ||
              "Standard setup"}
          </p>
        </div>

        {pending && blockReason && (
          <p className="mt-4 rounded-2xl bg-amber-50 px-4 py-3 text-xs font-bold leading-5 text-amber-800">
            {blockReason}
          </p>
        )}

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onView}
            className="flex h-11 flex-1 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-black text-[#122B4E] transition hover:border-[#F5A623]"
          >
            <Eye className="h-4 w-4" />
            Details
          </button>

          {pending &&
            item.requiresSetupQuote &&
            item.setupQuoteStatus !== "ACCEPTED" && (
              <button
                type="button"
                onClick={onQuote}
                disabled={actionPending}
                className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-sky-50 px-4 text-sm font-black text-sky-700 transition hover:bg-sky-100 disabled:opacity-60"
              >
                <BadgeDollarSign className="h-4 w-4" />
                {item.quotedSetupPrice == null ? "Send quote" : "Update quote"}
              </button>
            )}

          {pending && (
            <>
              <button
                type="button"
                onClick={onReject}
                disabled={actionPending}
                className="flex h-11 items-center justify-center rounded-2xl bg-red-50 px-4 text-sm font-black text-red-500 transition hover:bg-red-100 disabled:opacity-60"
              >
                Reject
              </button>
              <button
                type="button"
                onClick={onApprove}
                disabled={actionPending || !canApprove}
                title={blockReason || "Approve request"}
                className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 text-sm font-black text-white transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-45"
              >
                {actionPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                Approve
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  );
}

function BookingDetailsModal({
  item,
  actionPending,
  onClose,
  onApprove,
  onReject,
  onQuote,
}: {
  item: ExhibitionBookingItem | null;
  actionPending: boolean;
  onClose: () => void;
  onApprove: (item: ExhibitionBookingItem) => void;
  onReject: (item: ExhibitionBookingItem) => void;
  onQuote: (item: ExhibitionBookingItem) => void;
}) {
  useLockBodyScroll(Boolean(item));

  if (!item) return null;

  const exhibition = getExhibition(item);
  const pending = normalizeStatus(item.status) === "PENDING";
  const canApprove = canPartnerApproveExhibitionItem(item);
  const blockReason = getPartnerApprovalBlockReason(item);

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center px-4 py-6">
      <button
        type="button"
        onClick={onClose}
        className="absolute inset-0 bg-[#071527]/65 backdrop-blur-md"
        aria-label="Close details"
      />

      <div className="relative z-10 flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-[2rem] bg-[#F7F8FA] shadow-2xl">
        <header className="shrink-0 border-b border-slate-200 bg-white p-5 sm:p-6">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F4F7FB] text-[#122B4E] transition hover:bg-red-50 hover:text-red-500"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="flex flex-wrap gap-2 pr-14">
            <ItemStatusBadge status={item.status || "PENDING"} />
            <SetupQuoteBadge item={item} />
          </div>
          <h2 className="mt-3 pr-14 text-2xl font-black text-[#071527]">
            {item.booth?.code || "Booth"} —{" "}
            {item.booth?.title || "Untitled booth"}
          </h2>
          <p className="mt-1 text-sm font-semibold text-slate-500">
            {exhibition?.title || "Exhibition"}
          </p>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="space-y-5">
              <DetailSection
                title="Customer"
                icon={<UserRound className="h-5 w-5" />}
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <DetailBlock
                    label="Company"
                    value={getCustomerCompany(item)}
                  />
                  <DetailBlock
                    label="Scope"
                    value={formatEnumLabel(getCustomerScope(item))}
                  />
                  <DetailBlock
                    label="Customer sector"
                    value={formatEnumLabel(getCustomerSector(item))}
                  />
                  <DetailBlock
                    label="Requested"
                    value={formatDate(
                      item.createdAt || item.bookingRequest?.createdAt,
                    )}
                  />
                </div>
                <div className="mt-3">
                  <DetailBlock
                    label="Customer notes"
                    value={getCustomerNotes(item) || "No notes"}
                  />
                </div>
              </DetailSection>

              <DetailSection
                title="Exhibition and booth"
                icon={<Store className="h-5 w-5" />}
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <DetailBlock label="Exhibition" value={exhibition?.title} />
                  <DetailBlock
                    label="Location"
                    value={getExhibitionLocation(item)}
                  />
                  <DetailBlock label="Booth code" value={item.booth?.code} />
                  <DetailBlock label="Area" value={item.booth?.area} />
                  <DetailBlock
                    label="Sector"
                    value={item.booth?.sector?.title || "No sector"}
                  />
                  <DetailBlock
                    label="Dates"
                    value={`${formatDate(exhibition?.startsAt)} → ${formatDate(
                      exhibition?.endsAt,
                    )}`}
                  />
                </div>
              </DetailSection>

              <DetailSection
                title="Partner response"
                icon={<ShieldCheck className="h-5 w-5" />}
              >
                <DetailBlock
                  label="Partner notes"
                  value={item.partnerNotes || "No partner notes"}
                />
              </DetailSection>
            </div>

            <div>
              <ExhibitionBookingItemPriceBreakdown item={item} />
            </div>
          </div>
        </div>

        <footer className="shrink-0 border-t border-slate-200 bg-white p-4 sm:p-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="h-11 rounded-2xl border border-slate-200 bg-white px-5 text-sm font-black text-[#122B4E] hover:border-[#F5A623]"
            >
              Close
            </button>

            {pending &&
              item.requiresSetupQuote &&
              item.setupQuoteStatus !== "ACCEPTED" && (
                <button
                  type="button"
                  onClick={() => onQuote(item)}
                  disabled={actionPending}
                  className="h-11 rounded-2xl bg-sky-50 px-5 text-sm font-black text-sky-700 hover:bg-sky-100 disabled:opacity-60"
                >
                  {item.quotedSetupPrice == null
                    ? "Send setup quote"
                    : "Update setup quote"}
                </button>
              )}

            {pending && (
              <>
                <button
                  type="button"
                  onClick={() => onReject(item)}
                  disabled={actionPending}
                  className="h-11 rounded-2xl bg-red-50 px-5 text-sm font-black text-red-500 hover:bg-red-100 disabled:opacity-60"
                >
                  Reject
                </button>
                <button
                  type="button"
                  onClick={() => onApprove(item)}
                  disabled={actionPending || !canApprove}
                  title={blockReason || "Approve request"}
                  className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 text-sm font-black text-white hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {actionPending && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  Approve request
                </button>
              </>
            )}
          </div>

          {pending && blockReason && (
            <p className="mt-3 rounded-2xl bg-amber-50 px-4 py-3 text-xs font-bold leading-5 text-amber-800">
              {blockReason}
            </p>
          )}
        </footer>
      </div>
    </div>
  );
}

function RejectDialog({
  item,
  loading,
  onClose,
  onSubmit,
}: {
  item: ExhibitionBookingItem | null;
  loading: boolean;
  onClose: () => void;
  onSubmit: (item: ExhibitionBookingItem, reason: string) => void;
}) {
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (item) setReason("");
  }, [item]);

  if (!item) return null;

  return (
    <div className="fixed inset-0 z-[10010] flex items-center justify-center px-4 py-6">
      <button
        type="button"
        onClick={onClose}
        disabled={loading}
        className="absolute inset-0 bg-[#071527]/65 backdrop-blur-md"
        aria-label="Close rejection dialog"
      />

      <div className="relative z-10 w-full max-w-lg rounded-[2rem] bg-white p-5 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-500"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-start gap-4 pr-10">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-red-500">
            <XCircle className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-xl font-black text-[#071527]">
              Reject booth request
            </h3>
            <p className="mt-2 text-sm font-semibold leading-6 text-slate-500">
              Explain why {item.booth?.code || "this booth"} cannot be approved.
            </p>
          </div>
        </div>

        <label className="mt-5 block">
          <span className="mb-2 block text-sm font-black text-[#122B4E]">
            Rejection reason
          </span>
          <textarea
            value={reason}
            onChange={(event: ChangeEvent<HTMLTextAreaElement>) =>
              setReason(event.target.value)
            }
            disabled={loading}
            rows={5}
            placeholder="Example: This booth is no longer available."
            className="w-full resize-none rounded-2xl border border-slate-200 px-4 py-3 text-sm font-semibold text-[#071527] outline-none focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10 disabled:opacity-60"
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
            onClick={() => {
              const trimmed = reason.trim();
              if (!trimmed) {
                toast.error("Rejection reason is required");
                return;
              }
              onSubmit(item, trimmed);
            }}
            disabled={loading || !reason.trim()}
            className="flex items-center justify-center gap-2 rounded-2xl bg-red-500 px-5 py-3 text-sm font-black text-white disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Reject request
          </button>
        </div>
      </div>
    </div>
  );
}

function SummaryCard({
  title,
  value,
  description,
  icon,
  tone,
}: {
  title: string;
  value: number;
  description: string;
  icon: ReactNode;
  tone: "orange" | "blue" | "navy" | "green";
}) {
  const toneClass =
    tone === "orange"
      ? "bg-[#F5A623]/15 text-[#9A6200]"
      : tone === "blue"
        ? "bg-sky-500/10 text-sky-700"
        : tone === "green"
          ? "bg-emerald-500/10 text-emerald-700"
          : "bg-[#122B4E]/10 text-[#122B4E]";

  return (
    <div className="rounded-[1.75rem] border border-white/80 bg-white p-5 shadow-sm">
      <div
        className={`flex h-11 w-11 items-center justify-center rounded-2xl ${toneClass}`}
      >
        {icon}
      </div>
      <p className="mt-4 text-sm font-black uppercase tracking-[0.16em] text-slate-400">
        {title}
      </p>
      <p className="mt-2 text-3xl font-black text-[#071527]">{value}</p>
      <p className="mt-1 text-xs font-semibold leading-5 text-slate-500">
        {description}
      </p>
    </div>
  );
}

function DetailSection({
  title,
  icon,
  children,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-[1.5rem] border border-slate-200 bg-white p-4">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#122B4E] text-white">
          {icon}
        </div>
        <h3 className="font-black text-[#071527]">{title}</h3>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function DetailBlock({
  label,
  value,
}: {
  label: string;
  value?: string | number | null;
}) {
  return (
    <div className="rounded-2xl bg-[#F8FAFC] p-4">
      <p className="text-xs font-black uppercase tracking-wide text-slate-400">
        {label}
      </p>
      <p className="mt-2 text-sm font-black leading-6 text-[#122B4E]">
        {value === null || value === undefined || value === "" ? "—" : value}
      </p>
    </div>
  );
}

function SmallInfo({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-[#F8FAFC] px-4 py-3">
      <p className="text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">
        {label}
      </p>
      <p className="mt-1 line-clamp-1 text-sm font-black text-[#122B4E]">
        {value}
      </p>
    </div>
  );
}

function EmptyState({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex min-h-72 items-center justify-center rounded-[1.75rem] border border-dashed border-slate-200 bg-white px-6 text-center">
      <div>
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5A623]/15 text-[#122B4E]">
          {icon}
        </div>
        <h3 className="mt-4 text-xl font-black text-[#071527]">{title}</h3>
        <p className="mt-2 max-w-md text-sm font-semibold leading-6 text-slate-500">
          {description}
        </p>
      </div>
    </div>
  );
}

function ItemStatusBadge({ status }: { status: string }) {
  const normalized = normalizeStatus(status);
  const className =
    normalized === "APPROVED"
      ? "bg-emerald-500/15 text-emerald-700"
      : normalized === "REJECTED"
        ? "bg-red-500/15 text-red-600"
        : normalized === "CANCELLED"
          ? "bg-slate-500/10 text-slate-500"
          : "bg-[#F5A623] text-[#071527]";

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-black ${className}`}
    >
      {formatEnumLabel(status)}
    </span>
  );
}

function getStatusCount(
  status: StatusFilter,
  counts: {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
    cancelled: number;
  },
) {
  if (status === "ALL") return counts.total;
  if (status === "PENDING") return counts.pending;
  if (status === "APPROVED") return counts.approved;
  if (status === "REJECTED") return counts.rejected;
  return counts.cancelled;
}

function getExhibition(item: ExhibitionBookingItem) {
  return item.exhibition || item.bookingRequest?.exhibition || null;
}

function getExhibitionLocation(item: ExhibitionBookingItem) {
  const exhibition = getExhibition(item);

  return (
    [exhibition?.venueName, exhibition?.city, exhibition?.province]
      .filter(Boolean)
      .join(", ") || "No location"
  );
}

function getCustomerCompany(item: ExhibitionBookingItem) {
  return item.customerCompany || item.bookingRequest?.customerCompany || "—";
}

function getCustomerScope(item: ExhibitionBookingItem) {
  return (
    item.customerCompanyScope ||
    item.bookingRequest?.customerCompanyScope ||
    "—"
  );
}

function getCustomerSector(item: ExhibitionBookingItem) {
  return item.customerSector || item.bookingRequest?.customerSector || "—";
}

function getCustomerNotes(item: ExhibitionBookingItem) {
  return item.customerNotes || item.bookingRequest?.customerNotes || "";
}

function formatItemTotal(item: ExhibitionBookingItem) {
  const total = getFinalItemTotal(item) ?? getBoothBasePrice(item);
  const currency = item.currency || item.booth?.currency || "USD";

  return `${new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(total)} ${currency}`;
}

function normalizeStatus(value?: string | null) {
  return String(value || "PENDING").toUpperCase();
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

function formatDate(value?: string | null) {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  }).format(date);
}

function useLockBodyScroll(active: boolean) {
  useEffect(() => {
    if (!active) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [active]);
}
