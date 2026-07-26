"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  CalendarCheck,
  CheckCircle2,
  Clock3,
  Eye,
  FileStack,
  Loader2,
  MapPin,
  Megaphone,
  PackageCheck,
  RefreshCw,
  Search,
  Tag,
  Tent,
  UserRound,
  Users,
  X,
  XCircle,
} from "lucide-react";

import { DashboardShell } from "@/components/layout/DashboardShell";
import { GlassCard } from "@/components/ui/GlassCard";
import { StatCard } from "@/components/ui/StatCard";

import type { BookingItem, BookingRequest } from "@/types/booking";
import type {
  ExhibitionBooking,
  ExhibitionBookingItem,
} from "@/types/exhibition-booking";

import { useAdminBookingRequestsQuery } from "@/features/bookings/admin-bookings.hooks";
import { useAdminExhibitionBookingsQuery } from "@/features/exhibitions/exhibition-bookings.hooks";
import { SelectField } from "@/components/ui/SelectField";

type SourceFilter = "ALL" | "ADVERTISING" | "EXHIBITION";

type StatusFilter =
  | "ALL"
  | "PENDING_REVIEW"
  | "PARTIALLY_APPROVED"
  | "PARTIALLY_REJECTED"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED";

type UnifiedBookingSource = "ADVERTISING" | "EXHIBITION";

type AdvertisingBooking = BookingRequest & {
  items?: BookingItem[];
  _count?: {
    items?: number;
  };
};

type ExhibitionBookingLike = ExhibitionBooking & {
  id: string;
  status?: string | null;
  customerCompany?: string | null;
  customerCompanyScope?: string | null;
  customerSector?: string | null;
  customerNotes?: string | null;
  adminNotes?: string | null;
  partnerNotes?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  items?: ExhibitionBookingItem[];
  _count?: {
    items?: number;
  };
  customer?: {
    fullName?: string | null;
    email?: string | null;
  } | null;
};

type UnifiedBooking = {
  id: string;
  source: UnifiedBookingSource;
  status: string;
  customerName: string;
  customerEmail: string;
  customerCompany: string;
  customerCompanyScope: string;
  customerSector: string;
  customerNotes: string;
  adminNotes: string;
  partnerNotes: string;
  createdAt?: string | null;
  updatedAt?: string | null;
  itemsCount: number;
  searchableText: string;
  original: AdvertisingBooking | ExhibitionBookingLike;
};

const sourceFilters: SourceFilter[] = ["ALL", "ADVERTISING", "EXHIBITION"];

const statusFilters: StatusFilter[] = [
  "ALL",
  "PENDING_REVIEW",
  "PARTIALLY_APPROVED",
  "PARTIALLY_REJECTED",
  "APPROVED",
  "REJECTED",
  "CANCELLED",
];

export default function SuperAdminBookingsPage() {
  const [page] = useState(1);
  const [search, setSearch] = useState("");
  const [source, setSource] = useState<SourceFilter>("ALL");
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [detailsBooking, setDetailsBooking] = useState<UnifiedBooking | null>(
    null,
  );

  const advertisingQuery = useAdminBookingRequestsQuery({
    page,
    limit: 50,
  });

  const exhibitionsQuery = useAdminExhibitionBookingsQuery({
    page,
    limit: 50,
  });

  const advertisingBookings = (advertisingQuery.data?.data ??
    []) as AdvertisingBooking[];

  const exhibitionBookings = (exhibitionsQuery.data?.data ??
    []) as ExhibitionBookingLike[];

  const unifiedBookings = useMemo(() => {
    const advertising = advertisingBookings.map(normalizeAdvertisingBooking);
    const exhibitions = exhibitionBookings.map(normalizeExhibitionBooking);

    return [...advertising, ...exhibitions].sort((a, b) => {
      return getTime(b.createdAt) - getTime(a.createdAt);
    });
  }, [advertisingBookings, exhibitionBookings]);

  const filteredBookings = useMemo(() => {
    const value = search.trim().toLowerCase();

    return unifiedBookings.filter((booking) => {
      const matchesSource = source === "ALL" || booking.source === source;

      const matchesStatus =
        status === "ALL" ||
        normalizeStatus(booking.status) === normalizeStatus(status);

      const matchesSearch =
        !value || booking.searchableText.toLowerCase().includes(value);

      return matchesSource && matchesStatus && matchesSearch;
    });
  }, [search, source, status, unifiedBookings]);

  const counts = useMemo(() => {
    const totalItems = unifiedBookings.reduce(
      (sum, booking) => sum + booking.itemsCount,
      0,
    );

    return {
      total: unifiedBookings.length,
      advertising: unifiedBookings.filter(
        (booking) => booking.source === "ADVERTISING",
      ).length,
      exhibitions: unifiedBookings.filter(
        (booking) => booking.source === "EXHIBITION",
      ).length,
      pending: unifiedBookings.filter((booking) =>
        isPendingStatus(booking.status),
      ).length,
      partial: unifiedBookings.filter((booking) =>
        ["PARTIALLY_APPROVED", "PARTIALLY_REJECTED"].includes(
          normalizeStatus(booking.status),
        ),
      ).length,
      approved: unifiedBookings.filter(
        (booking) => normalizeStatus(booking.status) === "APPROVED",
      ).length,
      rejected: unifiedBookings.filter((booking) =>
        ["REJECTED", "CANCELLED"].includes(normalizeStatus(booking.status)),
      ).length,
      totalItems,
      withNotes: unifiedBookings.filter(
        (booking) =>
          booking.customerNotes || booking.adminNotes || booking.partnerNotes,
      ).length,
    };
  }, [unifiedBookings]);

  const isLoading = advertisingQuery.isLoading || exhibitionsQuery.isLoading;
  const isError = advertisingQuery.isError || exhibitionsQuery.isError;
  const isFetching = advertisingQuery.isFetching || exhibitionsQuery.isFetching;

  function handleRefresh() {
    void advertisingQuery.refetch();
    void exhibitionsQuery.refetch();
  }

  return (
    <DashboardShell
      variant="super-admin"
      title="Booking Requests"
      description="Monitor advertising bookings and exhibition booth bookings from one place."
    >
      <AdminUnifiedBookingDetailsModal
        booking={detailsBooking}
        onClose={() => setDetailsBooking(null)}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        <StatCard
          title="Total Requests"
          value={String(counts.total)}
          description="All booking types"
          icon={CalendarCheck}
          tone="navy"
        />

        <StatCard
          title="Pending Review"
          value={String(counts.pending)}
          description="Waiting decisions"
          icon={Clock3}
          tone="orange"
        />

        <StatCard
          title="Partial"
          value={String(counts.partial)}
          description="Mixed decisions"
          icon={FileStack}
          tone="blue"
        />

        <StatCard
          title="Approved"
          value={String(counts.approved)}
          description="Fully accepted"
          icon={CheckCircle2}
          tone="green"
        />

        <StatCard
          title="Closed"
          value={String(counts.rejected)}
          description="Rejected or cancelled"
          icon={XCircle}
          tone="blue"
        />

        <StatCard
          title="Items"
          value={String(counts.totalItems)}
          description="Across requests"
          icon={PackageCheck}
          tone="navy"
        />
      </div>

      <GlassCard className="mt-5">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
          <div className="max-w-3xl">
            <p className="text-xs font-extrabold uppercase tracking-[0.24em] text-[#F5A623]">
              Booking Monitoring
            </p>

            <h2 className="mt-2 text-xl font-black tracking-tight text-[#071527] sm:text-2xl">
              Unified booking requests
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Super Admin can monitor billboard, package, offer, and exhibition
              booth bookings. Partner companies still handle item-level approval
              where needed.
            </p>
          </div>

          <div className="grid gap-2 sm:grid-cols-3 xl:min-w-[420px]">
            <SmallMetric
              label="Advertising"
              value={String(counts.advertising)}
              tone="navy"
            />

            <SmallMetric
              label="Exhibitions"
              value={String(counts.exhibitions)}
              tone="orange"
            />

            <SmallMetric
              label="With notes"
              value={String(counts.withNotes)}
              tone="blue"
            />
          </div>
        </div>

        <div className="mt-5 grid gap-3 xl:grid-cols-[minmax(0,1fr)_auto]">
          <div className="flex h-12 min-w-0 items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 shadow-sm transition focus-within:border-[#F5A623] focus-within:ring-4 focus-within:ring-[#F5A623]/10">
            <Search className="h-5 w-5 shrink-0 text-slate-400" />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search customer, company, item, exhibition, billboard, offer..."
              className="w-full min-w-0 bg-transparent text-sm font-semibold text-[#071527] outline-none placeholder:text-slate-400"
            />

            {search.trim() && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="shrink-0 rounded-xl bg-[#F4F7FB] px-3 py-1.5 text-xs font-black text-[#122B4E] transition hover:bg-slate-200"
              >
                Clear
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isFetching}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-black text-[#122B4E] transition hover:border-[#F5A623] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isFetching ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            Refresh
          </button>
        </div>

        <div className="mt-4 rounded-[1.75rem] border border-slate-200 bg-white p-4 shadow-sm">
          <div className="grid gap-4 lg:grid-cols-2">
            <SelectField
              label="Source"
              value={source}
              onChange={(value) => setSource(value as SourceFilter)}
              options={sourceFilters.map((item) => ({
                label: `${formatEnumLabel(item)} (${getSourceCount(item, counts)})`,
                value: item,
                description:
                  item === "ALL"
                    ? "Show all booking sources"
                    : item === "ADVERTISING"
                      ? "Advertising bookings"
                      : "Exhibition bookings",
              }))}
            />

            <SelectField
              label="Status"
              value={status}
              onChange={(value) => setStatus(value as StatusFilter)}
              options={statusFilters.map((item) => ({
                label: `${formatEnumLabel(item)} (${getStatusCount(
                  item,
                  unifiedBookings,
                )})`,
                value: item,
                description: getStatusDescription(item),
              }))}
            />
          </div>
        </div>

        <div className="mt-5 overflow-hidden rounded-[1.75rem] border border-slate-200 bg-white">
          {isLoading && (
            <CenteredState
              icon={<Loader2 className="h-5 w-5 animate-spin" />}
              title="Loading booking requests..."
              description="Please wait while we prepare advertising and exhibition bookings."
            />
          )}

          {isError && (
            <CenteredState
              icon={<XCircle className="h-7 w-7" />}
              title="Could not load booking requests"
              description="Make sure the backend is running and your Super Admin token is valid."
            />
          )}

          {!isLoading && !isError && filteredBookings.length === 0 && (
            <CenteredState
              icon={<CalendarCheck className="h-7 w-7" />}
              title="No booking requests found"
              description="Try another source, status, or search value."
            />
          )}

          {!isLoading && !isError && filteredBookings.length > 0 && (
            <>
              <div className="hidden lg:block">
                <UnifiedBookingsTable
                  bookings={filteredBookings}
                  onView={(booking) => setDetailsBooking(booking)}
                />
              </div>

              <div className="grid gap-3 p-3 lg:hidden">
                {filteredBookings.map((booking) => (
                  <UnifiedBookingMobileCard
                    key={`${booking.source}-${booking.id}`}
                    booking={booking}
                    onView={() => setDetailsBooking(booking)}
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

function UnifiedBookingsTable({
  bookings,
  onView,
}: {
  bookings: UnifiedBooking[];
  onView: (booking: UnifiedBooking) => void;
}) {
  return (
    <table className="w-full table-fixed text-left">
      <colgroup>
        <col className="w-[22%]" />
        <col className="w-[16%]" />
        <col className="w-[22%]" />
        <col className="w-[14%]" />
        <col className="w-[13%]" />
        <col className="w-[8%]" />
        <col className="w-[5%]" />
      </colgroup>

      <thead>
        <tr className="border-b border-slate-100 bg-[#F7F8FA]/90">
          <TableHead>Customer</TableHead>
          <TableHead>Source</TableHead>
          <TableHead>Items</TableHead>
          <TableHead>Decisions</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Created</TableHead>
          <TableHead align="right">View</TableHead>
        </tr>
      </thead>

      <tbody>
        {bookings.map((booking) => (
          <UnifiedBookingTableRow
            key={`${booking.source}-${booking.id}`}
            booking={booking}
            onView={() => onView(booking)}
          />
        ))}
      </tbody>
    </table>
  );
}

function UnifiedBookingTableRow({
  booking,
  onView,
}: {
  booking: UnifiedBooking;
  onView: () => void;
}) {
  const decisions = getUnifiedDecisionsSummary(booking);
  const previewItems = getUnifiedItemTitles(booking).slice(0, 2);

  return (
    <tr className="border-b border-slate-100 transition hover:bg-[#F8FAFC] last:border-b-0">
      <td className="px-4 py-4 align-middle">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#122B4E] text-sm font-black text-white shadow-sm">
            {getInitial(booking.customerCompany || booking.customerName)}
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-black text-[#071527]">
              {booking.customerCompany || booking.customerName}
            </p>

            <p className="mt-1 truncate text-xs font-semibold text-slate-500">
              {booking.customerEmail}
            </p>
          </div>
        </div>
      </td>

      <td className="px-4 py-4 align-middle">
        <SourceBadge source={booking.source} />

        <p className="mt-2 truncate text-xs font-semibold text-slate-500">
          ID: {booking.id.slice(0, 8)}
        </p>
      </td>

      <td className="px-4 py-4 align-middle">
        <p className="truncate text-sm font-black text-[#071527]">
          {booking.itemsCount} item{booking.itemsCount === 1 ? "" : "s"}
        </p>

        <p className="mt-1 truncate text-xs font-semibold text-slate-500">
          {previewItems.join(", ") || "No item details"}
        </p>
      </td>

      <td className="px-4 py-4 align-middle">
        <div className="flex flex-wrap gap-1">
          <DecisionPill label="P" value={decisions.pending} />
          <DecisionPill label="A" value={decisions.approved} tone="green" />
          <DecisionPill label="R" value={decisions.rejected} tone="red" />
        </div>
      </td>

      <td className="px-4 py-4 align-middle">
        <BookingStatusBadge status={booking.status} />
      </td>

      <td className="px-4 py-4 align-middle">
        <p className="truncate text-sm font-bold text-[#122B4E]">
          {formatDate(booking.createdAt)}
        </p>
      </td>

      <td className="px-4 py-4 align-middle">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onView}
            className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-white text-[#122B4E] transition hover:-translate-y-0.5 hover:border-[#F5A623] hover:shadow-sm"
            aria-label="View booking details"
          >
            <Eye className="h-4 w-4" />
          </button>
        </div>
      </td>
    </tr>
  );
}

function UnifiedBookingMobileCard({
  booking,
  onView,
}: {
  booking: UnifiedBooking;
  onView: () => void;
}) {
  const decisions = getUnifiedDecisionsSummary(booking);

  return (
    <article className="rounded-[1.5rem] border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <SourceBadge source={booking.source} />

          <h3 className="mt-2 truncate text-lg font-black text-[#071527]">
            {booking.customerCompany || booking.customerName}
          </h3>

          <p className="mt-1 truncate text-xs font-semibold text-slate-500">
            {booking.customerEmail}
          </p>
        </div>

        <BookingStatusBadge status={booking.status} />
      </div>

      <div className="mt-4 grid gap-3 rounded-2xl bg-[#F8FAFC] p-3 sm:grid-cols-2">
        <InfoBlock
          label="Items"
          value={`${booking.itemsCount} item${
            booking.itemsCount === 1 ? "" : "s"
          }`}
        />

        <InfoBlock label="Created" value={formatDate(booking.createdAt)} />

        <InfoBlock
          label="Decisions"
          value={`${decisions.pending} pending · ${decisions.approved} approved · ${decisions.rejected} rejected`}
        />

        <InfoBlock
          label="Company scope"
          value={formatEnumLabel(booking.customerCompanyScope)}
        />
      </div>

      <button
        type="button"
        onClick={onView}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-[#122B4E] transition hover:border-[#F5A623]"
      >
        <Eye className="h-4 w-4" />
        View details
      </button>
    </article>
  );
}

function AdminUnifiedBookingDetailsModal({
  booking,
  onClose,
}: {
  booking: UnifiedBooking | null;
  onClose: () => void;
}) {
  if (!booking) return null;

  const decisions = getUnifiedDecisionsSummary(booking);
  const itemTitles = getUnifiedItemTitles(booking);

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center px-4 py-6">
      <button
        type="button"
        aria-label="Close details"
        onClick={onClose}
        className="absolute inset-0 bg-[#071527]/60 backdrop-blur-md"
      />

      <div className="relative z-10 flex max-h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-[2rem] border border-white/80 bg-[#F7F8FA] shadow-2xl shadow-[#071527]/25">
        <header className="shrink-0 border-b border-slate-200 bg-white px-5 py-5 sm:px-6">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-black uppercase tracking-[0.22em] text-[#F5A623]">
                  Booking request details
                </p>

                <SourceBadge source={booking.source} />
                <BookingStatusBadge status={booking.status} />
              </div>

              <h2 className="mt-2 truncate text-2xl font-black text-[#071527]">
                {booking.customerCompany || booking.customerName}
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Super Admin monitoring view. Partner companies handle approvals
                where the workflow requires it.
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F4F7FB] text-[#122B4E] transition hover:bg-red-50 hover:text-red-500"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        <div className="sela-scrollbar min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
          <div className="grid gap-4 md:grid-cols-4">
            <InfoRow label="Status" value={formatEnumLabel(booking.status)} />
            <InfoRow
              label="Items"
              value={`${booking.itemsCount} item${
                booking.itemsCount === 1 ? "" : "s"
              }`}
            />
            <InfoRow label="Pending" value={String(decisions.pending)} />
            <InfoRow label="Approved" value={String(decisions.approved)} />
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-4">
            <InfoRow label="Rejected" value={String(decisions.rejected)} />
            <InfoRow label="Created" value={formatDate(booking.createdAt)} />
            <InfoRow label="Updated" value={formatDate(booking.updatedAt)} />
            <InfoRow label="Request ID" value={booking.id.slice(0, 8)} />
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <InfoRow label="Customer" value={booking.customerName} />
            <InfoRow label="Customer Email" value={booking.customerEmail} />
            <InfoRow label="Customer Company" value={booking.customerCompany} />
            <InfoRow
              label="Customer Sector"
              value={formatEnumLabel(booking.customerSector)}
            />
            <InfoRow
              label="Company Scope"
              value={formatEnumLabel(booking.customerCompanyScope)}
            />
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <LongInfo
              label="Customer Notes"
              value={booking.customerNotes || "—"}
            />

            <LongInfo label="Admin Notes" value={booking.adminNotes || "—"} />

            <LongInfo
              label="Partner Notes"
              value={booking.partnerNotes || "—"}
            />
          </div>

          <div className="mt-6 rounded-[1.5rem] border border-slate-200 bg-white p-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h3 className="text-lg font-black text-[#071527]">
                  Booking items
                </h3>

                <p className="mt-1 text-sm leading-6 text-slate-500">
                  {booking.source === "EXHIBITION"
                    ? "Exhibition booth requests inside this booking."
                    : "Advertising items inside this booking request."}
                </p>
              </div>

              <div className="rounded-2xl bg-[#122B4E]/8 px-4 py-2 text-xs font-black text-[#122B4E]">
                {booking.itemsCount} item{booking.itemsCount === 1 ? "" : "s"}
              </div>
            </div>

            <div className="mt-4 grid gap-3">
              {booking.source === "EXHIBITION" ? (
                <ExhibitionItemsList
                  booking={booking.original as ExhibitionBookingLike}
                />
              ) : (
                <AdvertisingItemsList
                  booking={booking.original as AdvertisingBooking}
                />
              )}

              {itemTitles.length === 0 && (
                <div className="rounded-[1.5rem] border border-dashed border-slate-200 bg-[#F8FAFC] p-8 text-center">
                  <PackageCheck className="mx-auto h-9 w-9 text-[#F5A623]" />

                  <p className="mt-3 font-black text-[#071527]">
                    No booking items returned
                  </p>

                  <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                    The API response did not include the items relation for this
                    booking request.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        <footer className="shrink-0 border-t border-slate-200 bg-white px-5 py-4 sm:px-6">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl bg-[#122B4E] px-5 py-3 text-sm font-black text-white transition hover:bg-[#0d213d]"
            >
              Close
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}

function AdvertisingItemsList({ booking }: { booking: AdvertisingBooking }) {
  const items = getAdvertisingItems(booking);

  if (items.length === 0) return null;

  return (
    <>
      {items.map((item, index) => (
        <AdvertisingItemCard
          key={item.id || `${item.itemType}-${index}`}
          item={item}
          index={index}
        />
      ))}
    </>
  );
}

function ExhibitionItemsList({ booking }: { booking: ExhibitionBookingLike }) {
  const items = getExhibitionItems(booking);

  if (items.length === 0) return null;

  return (
    <>
      {items.map((item, index) => (
        <ExhibitionItemCard
          key={item.id || `exhibition-item-${index}`}
          item={item}
          index={index}
        />
      ))}
    </>
  );
}

function AdvertisingItemCard({
  item,
  index,
}: {
  item: BookingItem;
  index: number;
}) {
  return (
    <article className="rounded-[1.5rem] border border-slate-200 bg-[#F8FAFC] p-4">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F5A623]/15 text-[#122B4E]">
            {getAdvertisingItemIcon(item)}
          </div>

          <div className="min-w-0">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-[#F5A623]">
              Item #{index + 1} · {formatEnumLabel(item.itemType)}
            </p>

            <h4 className="mt-1 truncate font-black text-[#071527]">
              {getAdvertisingItemTitle(item)}
            </h4>

            <p className="mt-1 truncate text-sm font-semibold text-slate-500">
              {item.company?.name || "No company"} ·{" "}
              {formatDate(item.startDate)} → {formatDate(item.endDate)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ItemStatusBadge status={item.status || "PENDING"} />

          {item.priceSnapshot && (
            <span className="rounded-full bg-[#122B4E]/5 px-3 py-1 text-xs font-black text-[#122B4E]">
              {item.priceSnapshot} {item.currency || ""}
            </span>
          )}
        </div>
      </div>

      {(item.partnerNotes || item.rejectionReason) && (
        <div className="mt-4 rounded-2xl bg-white p-3">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-400">
            Partner notes
          </p>

          <p className="mt-1 text-sm font-semibold leading-6 text-[#122B4E]">
            {item.partnerNotes || item.rejectionReason}
          </p>
        </div>
      )}
    </article>
  );
}

function ExhibitionItemCard({
  item,
  index,
}: {
  item: ExhibitionBookingItem;
  index: number;
}) {
  const itemLike = item as ExhibitionBookingItem & {
    booth?: {
      code?: string | null;
      title?: string | null;
      area?: string | null;
      price?: string | number | null;
      currency?: string | null;
      sector?: {
        title?: string | null;
      } | null;
    } | null;
    exhibition?: {
      title?: string | null;
      venueName?: string | null;
      city?: string | null;
      province?: string | null;
    } | null;
    status?: string | null;
    partnerNotes?: string | null;
    rejectionReason?: string | null;
  };

  return (
    <article className="rounded-[1.5rem] border border-slate-200 bg-[#F8FAFC] p-4">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#122B4E] text-white">
            <Tent className="h-5 w-5" />
          </div>

          <div className="min-w-0">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-[#F5A623]">
              Booth #{index + 1} · Exhibition
            </p>

            <h4 className="mt-1 truncate font-black text-[#071527]">
              {itemLike.booth?.code || "Booth"} —{" "}
              {itemLike.booth?.title || "Untitled booth"}
            </h4>

            <p className="mt-1 truncate text-sm font-semibold text-slate-500">
              {itemLike.exhibition?.title || "Exhibition"} ·{" "}
              {itemLike.booth?.sector?.title || "No sector"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ItemStatusBadge status={itemLike.status || "PENDING"} />

          <span className="rounded-full bg-[#122B4E]/5 px-3 py-1 text-xs font-black text-[#122B4E]">
            {itemLike.booth?.price ?? 0} {itemLike.booth?.currency || "USD"}
          </span>

          {itemLike.booth?.area && (
            <span className="rounded-full bg-[#F5A623]/15 px-3 py-1 text-xs font-black text-[#122B4E]">
              {itemLike.booth.area}
            </span>
          )}
        </div>
      </div>

      {(itemLike.partnerNotes || itemLike.rejectionReason) && (
        <div className="mt-4 rounded-2xl bg-white p-3">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-400">
            Partner notes
          </p>

          <p className="mt-1 text-sm font-semibold leading-6 text-[#122B4E]">
            {itemLike.partnerNotes || itemLike.rejectionReason}
          </p>
        </div>
      )}
    </article>
  );
}

/* UI helpers */

function SmallMetric({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "navy" | "orange" | "blue";
}) {
  const className =
    tone === "orange"
      ? "bg-[#F5A623]/15 text-[#122B4E]"
      : tone === "blue"
        ? "bg-[#2D4F7F]/10 text-[#2D4F7F]"
        : "bg-[#122B4E] text-white";

  return (
    <div className={`rounded-2xl px-4 py-3 shadow-sm ${className}`}>
      <p className="text-xs font-black uppercase tracking-[0.14em] opacity-75">
        {label}
      </p>

      <p className="mt-1 text-xl font-black">{value}</p>
    </div>
  );
}

function TableHead({
  children,
  align = "left",
}: {
  children: React.ReactNode;
  align?: "left" | "right";
}) {
  return (
    <th
      className={`px-4 py-4 text-xs font-black uppercase tracking-[0.18em] text-[#2D4F7F]/70 ${
        align === "right" ? "text-right" : "text-left"
      }`}
    >
      {children}
    </th>
  );
}

function SourceBadge({ source }: { source: UnifiedBookingSource }) {
  const isExhibition = source === "EXHIBITION";

  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-black ${
        isExhibition
          ? "bg-[#F5A623]/15 text-[#122B4E]"
          : "bg-[#122B4E]/10 text-[#122B4E]"
      }`}
    >
      {isExhibition ? (
        <Tent className="h-3.5 w-3.5" />
      ) : (
        <Megaphone className="h-3.5 w-3.5" />
      )}
      {isExhibition ? "Exhibition" : "Advertising"}
    </span>
  );
}

function DecisionPill({
  label,
  value,
  tone = "orange",
}: {
  label: string;
  value: number;
  tone?: "orange" | "green" | "red";
}) {
  const className =
    tone === "green"
      ? "bg-emerald-500/10 text-emerald-700"
      : tone === "red"
        ? "bg-red-500/10 text-red-600"
        : "bg-[#F5A623]/15 text-[#122B4E]";

  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-black ${className}`}
    >
      {label}: {value}
    </span>
  );
}

function InfoBlock({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
        {label}
      </p>

      <p className="mt-1 line-clamp-2 text-sm font-semibold leading-6 text-[#122B4E]">
        {value}
      </p>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white px-4 py-3">
      <p className="text-xs font-black uppercase tracking-[0.18em] text-[#2D4F7F]/60">
        {label}
      </p>

      <p className="mt-1 text-sm font-bold leading-6 text-[#122B4E]">
        {value || "—"}
      </p>
    </div>
  );
}

function LongInfo({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white px-4 py-3">
      <p className="text-xs font-black uppercase tracking-[0.18em] text-[#2D4F7F]/60">
        {label}
      </p>

      <p className="mt-2 min-h-20 text-sm font-semibold leading-7 text-[#122B4E]">
        {value || "—"}
      </p>
    </div>
  );
}

function BookingStatusBadge({ status }: { status: string }) {
  const normalized = normalizeStatus(status);

  const className =
    normalized === "APPROVED"
      ? "bg-emerald-500/10 text-emerald-700"
      : normalized === "REJECTED" || normalized === "CANCELLED"
        ? "bg-red-500/10 text-red-600"
        : normalized === "PARTIALLY_APPROVED" ||
            normalized === "PARTIALLY_REJECTED"
          ? "bg-[#2D4F7F]/10 text-[#2D4F7F]"
          : "bg-[#F5A623]/15 text-[#122B4E]";

  return (
    <span
      className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-black ${className}`}
    >
      {formatEnumLabel(status)}
    </span>
  );
}

function ItemStatusBadge({ status }: { status: string }) {
  const normalized = normalizeStatus(status);

  const className =
    normalized === "APPROVED"
      ? "bg-emerald-500/10 text-emerald-700"
      : normalized === "REJECTED" || normalized === "CANCELLED"
        ? "bg-red-500/10 text-red-600"
        : "bg-[#F5A623]/15 text-[#122B4E]";

  return (
    <span
      className={`shrink-0 rounded-full px-3 py-1 text-xs font-black ${className}`}
    >
      {formatEnumLabel(status)}
    </span>
  );
}

function CenteredState({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex min-h-72 items-center justify-center px-6 text-center">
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

/* Normalizers */

function normalizeAdvertisingBooking(
  booking: AdvertisingBooking,
): UnifiedBooking {
  const items = getAdvertisingItems(booking);

  const customerName =
    booking.customer?.fullName || booking.customerCompany || "Customer";

  const customerEmail = booking.customer?.email || "No email";
  const customerCompany = booking.customerCompany || customerName || "—";

  const itemTitles = items.map(getAdvertisingItemTitle);

  return {
    id: booking.id,
    source: "ADVERTISING",
    status: booking.status || "PENDING_REVIEW",
    customerName,
    customerEmail,
    customerCompany,
    customerCompanyScope: booking.customerCompanyScope || "—",
    customerSector: booking.customerSector || "—",
    customerNotes: booking.customerNotes || "",
    adminNotes: booking.adminNotes || "",
    partnerNotes: booking.partnerNotes || "",
    createdAt: booking.createdAt,
    updatedAt: booking.updatedAt,
    itemsCount: getAdvertisingItemsCount(booking),
    original: booking,
    searchableText: [
      booking.id,
      "advertising",
      booking.status,
      customerName,
      customerEmail,
      customerCompany,
      booking.customerCompanyScope,
      booking.customerSector,
      booking.customerNotes,
      booking.adminNotes,
      booking.partnerNotes,
      ...itemTitles,
      ...items.map((item) => item.company?.name),
      ...items.map((item) => item.itemType),
      ...items.map((item) => item.status),
    ]
      .filter(Boolean)
      .join(" "),
  };
}

function normalizeExhibitionBooking(
  booking: ExhibitionBookingLike,
): UnifiedBooking {
  const items = getExhibitionItems(booking);

  const customerName =
    booking.customer?.fullName || booking.customerCompany || "Customer";

  const customerEmail = booking.customer?.email || "No email";
  const customerCompany = booking.customerCompany || customerName || "—";

  const itemTitles = items.map(getExhibitionItemTitle);

  return {
    id: booking.id,
    source: "EXHIBITION",
    status: booking.status || "PENDING_REVIEW",
    customerName,
    customerEmail,
    customerCompany,
    customerCompanyScope: booking.customerCompanyScope || "—",
    customerSector: booking.customerSector || "—",
    customerNotes: booking.customerNotes || "",
    adminNotes: booking.adminNotes || "",
    partnerNotes: booking.partnerNotes || "",
    createdAt: booking.createdAt,
    updatedAt: booking.updatedAt,
    itemsCount: getExhibitionItemsCount(booking),
    original: booking,
    searchableText: [
      booking.id,
      "exhibition",
      booking.status,
      customerName,
      customerEmail,
      customerCompany,
      booking.customerCompanyScope,
      booking.customerSector,
      booking.customerNotes,
      booking.adminNotes,
      booking.partnerNotes,
      ...itemTitles,
      ...items.map((item) => getExhibitionItemStatus(item)),
    ]
      .filter(Boolean)
      .join(" "),
  };
}

/* Advertising helpers */

function getAdvertisingItems(booking: AdvertisingBooking): BookingItem[] {
  if (Array.isArray(booking.items)) return booking.items;
  return [];
}

function getAdvertisingItemsCount(booking: AdvertisingBooking) {
  if (Array.isArray(booking.items)) return booking.items.length;

  if (typeof booking._count?.items === "number") {
    return booking._count.items;
  }

  return 0;
}

function getAdvertisingItemTitle(item: BookingItem) {
  if (item.itemType === "BILLBOARD") {
    return item.billboard?.title || item.billboardId || "Billboard";
  }

  if (item.itemType === "OFFER") {
    return item.offer?.title || item.offerId || "Offer";
  }

  if (item.itemType === "ROAD_PACKAGE") {
    return item.roadPackage?.title || item.roadPackageId || "Road package";
  }

  return (
    item.billboard?.title ||
    item.offer?.title ||
    item.roadPackage?.title ||
    "Booking item"
  );
}

function getAdvertisingItemIcon(item: BookingItem) {
  if (item.itemType === "OFFER") {
    return <Tag className="h-4 w-4" />;
  }

  if (item.itemType === "ROAD_PACKAGE") {
    return <PackageCheck className="h-4 w-4" />;
  }

  return <Megaphone className="h-4 w-4" />;
}

/* Exhibition helpers */

function getExhibitionItems(
  booking: ExhibitionBookingLike,
): ExhibitionBookingItem[] {
  if (Array.isArray(booking.items)) return booking.items;
  return [];
}

function getExhibitionItemsCount(booking: ExhibitionBookingLike) {
  if (Array.isArray(booking.items)) return booking.items.length;

  if (typeof booking._count?.items === "number") {
    return booking._count.items;
  }

  return 0;
}

function getExhibitionItemTitle(item: ExhibitionBookingItem) {
  const itemLike = item as ExhibitionBookingItem & {
    booth?: {
      code?: string | null;
      title?: string | null;
    } | null;
    exhibition?: {
      title?: string | null;
    } | null;
  };

  return [
    itemLike.exhibition?.title || "Exhibition",
    itemLike.booth?.code || "Booth",
    itemLike.booth?.title,
  ]
    .filter(Boolean)
    .join(" · ");
}

function getExhibitionItemStatus(item: ExhibitionBookingItem) {
  return ((item as ExhibitionBookingItem & { status?: string | null }).status ||
    "PENDING") as string;
}

/* Unified helpers */

function getUnifiedItemTitles(booking: UnifiedBooking) {
  if (booking.source === "EXHIBITION") {
    return getExhibitionItems(booking.original as ExhibitionBookingLike).map(
      getExhibitionItemTitle,
    );
  }

  return getAdvertisingItems(booking.original as AdvertisingBooking).map(
    getAdvertisingItemTitle,
  );
}

function getUnifiedDecisionsSummary(booking: UnifiedBooking) {
  if (booking.source === "EXHIBITION") {
    const items = getExhibitionItems(booking.original as ExhibitionBookingLike);

    return {
      pending: items.filter((item) =>
        isPendingStatus(getExhibitionItemStatus(item)),
      ).length,
      approved: items.filter(
        (item) => normalizeStatus(getExhibitionItemStatus(item)) === "APPROVED",
      ).length,
      rejected: items.filter((item) =>
        ["REJECTED", "CANCELLED"].includes(
          normalizeStatus(getExhibitionItemStatus(item)),
        ),
      ).length,
    };
  }

  const items = getAdvertisingItems(booking.original as AdvertisingBooking);

  return {
    pending: items.filter((item) => isPendingStatus(item.status)).length,
    approved: items.filter(
      (item) => normalizeStatus(item.status) === "APPROVED",
    ).length,
    rejected: items.filter((item) =>
      ["REJECTED", "CANCELLED"].includes(normalizeStatus(item.status)),
    ).length,
  };
}

function getSourceCount(
  source: SourceFilter,
  counts: {
    total: number;
    advertising: number;
    exhibitions: number;
  },
) {
  if (source === "ALL") return counts.total;
  if (source === "ADVERTISING") return counts.advertising;
  if (source === "EXHIBITION") return counts.exhibitions;

  return 0;
}

function getStatusCount(status: StatusFilter, bookings: UnifiedBooking[]) {
  if (status === "ALL") return bookings.length;

  return bookings.filter(
    (booking) => normalizeStatus(booking.status) === normalizeStatus(status),
  ).length;
}

function isPendingStatus(status?: string | null) {
  const normalized = normalizeStatus(status);

  return [
    "PENDING",
    "PENDING_REVIEW",
    "NEW",
    "CONTACTED",
    "UNDER_REVIEW",
  ].includes(normalized);
}

function normalizeStatus(value?: string | null) {
  return (value || "PENDING_REVIEW").toUpperCase();
}

function formatEnumLabel(value?: string | null) {
  if (!value) return "—";

  if (value === "ALL") return "All";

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

  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  }).format(date);
}

function getInitial(value?: string | null) {
  return (value || "C").trim().charAt(0).toUpperCase();
}

function getTime(value?: string | null) {
  if (!value) return 0;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return 0;

  return date.getTime();
}

function getStatusDescription(status: StatusFilter) {
  switch (status) {
    case "ALL":
      return "Show every request status";

    case "PENDING_REVIEW":
      return "Waiting for partner review";

    case "PARTIALLY_APPROVED":
      return "Some items approved";

    case "PARTIALLY_REJECTED":
      return "Some items rejected";

    case "APPROVED":
      return "Fully approved requests";

    case "REJECTED":
      return "Fully rejected requests";

    case "CANCELLED":
      return "Cancelled by customer";

    default:
      return "Filter by request status";
  }
}
