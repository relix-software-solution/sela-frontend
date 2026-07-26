"use client";

import {
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import {
  BadgeDollarSign,
  Camera,
  CheckCircle2,
  Clock3,
  Eye,
  FileText,
  ImageIcon,
  Landmark,
  Layers3,
  Loader2,
  MapPin,
  PackageCheck,
  RadioTower,
  RefreshCw,
  Search,
  Tent,
  Trash2,
  UploadCloud,
  X,
  XCircle,
} from "lucide-react";

import { PublicFooter } from "@/components/public/PublicFooter";
import { PublicNavbar } from "@/components/public/PublicNavbar";
import {
  CustomerSetupQuoteActions,
  ExhibitionBookingItemPriceBreakdown,
  SetupQuoteBadge,
} from "@/features/exhibitions/components/ExhibitionSetupQuoteUi";
import {
  useAcceptCustomerExhibitionSetupQuoteMutation,
  useCancelCustomerExhibitionBookingMutation,
  useCustomerExhibitionBookingsQuery,
  useRejectCustomerExhibitionSetupQuoteMutation,
} from "@/features/exhibitions/exhibition-bookings.hooks";
import {
  useCancelCustomerBookingMutation,
  useCustomerBookingStateQuery,
  useCustomerBookingsQuery,
  useUploadCustomerInstallationUnitCreativeFromBookingMutation,
} from "@/features/bookings/customer-bookings.hooks";
import type { BookingRequest } from "@/types/booking";
import type {
  ExhibitionBooking,
  ExhibitionBookingItem,
} from "@/types/exhibition-booking";

type AnyRecord = Record<string, unknown>;
type BookingKind = "ADS" | "EXHIBITION";
type TypeFilter = "ALL" | BookingKind;

type UnifiedBooking = {
  id: string;
  kind: BookingKind;
  status: string;
  createdAt?: string | null;
  customerCompany?: string | null;
  customerCompanyScope?: string | null;
  customerSector?: string | null;
  customerNotes?: string | null;
  adminNotes?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  items: UnifiedItem[];
  raw: BookingRequest | ExhibitionBooking;
};

type UnifiedItem = {
  id: string;
  title: string;
  subtitle?: string | null;
  status: string;
  itemType: string;
  location?: string | null;
  imageUrl?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  partnerNotes?: string | null;
  rejectionReason?: string | null;
  meta: Array<{ label: string; value: string }>;
  exhibitionItem?: ExhibitionBookingItem;
};

type InstallationUnit = AnyRecord & {
  id?: string;
};

export default function CustomerBookingsPage() {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedBooking, setSelectedBooking] = useState<UnifiedBooking | null>(
    null,
  );

  const adsQuery = useCustomerBookingsQuery({ page: 1, limit: 100 });
  const exhibitionsQuery = useCustomerExhibitionBookingsQuery({
    page: 1,
    limit: 100,
  });

  const cancelAdsMutation = useCancelCustomerBookingMutation();
  const cancelExhibitionMutation = useCancelCustomerExhibitionBookingMutation();

  const adsBookings = (adsQuery.data?.data ?? []) as BookingRequest[];
  const exhibitionBookings = exhibitionsQuery.data?.data ?? [];

  const bookings = useMemo(() => {
    return [
      ...adsBookings.map(normalizeAdsBooking),
      ...exhibitionBookings.map(normalizeExhibitionBooking),
    ].sort((first, second) => {
      return toTimestamp(second.createdAt) - toTimestamp(first.createdAt);
    });
  }, [adsBookings, exhibitionBookings]);

  const statusOptions = useMemo(() => {
    return Array.from(
      new Set(bookings.map((booking) => booking.status)),
    ).sort();
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return bookings.filter((booking) => {
      const matchesType = typeFilter === "ALL" || booking.kind === typeFilter;
      const matchesStatus =
        statusFilter === "ALL" || booking.status === statusFilter;

      if (!matchesType || !matchesStatus) return false;
      if (!normalizedSearch) return true;

      return [
        booking.id,
        booking.kind,
        booking.status,
        booking.customerCompany,
        booking.customerCompanyScope,
        booking.customerSector,
        ...booking.items.flatMap((item) => [
          item.title,
          item.subtitle,
          item.location,
          item.status,
          item.itemType,
          item.exhibitionItem?.setupOptionTitleSnapshot,
          item.exhibitionItem?.setupQuoteStatus,
        ]),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(normalizedSearch);
    });
  }, [bookings, search, statusFilter, typeFilter]);

  const stats = useMemo(() => {
    return {
      total: bookings.length,
      exhibitions: bookings.filter((booking) => booking.kind === "EXHIBITION")
        .length,
      ads: bookings.filter((booking) => booking.kind === "ADS").length,
      inProgress: bookings.filter((booking) => isOpenStatus(booking.status))
        .length,
      approved: bookings.filter((booking) => booking.status === "APPROVED")
        .length,
      quoteActions: bookings.reduce(
        (total, booking) =>
          total +
          booking.items.filter(
            (item) =>
              item.exhibitionItem?.setupQuoteStatus === "CUSTOMER_APPROVAL",
          ).length,
        0,
      ),
    };
  }, [bookings]);

  const loading = adsQuery.isLoading || exhibitionsQuery.isLoading;
  const error = adsQuery.isError || exhibitionsQuery.isError;
  const cancelling =
    cancelAdsMutation.isPending || cancelExhibitionMutation.isPending;

  async function refreshAll() {
    await Promise.all([adsQuery.refetch(), exhibitionsQuery.refetch()]);
  }

  async function handleCancel(booking: UnifiedBooking) {
    const confirmed = window.confirm(
      `Cancel ${booking.kind === "EXHIBITION" ? "exhibition" : "advertising"} booking #${booking.id.slice(0, 8)}?`,
    );

    if (!confirmed) return;

    try {
      if (booking.kind === "EXHIBITION") {
        await cancelExhibitionMutation.mutateAsync(booking.id);
      } else {
        await cancelAdsMutation.mutateAsync(booking.id);
      }

      setSelectedBooking(null);
      await refreshAll();
    } catch {
      // Mutation hooks display backend errors.
    }
  }

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#F3F7FC]">
      <PageBackground />
      <PublicNavbar />

      <BookingDetailsModal
        booking={selectedBooking}
        cancelPending={cancelling}
        onClose={() => setSelectedBooking(null)}
        onCancel={(booking) => void handleCancel(booking)}
        onChanged={async () => {
          await refreshAll();
          setSelectedBooking(null);
        }}
      />

      <section className="relative z-10 px-4 pb-8 pt-28 sm:pt-36">
        <div className="mx-auto max-w-7xl">
          <div className="overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-[#071527] via-[#122B4E] to-[#2D4F7F] p-6 text-white shadow-2xl shadow-[#071527]/20 sm:p-8 lg:p-10">
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
              <div>
                <p className="text-sm font-black uppercase tracking-[0.22em] text-[#F5A623]">
                  Customer workspace
                </p>
                <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-6xl">
                  My bookings
                </h1>
                <p className="mt-4 max-w-3xl text-sm font-semibold leading-7 text-white/70 sm:text-base">
                  Track advertising requests, exhibition booths, setup quotes,
                  approvals, and execution progress from one clear page.
                </p>
              </div>

              <div className="rounded-[1.75rem] border border-white/10 bg-white/10 px-6 py-5 backdrop-blur-xl">
                <p className="text-xs font-black uppercase tracking-[0.18em] text-white/45">
                  Total requests
                </p>
                <p className="mt-2 text-4xl font-black text-[#F5A623]">
                  {stats.total}
                </p>
                <p className="mt-1 text-sm font-semibold text-white/60">
                  {bookings.reduce(
                    (total, booking) => total + booking.items.length,
                    0,
                  )}{" "}
                  requested items
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="relative z-10 px-4 pb-20">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <StatCard
              label="In progress"
              value={stats.inProgress}
              icon={<Clock3 className="h-5 w-5" />}
              tone="orange"
            />
            <StatCard
              label="Quote decisions"
              value={stats.quoteActions}
              icon={<BadgeDollarSign className="h-5 w-5" />}
              tone="blue"
            />
            <StatCard
              label="Approved"
              value={stats.approved}
              icon={<CheckCircle2 className="h-5 w-5" />}
              tone="green"
            />
            <StatCard
              label="Exhibitions"
              value={stats.exhibitions}
              icon={<Tent className="h-5 w-5" />}
              tone="navy"
            />
            <StatCard
              label="Advertising"
              value={stats.ads}
              icon={<RadioTower className="h-5 w-5" />}
              tone="navy"
            />
          </div>

          <div className="mt-6 overflow-hidden rounded-[2rem] border border-white/80 bg-white/85 shadow-2xl shadow-[#071527]/8 backdrop-blur-2xl">
            <div className="border-b border-slate-100 p-5 sm:p-6">
              <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                <div>
                  <p className="text-xs font-black uppercase tracking-[0.2em] text-[#F5A623]">
                    Request history
                  </p>
                  <h2 className="mt-2 text-2xl font-black text-[#071527]">
                    All booking requests
                  </h2>
                  <p className="mt-2 text-sm font-semibold leading-6 text-slate-500">
                    Open a request for full item pricing, setup quote actions,
                    and advertising execution details.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void refreshAll()}
                  disabled={adsQuery.isFetching || exhibitionsQuery.isFetching}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-black text-[#122B4E] transition hover:border-[#F5A623] disabled:opacity-60"
                >
                  {adsQuery.isFetching || exhibitionsQuery.isFetching ? (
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
                    placeholder="Search booking, item, exhibition, company..."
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
                  {(["ALL", "EXHIBITION", "ADS"] as TypeFilter[]).map(
                    (value) => (
                      <FilterButton
                        key={value}
                        active={typeFilter === value}
                        onClick={() => setTypeFilter(value)}
                      >
                        {value === "ALL" ? "All types" : formatEnumLabel(value)}
                      </FilterButton>
                    ),
                  )}
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <FilterButton
                  active={statusFilter === "ALL"}
                  onClick={() => setStatusFilter("ALL")}
                  compact
                >
                  All statuses
                </FilterButton>
                {statusOptions.map((status) => (
                  <FilterButton
                    key={status}
                    active={statusFilter === status}
                    onClick={() => setStatusFilter(status)}
                    compact
                  >
                    {formatEnumLabel(status)}
                  </FilterButton>
                ))}
              </div>
            </div>

            <div className="bg-[#F8FAFC] p-4 sm:p-5">
              {loading && (
                <EmptyState
                  icon={<Loader2 className="h-6 w-6 animate-spin" />}
                  title="Loading your bookings"
                  description="Fetching advertising and exhibition requests."
                />
              )}

              {error && (
                <EmptyState
                  icon={<XCircle className="h-6 w-6" />}
                  title="Could not load bookings"
                  description="Check your customer session and backend connection."
                />
              )}

              {!loading && !error && filteredBookings.length === 0 && (
                <EmptyState
                  icon={<Layers3 className="h-6 w-6" />}
                  title="No matching bookings"
                  description="Try another type, status, or search value."
                />
              )}

              {!loading && !error && filteredBookings.length > 0 && (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {filteredBookings.map((booking) => (
                    <BookingCard
                      key={`${booking.kind}-${booking.id}`}
                      booking={booking}
                      cancelPending={cancelling}
                      onOpen={() => setSelectedBooking(booking)}
                      onCancel={() => void handleCancel(booking)}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
    </main>
  );
}

function BookingCard({
  booking,
  cancelPending,
  onOpen,
  onCancel,
}: {
  booking: UnifiedBooking;
  cancelPending: boolean;
  onOpen: () => void;
  onCancel: () => void;
}) {
  const firstItem = booking.items[0];
  const quoteDecisionCount = booking.items.filter(
    (item) => item.exhibitionItem?.setupQuoteStatus === "CUSTOMER_APPROVAL",
  ).length;

  return (
    <article className="overflow-hidden rounded-[1.75rem] border border-white bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-xl">
      <div
        className={`relative h-40 overflow-hidden ${
          booking.kind === "EXHIBITION" ? "bg-[#F5A623]" : "bg-[#122B4E]"
        }`}
      >
        {firstItem?.imageUrl ? (
          <img
            src={firstItem.imageUrl}
            alt={firstItem.title}
            className="h-full w-full object-cover opacity-75"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-white">
            {booking.kind === "EXHIBITION" ? (
              <Tent className="h-12 w-12 opacity-80" />
            ) : (
              <RadioTower className="h-12 w-12 opacity-80" />
            )}
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#071527]/90 via-[#071527]/20 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-4 text-white">
          <div className="flex flex-wrap items-center gap-2">
            <KindBadge kind={booking.kind} onDark />
            <StatusBadge status={booking.status} />
          </div>
          <h3 className="mt-3 truncate text-lg font-black">
            {firstItem?.title || `Request #${booking.id.slice(0, 8)}`}
          </h3>
        </div>
      </div>

      <div className="p-5">
        <div className="grid grid-cols-2 gap-3">
          <SmallInfo label="Request" value={`#${booking.id.slice(0, 8)}`} />
          <SmallInfo label="Items" value={String(booking.items.length)} />
          <SmallInfo label="Submitted" value={formatDate(booking.createdAt)} />
          <SmallInfo label="Company" value={booking.customerCompany || "—"} />
        </div>

        {quoteDecisionCount > 0 && (
          <div className="mt-4 flex items-center gap-3 rounded-2xl border border-sky-200 bg-sky-50 p-3">
            <BadgeDollarSign className="h-5 w-5 shrink-0 text-sky-700" />
            <p className="text-xs font-black leading-5 text-sky-900">
              {quoteDecisionCount} setup quote
              {quoteDecisionCount === 1 ? "" : "s"} need your decision.
            </p>
          </div>
        )}

        <div className="mt-5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onOpen}
            className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-[#122B4E] text-sm font-black text-white transition hover:bg-[#0d213d]"
          >
            <Eye className="h-4 w-4" />
            Details
          </button>

          {canCancelBooking(booking.status) ? (
            <button
              type="button"
              onClick={onCancel}
              disabled={cancelPending}
              className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-red-50 text-sm font-black text-red-500 transition hover:bg-red-100 disabled:opacity-60"
            >
              <Trash2 className="h-4 w-4" />
              Cancel
            </button>
          ) : (
            <div className="flex h-11 items-center justify-center rounded-2xl bg-slate-100 text-sm font-black text-slate-400">
              Closed
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

function BookingDetailsModal({
  booking,
  cancelPending,
  onClose,
  onCancel,
  onChanged,
}: {
  booking: UnifiedBooking | null;
  cancelPending: boolean;
  onClose: () => void;
  onCancel: (booking: UnifiedBooking) => void;
  onChanged: () => void | Promise<void>;
}) {
  useLockBodyScroll(Boolean(booking));

  const stateQuery = useCustomerBookingStateQuery(
    booking?.kind === "ADS" ? booking.id : "",
  );
  const uploadMutation =
    useUploadCustomerInstallationUnitCreativeFromBookingMutation(
      booking?.kind === "ADS" ? booking.id : undefined,
    );
  const acceptQuoteMutation = useAcceptCustomerExhibitionSetupQuoteMutation();
  const rejectQuoteMutation = useRejectCustomerExhibitionSetupQuoteMutation();

  if (!booking) return null;

  const liveState = toRecord(stateQuery.data);
  const liveStatus =
    pickString(liveState, ["status", "bookingStatus"]) || booking.status;
  const currentStage =
    pickString(liveState, ["currentStage", "currentStep", "stage", "phase"]) ||
    liveStatus;
  const creativeStatus = pickString(liveState, ["creativeStatus"]) || "PENDING";
  const installationStatus =
    pickString(liveState, ["installationStatus"]) || "PENDING";
  const installationUnits = getInstallationUnits(liveState);
  const quoteActionPending =
    acceptQuoteMutation.isPending || rejectQuoteMutation.isPending;

  async function acceptQuote(item: ExhibitionBookingItem) {
    try {
      await acceptQuoteMutation.mutateAsync(item.id);
      await onChanged();
    } catch {
      // Mutation hook displays backend errors.
    }
  }

  async function rejectQuote(item: ExhibitionBookingItem) {
    const confirmed = window.confirm(
      "Reject this setup quote? The partner can send a revised quote later.",
    );

    if (!confirmed) return;

    try {
      await rejectQuoteMutation.mutateAsync(item.id);
      await onChanged();
    } catch {
      // Mutation hook displays backend errors.
    }
  }

  async function uploadCreative(
    unitId: string,
    kind: "IMAGE" | "FILE",
    file: File,
  ) {
    try {
      await uploadMutation.mutateAsync({
        installationUnitId: unitId,
        creativeImage: kind === "IMAGE" ? file : null,
        creativeFile: kind === "FILE" ? file : null,
      });
      await stateQuery.refetch();
    } catch {
      // Mutation hook displays backend errors.
    }
  }

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center px-4 py-6">
      <button
        type="button"
        onClick={onClose}
        className="absolute inset-0 bg-[#071527]/70 backdrop-blur-md"
        aria-label="Close booking details"
      />

      <div className="relative z-10 flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-[2rem] bg-[#F7F8FA] shadow-2xl">
        <header className="shrink-0 border-b border-slate-200 bg-white p-5 sm:p-6">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F4F7FB] text-[#122B4E] transition hover:bg-red-50 hover:text-red-500"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="flex flex-wrap items-center gap-2 pr-14">
            <KindBadge kind={booking.kind} />
            <StatusBadge status={liveStatus} />
            {booking.kind === "ADS" && stateQuery.isFetching && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#122B4E]/8 px-3 py-1 text-xs font-black text-[#122B4E]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Syncing
              </span>
            )}
          </div>
          <h2 className="mt-3 pr-14 text-2xl font-black text-[#071527]">
            Request #{booking.id.slice(0, 8)}
          </h2>
          <p className="mt-1 text-sm font-semibold text-slate-500">
            Submitted {formatDate(booking.createdAt)} · {booking.items.length}{" "}
            item{booking.items.length === 1 ? "" : "s"}
          </p>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="space-y-5">
            <section className="rounded-[1.5rem] border border-[#F5A623]/25 bg-[#FFF8EA] p-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <SummaryInfo
                  label="Status"
                  value={formatEnumLabel(liveStatus)}
                />
                <SummaryInfo
                  label="Type"
                  value={
                    booking.kind === "EXHIBITION" ? "Exhibition" : "Advertising"
                  }
                />
                <SummaryInfo
                  label="Company"
                  value={booking.customerCompany || "—"}
                />
                <SummaryInfo
                  label="Scope"
                  value={formatEnumLabel(booking.customerCompanyScope)}
                />
              </div>
            </section>

            {booking.kind === "ADS" && (
              <section className="rounded-[1.5rem] border border-slate-200 bg-white p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h3 className="text-lg font-black text-[#071527]">
                      Advertising progress
                    </h3>
                    <p className="mt-1 text-sm font-semibold text-slate-500">
                      Live booking stage and installation units.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void stateQuery.refetch()}
                    disabled={stateQuery.isFetching}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-2xl border border-slate-200 px-3 text-xs font-black text-[#122B4E] disabled:opacity-60"
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${stateQuery.isFetching ? "animate-spin" : ""}`}
                    />
                    Refresh state
                  </button>
                </div>

                {stateQuery.isError && (
                  <p className="mt-4 rounded-2xl bg-red-50 p-4 text-sm font-bold text-red-600">
                    Live state could not be loaded. Saved booking details are
                    still shown below.
                  </p>
                )}

                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <ProgressCard
                    label="Current stage"
                    value={formatEnumLabel(currentStage)}
                    icon={<Layers3 className="h-5 w-5" />}
                  />
                  <ProgressCard
                    label="Creative"
                    value={formatEnumLabel(creativeStatus)}
                    icon={<ImageIcon className="h-5 w-5" />}
                  />
                  <ProgressCard
                    label="Installation"
                    value={formatEnumLabel(installationStatus)}
                    icon={<Camera className="h-5 w-5" />}
                  />
                </div>

                <InstallationUnits
                  units={installationUnits}
                  pending={uploadMutation.isPending}
                  onUpload={(unitId, kind, file) =>
                    void uploadCreative(unitId, kind, file)
                  }
                />
              </section>
            )}

            <section className="rounded-[1.5rem] border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-black text-[#071527]">
                    Requested items
                  </h3>
                  <p className="mt-1 text-sm font-semibold text-slate-500">
                    Item status, location, pricing, and partner response.
                  </p>
                </div>
                <span className="rounded-full bg-[#122B4E]/8 px-3 py-1 text-xs font-black text-[#122B4E]">
                  {booking.items.length} items
                </span>
              </div>

              <div className="mt-4 grid gap-4 lg:grid-cols-2">
                {booking.items.map((item) => (
                  <UnifiedItemCard
                    key={item.id}
                    item={item}
                    quoteActionPending={quoteActionPending}
                    onAcceptQuote={acceptQuote}
                    onRejectQuote={rejectQuote}
                  />
                ))}
              </div>
            </section>

            <section className="rounded-[1.5rem] border border-slate-200 bg-white p-4">
              <h3 className="text-lg font-black text-[#071527]">Notes</h3>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <SummaryInfo
                  label="Your notes"
                  value={booking.customerNotes || "No notes"}
                />
                <SummaryInfo
                  label="Admin notes"
                  value={booking.adminNotes || "No admin notes"}
                />
              </div>
            </section>

            {canCancelBooking(liveStatus) && (
              <section className="rounded-[1.5rem] border border-red-100 bg-red-50 p-4">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="text-sm font-black text-red-600">
                      Cancel this request
                    </h3>
                    <p className="mt-1 text-xs font-semibold leading-5 text-red-500">
                      Cancellation is available while the request is still open.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onCancel(booking)}
                    disabled={cancelPending}
                    className="flex h-11 items-center justify-center gap-2 rounded-2xl bg-red-500 px-5 text-sm font-black text-white disabled:opacity-60"
                  >
                    {cancelPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                    Cancel booking
                  </button>
                </div>
              </section>
            )}
          </div>
        </div>

        <footer className="shrink-0 border-t border-slate-200 bg-white p-4 sm:p-5">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="h-11 rounded-2xl bg-[#122B4E] px-6 text-sm font-black text-white"
            >
              Done
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}

function UnifiedItemCard({
  item,
  quoteActionPending,
  onAcceptQuote,
  onRejectQuote,
}: {
  item: UnifiedItem;
  quoteActionPending: boolean;
  onAcceptQuote: (item: ExhibitionBookingItem) => void | Promise<void>;
  onRejectQuote: (item: ExhibitionBookingItem) => void | Promise<void>;
}) {
  return (
    <article className="overflow-hidden rounded-[1.5rem] border border-slate-200 bg-[#F8FAFC]">
      {item.imageUrl ? (
        <img
          src={item.imageUrl}
          alt={item.title}
          className="h-44 w-full object-cover"
        />
      ) : (
        <div className="flex h-32 items-center justify-center bg-[#122B4E] text-white">
          {item.itemType.includes("EXHIBITION") ? (
            <Landmark className="h-9 w-9 opacity-80" />
          ) : (
            <PackageCheck className="h-9 w-9 opacity-80" />
          )}
        </div>
      )}

      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-[#F5A623]">
              {formatEnumLabel(item.itemType)}
            </p>
            <h4 className="mt-1 text-lg font-black text-[#071527]">
              {item.title}
            </h4>
            {item.subtitle && (
              <p className="mt-1 text-sm font-semibold text-slate-500">
                {item.subtitle}
              </p>
            )}
          </div>
          <StatusBadge status={item.status} />
        </div>

        {item.location && (
          <p className="mt-3 flex items-center gap-2 text-xs font-semibold text-slate-500">
            <MapPin className="h-4 w-4 text-[#F5A623]" />
            {item.location}
          </p>
        )}

        {item.exhibitionItem && (
          <div className="mt-3">
            <SetupQuoteBadge item={item.exhibitionItem} />
          </div>
        )}

        {item.meta.length > 0 && (
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {item.meta.map((meta) => (
              <SummaryInfo
                key={`${item.id}-${meta.label}`}
                label={meta.label}
                value={meta.value}
              />
            ))}
          </div>
        )}

        {item.exhibitionItem && (
          <div className="mt-4 space-y-3">
            <ExhibitionBookingItemPriceBreakdown item={item.exhibitionItem} />
            <CustomerSetupQuoteActions
              item={item.exhibitionItem}
              loading={quoteActionPending}
              onAccept={onAcceptQuote}
              onReject={onRejectQuote}
            />
          </div>
        )}

        {(item.partnerNotes || item.rejectionReason) && (
          <div className="mt-4 rounded-2xl bg-white p-4">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-400">
              Partner response
            </p>
            <p className="mt-2 text-sm font-bold leading-6 text-[#122B4E]">
              {item.partnerNotes || item.rejectionReason}
            </p>
          </div>
        )}
      </div>
    </article>
  );
}

function InstallationUnits({
  units,
  pending,
  onUpload,
}: {
  units: InstallationUnit[];
  pending: boolean;
  onUpload: (unitId: string, kind: "IMAGE" | "FILE", file: File) => void;
}) {
  if (units.length === 0) {
    return (
      <div className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-[#F8FAFC] p-5 text-center">
        <p className="text-sm font-black text-[#122B4E]">
          No installation units yet
        </p>
        <p className="mt-1 text-xs font-semibold text-slate-500">
          Upload controls will appear after units are assigned.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {units.map((unit, index) => {
        const unitId = String(
          unit.id || pickString(unit, ["installationUnitId"]) || "",
        );
        const title =
          pickString(toRecord(unit.billboard), ["title"]) ||
          `Installation unit ${index + 1}`;
        const status =
          pickString(unit, ["status", "installationStatus"]) || "PENDING";
        const imageUrl = pickString(unit, [
          "creativeImageUrl",
          "customerCreativeImageUrl",
          "imageUrl",
        ]);
        const fileUrl = pickString(unit, [
          "creativeFileUrl",
          "customerCreativeFileUrl",
          "fileUrl",
        ]);

        return (
          <article
            key={unitId || `unit-${index}`}
            className="rounded-[1.35rem] border border-slate-200 bg-[#F8FAFC] p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="text-sm font-black text-[#071527]">{title}</h4>
                <p className="mt-1 text-xs font-semibold text-slate-500">
                  {unitId ? `#${unitId.slice(0, 8)}` : "Unit ID unavailable"}
                </p>
              </div>
              <StatusBadge status={status} />
            </div>

            {(imageUrl || fileUrl) && (
              <div className="mt-3 grid gap-2">
                {imageUrl && (
                  <a
                    href={imageUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-xl bg-white px-3 py-2 text-xs font-black text-[#122B4E]"
                  >
                    View current image
                  </a>
                )}
                {fileUrl && (
                  <a
                    href={fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-xl bg-white px-3 py-2 text-xs font-black text-[#122B4E]"
                  >
                    View current file
                  </a>
                )}
              </div>
            )}

            <div className="mt-3 grid grid-cols-2 gap-2">
              <UploadLabel
                label="Image"
                icon={<UploadCloud className="h-4 w-4" />}
                accept="image/*"
                disabled={pending || !unitId}
                onFile={(file) => onUpload(unitId, "IMAGE", file)}
              />
              <UploadLabel
                label="File"
                icon={<FileText className="h-4 w-4" />}
                accept="image/*,application/pdf"
                disabled={pending || !unitId}
                onFile={(file) => onUpload(unitId, "FILE", file)}
              />
            </div>
          </article>
        );
      })}
    </div>
  );
}

function UploadLabel({
  label,
  icon,
  accept,
  disabled,
  onFile,
}: {
  label: string;
  icon: ReactNode;
  accept: string;
  disabled: boolean;
  onFile: (file: File) => void;
}) {
  return (
    <label
      className={`flex h-10 items-center justify-center gap-2 rounded-xl bg-[#122B4E] px-3 text-xs font-black text-white ${
        disabled ? "pointer-events-none opacity-50" : "cursor-pointer"
      }`}
    >
      {icon}
      {label}
      <input
        type="file"
        accept={accept}
        disabled={disabled}
        className="hidden"
        onClick={(event: MouseEvent<HTMLInputElement>) => {
          event.currentTarget.value = "";
        }}
        onChange={(event: ChangeEvent<HTMLInputElement>) => {
          const file = event.target.files?.[0];
          if (file) onFile(file);
        }}
      />
    </label>
  );
}

function StatCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: number;
  icon: ReactNode;
  tone: "orange" | "blue" | "green" | "navy";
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
    <div className="rounded-[1.75rem] border border-white/80 bg-white/85 p-5 shadow-sm backdrop-blur-xl">
      <div
        className={`flex h-11 w-11 items-center justify-center rounded-2xl ${toneClass}`}
      >
        {icon}
      </div>
      <p className="mt-4 text-xs font-black uppercase tracking-[0.18em] text-slate-400">
        {label}
      </p>
      <p className="mt-2 text-3xl font-black text-[#071527]">{value}</p>
    </div>
  );
}

function ProgressCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: ReactNode;
}) {
  return (
    <div className="rounded-[1.25rem] bg-[#F8FAFC] p-4">
      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#122B4E] text-white">
        {icon}
      </div>
      <p className="mt-3 text-xs font-black uppercase tracking-[0.16em] text-slate-400">
        {label}
      </p>
      <p className="mt-1 text-sm font-black text-[#122B4E]">{value}</p>
    </div>
  );
}

function SummaryInfo({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white/80 px-4 py-3">
      <p className="text-xs font-black uppercase tracking-[0.14em] text-slate-400">
        {label}
      </p>
      <p className="mt-1 text-sm font-bold leading-6 text-[#122B4E]">
        {value || "—"}
      </p>
    </div>
  );
}

function SmallInfo({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-[#F8FAFC] px-3 py-2.5">
      <p className="text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">
        {label}
      </p>
      <p className="mt-1 line-clamp-1 text-sm font-black text-[#122B4E]">
        {value || "—"}
      </p>
    </div>
  );
}

function FilterButton({
  active,
  compact = false,
  onClick,
  children,
}: {
  active: boolean;
  compact?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-2xl border px-4 font-black transition ${
        compact ? "h-9 text-xs" : "h-12 text-sm"
      } ${
        active
          ? "border-[#122B4E] bg-[#122B4E] text-white"
          : "border-slate-200 bg-white text-[#122B4E] hover:border-[#F5A623]"
      }`}
    >
      {children}
    </button>
  );
}

function KindBadge({
  kind,
  onDark = false,
}: {
  kind: BookingKind;
  onDark?: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-black ${
        onDark
          ? "bg-white/15 text-white backdrop-blur-md"
          : "bg-[#122B4E]/10 text-[#122B4E]"
      }`}
    >
      {kind === "EXHIBITION" ? (
        <Tent className="h-3.5 w-3.5" />
      ) : (
        <RadioTower className="h-3.5 w-3.5" />
      )}
      {kind === "EXHIBITION" ? "Exhibition" : "Advertising"}
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  const normalized = normalizeStatus(status);
  const className = ["APPROVED", "COMPLETED", "INSTALLED"].includes(normalized)
    ? "bg-emerald-500/10 text-emerald-700"
    : ["REJECTED", "CANCELLED"].includes(normalized)
      ? "bg-red-500/10 text-red-600"
      : normalized.includes("PARTIALLY")
        ? "bg-orange-500/10 text-orange-700"
        : "bg-[#F5A623]/15 text-[#122B4E]";

  return (
    <span
      className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-black ${className}`}
    >
      {formatEnumLabel(status)}
    </span>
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
    <div className="flex min-h-80 items-center justify-center rounded-[1.75rem] border border-dashed border-slate-200 bg-white px-6 text-center">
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

function PageBackground() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#F7F9FD_0%,#EEF3FA_46%,#F8FAFD_100%)]" />
      <div className="absolute -left-40 -top-24 h-[560px] w-[560px] rounded-full bg-[#F5A623]/20 blur-[110px]" />
      <div className="absolute -right-48 top-0 h-[680px] w-[680px] rounded-full bg-[#2D4F7F]/18 blur-[120px]" />
      <div className="absolute bottom-[-300px] left-[25%] h-[700px] w-[700px] rounded-full bg-[#122B4E]/12 blur-[130px]" />
    </div>
  );
}

function normalizeAdsBooking(booking: BookingRequest): UnifiedBooking {
  const record = toRecord(booking) ?? {};
  const rawItems = firstArray(record.items);
  const bookingStatus = normalizeStatus(pickString(record, ["status"]));
  const items =
    rawItems.length > 0
      ? rawItems.map((item, index) =>
          normalizeAdsItem(item, index, bookingStatus),
        )
      : [normalizeAdsItem(record, 0, bookingStatus)];

  return {
    id: pickString(record, ["id"]) || `ads-${Math.random()}`,
    kind: "ADS",
    status: bookingStatus,
    createdAt: pickString(record, ["createdAt"]),
    customerCompany: pickString(record, ["customerCompany"]),
    customerCompanyScope: pickString(record, ["customerCompanyScope"]),
    customerSector: pickString(record, ["customerSector"]),
    customerNotes: pickString(record, ["customerNotes"]),
    adminNotes: pickString(record, ["adminNotes"]),
    startDate: pickString(record, ["startDate"]),
    endDate: pickString(record, ["endDate"]),
    items,
    raw: booking,
  };
}

function normalizeAdsItem(
  itemValue: unknown,
  index: number,
  fallbackStatus: string,
): UnifiedItem {
  const item = toRecord(itemValue) ?? {};
  const itemType = pickString(item, ["itemType", "type"]) || "BILLBOARD";
  const billboard = toRecord(item.billboard);
  const roadPackage = toRecord(item.roadPackage);
  const offer = toRecord(item.offer);
  const source = billboard || roadPackage || offer || item;
  const company = toRecord(source.company);

  const title =
    pickString(source, ["title", "name"]) ||
    pickString(item, ["billboardId", "roadPackageId", "offerId"]) ||
    `Advertising item ${index + 1}`;

  return {
    id: pickString(item, ["id"]) || `ads-item-${index}`,
    title,
    subtitle: pickString(company, ["name"]),
    status: normalizeStatus(pickString(item, ["status"]) || fallbackStatus),
    itemType,
    location:
      [
        pickString(source, ["city"]),
        pickString(source, ["province"]),
        pickString(source, ["country"]),
      ]
        .filter(Boolean)
        .join(", ") || null,
    imageUrl: getBestImage(item) || getBestImage(source),
    startDate: pickString(item, ["startDate"]),
    endDate: pickString(item, ["endDate"]),
    partnerNotes: pickString(item, ["partnerNotes"]),
    rejectionReason: pickString(item, ["rejectionReason"]),
    meta: [
      { label: "Type", value: formatEnumLabel(itemType) },
      {
        label: "Dates",
        value: `${formatDate(pickString(item, ["startDate"]))} → ${formatDate(
          pickString(item, ["endDate"]),
        )}`,
      },
    ],
  };
}

function normalizeExhibitionBooking(
  booking: ExhibitionBooking,
): UnifiedBooking {
  const items = booking.items ?? [];
  const firstExhibition =
    booking.exhibition ||
    items.find((item) => item.exhibition || item.bookingRequest?.exhibition)
      ?.exhibition ||
    items.find((item) => item.bookingRequest?.exhibition)?.bookingRequest
      ?.exhibition ||
    null;

  return {
    id: booking.id,
    kind: "EXHIBITION",
    status: normalizeStatus(booking.status),
    createdAt: booking.createdAt,
    customerCompany: booking.customerCompany,
    customerCompanyScope: booking.customerCompanyScope,
    customerSector: booking.customerSector,
    customerNotes: booking.customerNotes,
    adminNotes: null,
    startDate: firstExhibition?.startsAt,
    endDate: firstExhibition?.endsAt,
    items:
      items.length > 0
        ? items.map((item) => normalizeExhibitionItem(item, firstExhibition))
        : [
            {
              id: booking.id,
              title: firstExhibition?.title || "Exhibition booking",
              subtitle: "Booth booking request",
              status: normalizeStatus(booking.status),
              itemType: "EXHIBITION",
              location:
                [
                  firstExhibition?.venueName,
                  firstExhibition?.city,
                  firstExhibition?.province,
                ]
                  .filter(Boolean)
                  .join(", ") || null,
              imageUrl:
                firstExhibition?.mapImageUrl || firstExhibition?.heroImageUrl,
              startDate: firstExhibition?.startsAt,
              endDate: firstExhibition?.endsAt,
              meta: [],
            },
          ],
    raw: booking,
  };
}

function normalizeExhibitionItem(
  item: ExhibitionBookingItem,
  fallbackExhibition: ExhibitionBooking["exhibition"],
): UnifiedItem {
  const exhibition =
    item.exhibition || item.bookingRequest?.exhibition || fallbackExhibition;
  const booth = item.booth;

  return {
    id: item.id,
    title: `${booth?.code || "Booth"} — ${booth?.title || "Exhibition booth"}`,
    subtitle: exhibition?.title || "Exhibition",
    status: normalizeStatus(item.status),
    itemType: "EXHIBITION_BOOTH",
    location:
      [exhibition?.venueName, exhibition?.city, exhibition?.province]
        .filter(Boolean)
        .join(", ") || null,
    imageUrl: exhibition?.mapImageUrl || exhibition?.heroImageUrl,
    startDate: exhibition?.startsAt,
    endDate: exhibition?.endsAt,
    partnerNotes: item.partnerNotes,
    rejectionReason: null,
    exhibitionItem: item,
    meta: [
      { label: "Area", value: booth?.area || "—" },
      { label: "Sector", value: booth?.sector?.title || "No sector" },
      {
        label: "Setup",
        value:
          item.setupOptionTitleSnapshot ||
          item.setupOption?.title ||
          "Standard setup",
      },
      {
        label: "Dates",
        value: `${formatDate(exhibition?.startsAt)} → ${formatDate(
          exhibition?.endsAt,
        )}`,
      },
    ],
  };
}

function getInstallationUnits(state: AnyRecord | null): InstallationUnit[] {
  if (!state) return [];

  const direct = firstArray(
    state.installationUnits,
    state.units,
    toRecord(state.booking)?.installationUnits,
    toRecord(state.bookingRequest)?.installationUnits,
  ) as InstallationUnit[];

  const items = firstArray(state.items, state.bookingItems);
  const nested = items.flatMap((itemValue) => {
    const item = toRecord(itemValue);
    if (!item) return [];

    const arrays = firstArray(item.installationUnits, item.units);
    if (arrays.length > 0) return arrays as InstallationUnit[];

    const single = toRecord(item.installationUnit);
    return single ? [single as InstallationUnit] : [];
  });

  const seen = new Set<string>();

  return [...direct, ...nested].filter((unit, index) => {
    const id = String(unit.id || `unit-${index}`);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

function getBestImage(record: AnyRecord) {
  const direct = pickString(record, [
    "imageUrl",
    "coverImageUrl",
    "mainImageUrl",
    "thumbnailUrl",
    "creativeImageUrl",
  ]);
  if (direct) return direct;

  const mainImage = record.mainImage;
  if (typeof mainImage === "string") return mainImage;
  const mainImageRecord = toRecord(mainImage);
  const mainImageUrl = pickString(mainImageRecord, ["url"]);
  if (mainImageUrl) return mainImageUrl;

  const media = firstArray(record.media);
  for (const mediaValue of media) {
    const mediaRecord = toRecord(mediaValue);
    const url = pickString(mediaRecord, ["url"]);
    if (url) return url;
  }

  return null;
}

function canCancelBooking(status?: string | null) {
  return [
    "PENDING",
    "NEW",
    "CONTACTED",
    "PENDING_REVIEW",
    "PARTIALLY_APPROVED",
    "PARTIALLY_REJECTED",
  ].includes(normalizeStatus(status));
}

function isOpenStatus(status?: string | null) {
  return canCancelBooking(status);
}

function normalizeStatus(status?: string | null) {
  return String(status || "PENDING_REVIEW").toUpperCase();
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

function toTimestamp(value?: string | null) {
  if (!value) return 0;
  const timestamp = new Date(value).getTime();
  return Number.isFinite(timestamp) ? timestamp : 0;
}

function toRecord(value: unknown): AnyRecord | null {
  if (!value || typeof value !== "object") return null;
  return value as AnyRecord;
}

function pickString(
  source: AnyRecord | null | undefined,
  keys: string[],
): string | null {
  if (!source) return null;

  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string" && value.trim()) return value;
  }

  return null;
}

function firstArray(...values: unknown[]): unknown[] {
  for (const value of values) {
    if (Array.isArray(value)) return value;
  }
  return [];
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
