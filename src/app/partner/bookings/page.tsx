"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  ExternalLink,
  Eye,
  FileImage,
  FileText,
  Globe2,
  ImageIcon,
  Layers3,
  Loader2,
  MapPin,
  PackageCheck,
  Percent,
  RadioTower,
  Route,
  Ruler,
  Search,
  Tag,
  UserRound,
  Wallet,
  X,
  XCircle,
  Zap,
  type LucideIcon,
} from "lucide-react";

import { DashboardShell } from "@/components/layout/DashboardShell";
import { ServiceGuardLoader } from "@/components/auth/ServiceGuardLoader";
import { GlassCard } from "@/components/ui/GlassCard";
import { useRequireCompanyService } from "@/hooks/useRequireCompanyService";
import type { BookingItem } from "@/types/booking";
import {
  useApprovePartnerBookingItemMutation,
  usePartnerBookingItemsQuery,
  useRejectPartnerBookingItemMutation,
} from "@/features/bookings/partner-bookings.hooks";

type AnyRecord = Record<string, any>;
type FilterKey = "ALL" | "PENDING" | "APPROVED" | "REJECTED";

type PartnerBookingGroup = {
  id: string;
  request: AnyRecord | null;
  items: BookingItem[];
  createdAt?: string | null;
};

type CreativeAsset = {
  id: string;
  label: string;
  url: string;
  type: "IMAGE" | "FILE";
  billboardId?: string | null;
  billboardTitle?: string | null;
  itemId?: string | null;
  customerNotes?: string | null;
};

type BillboardPreview = {
  id: string;
  title: string;
  location: string;
  imageUrl?: string | null;
  type?: string | null;
  size?: string;
  price?: string;
};

export default function PartnerBookingsPage() {
  const serviceGuard = useRequireCompanyService("BILLBOARDS");

  const [page] = useState(1);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterKey>("ALL");
  const [selectedGroup, setSelectedGroup] =
    useState<PartnerBookingGroup | null>(null);

  const bookingItemsQuery = usePartnerBookingItemsQuery({
    page,
    limit: 100,
  });

  const approveMutation = useApprovePartnerBookingItemMutation();
  const rejectMutation = useRejectPartnerBookingItemMutation();

  const bookingItems = bookingItemsQuery.data?.data ?? [];
  const bookingGroups = useMemo(
    () => groupPartnerBookingItems(bookingItems),
    [bookingItems],
  );

  const counts = useMemo(() => {
    const pendingItems = bookingItems.filter(
      (item) => normalizeStatus(item.status) === "PENDING",
    ).length;

    const approvedGroups = bookingGroups.filter(
      (group) => normalizeStatus(getGroupStatus(group)) === "APPROVED",
    ).length;

    const rejectedGroups = bookingGroups.filter(
      (group) => normalizeStatus(getGroupStatus(group)) === "REJECTED",
    ).length;

    const withCreatives = bookingGroups.filter(
      (group) => getGroupCreativeAssets(group).length > 0,
    ).length;

    return {
      groups: bookingGroups.length,
      items: bookingItems.length,
      pendingItems,
      approvedGroups,
      rejectedGroups,
      withCreatives,
    };
  }, [bookingGroups, bookingItems]);

  const filteredGroups = useMemo(() => {
    const value = search.trim().toLowerCase();

    return bookingGroups.filter((group) => {
      const normalizedGroupStatus = normalizeStatus(getGroupStatus(group));
      const hasPendingItems = getPendingItems(group).length > 0;

      const matchesFilter =
        filter === "ALL"
          ? true
          : filter === "PENDING"
            ? hasPendingItems || normalizedGroupStatus === "PENDING_REVIEW"
            : normalizedGroupStatus === filter;

      if (!matchesFilter) return false;

      if (!value) return true;

      const searchable = [
        group.id,
        getCustomerName(group),
        getCustomerEmail(group),
        getCustomerPhone(group),
        getCustomerCompany(group),
        getCustomerScope(group),
        getCustomerSector(group),
        getGroupStatus(group),
        ...group.items.flatMap((item) => [
          item.id,
          item.itemType,
          item.status,
          getBookingItemTitle(item),
          getBookingItemLocation(item),
          formatItemPrice(item),
          item.priceSnapshot,
          item.currency,
          ...getBillboardsForItem(item).flatMap((billboard) => [
            billboard.title,
            billboard.location,
            billboard.type,
            billboard.price,
            billboard.size,
          ]),
        ]),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchable.includes(value);
    });
  }, [bookingGroups, filter, search]);

  if (serviceGuard.isChecking) {
    return <ServiceGuardLoader title="Bookings" />;
  }

  async function handleApproveItem(item: BookingItem) {
    const confirmed = window.confirm(`Approve ${getBookingItemTitle(item)}?`);

    if (!confirmed) return;

    await approveMutation.mutateAsync(item.id);

    setSelectedGroup((current) =>
      updateGroupItemStatus(current, item.id, "APPROVED"),
    );
  }

  async function handleRejectItem(item: BookingItem) {
    const reason = window.prompt(
      `Why do you want to reject ${getBookingItemTitle(item)}?`,
      item.partnerNotes || item.rejectionReason || "",
    );

    if (!reason?.trim()) return;

    await rejectMutation.mutateAsync({
      bookingItemId: item.id,
      payload: {
        partnerNotes: reason.trim(),
      },
    });

    setSelectedGroup((current) =>
      updateGroupItemStatus(current, item.id, "REJECTED", reason.trim()),
    );
  }

  async function handleApproveAllPending(group: PartnerBookingGroup) {
    const pendingItems = getPendingItems(group);

    if (pendingItems.length === 0) return;

    const confirmed = window.confirm(
      `Approve all ${pendingItems.length} pending items in this request?`,
    );

    if (!confirmed) return;

    await Promise.all(
      pendingItems.map((item) => approveMutation.mutateAsync(item.id)),
    );

    setSelectedGroup((current) => {
      if (!current || current.id !== group.id) return current;

      return {
        ...current,
        items: current.items.map((item) =>
          normalizeStatus(item.status) === "PENDING"
            ? ({ ...item, status: "APPROVED" } as BookingItem)
            : item,
        ),
      };
    });
  }

  return (
    <DashboardShell
      variant="partner"
      title="Partner Bookings"
      description="Review booking requests grouped by customer request, with every billboard, creative, price, and campaign detail in one clean view."
    >
      {selectedGroup && (
        <BookingGroupDetailsDialog
          group={selectedGroup}
          isApproving={approveMutation.isPending}
          isRejecting={rejectMutation.isPending}
          onClose={() => setSelectedGroup(null)}
          onApproveItem={handleApproveItem}
          onRejectItem={handleRejectItem}
          onApproveAllPending={handleApproveAllPending}
        />
      )}

      <div className="space-y-4">
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
          <CompactStat
            title="Requests"
            value={String(counts.groups)}
            icon={Layers3}
            tone="navy"
          />

          <CompactStat
            title="Total Items"
            value={String(counts.items)}
            icon={PackageCheck}
            tone="blue"
          />

          <CompactStat
            title="Need Decision"
            value={String(counts.pendingItems)}
            icon={Clock3}
            tone="orange"
          />

          <CompactStat
            title="Approved"
            value={String(counts.approvedGroups)}
            icon={CheckCircle2}
            tone="green"
          />

          <CompactStat
            title="Rejected"
            value={String(counts.rejectedGroups)}
            icon={XCircle}
            tone="blue"
          />

          <CompactStat
            title="With Creatives"
            value={String(counts.withCreatives)}
            icon={FileImage}
            tone="navy"
          />
        </section>

        <GlassCard className="overflow-hidden rounded-[1.7rem] p-0">
          <section className="border-b border-slate-200/70 px-4 py-5 sm:px-5">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
              <div className="max-w-4xl">
                <p className="text-[11px] font-black uppercase tracking-[0.28em] text-[#F5A623]">
                  Booking Requests
                </p>

                <h2 className="mt-2 text-2xl font-black tracking-tight text-[#071527]">
                  Review grouped billboard bookings
                </h2>

                <p className="mt-1 max-w-3xl text-sm leading-6 text-[#60728D]">
                  Each request appears once. Open it to review all billboards,
                  creative files, customer registry, pricing, booking duration,
                  and approve or reject each billboard item.
                </p>
              </div>

              <div className="rounded-[1rem] bg-[#122B4E] px-4 py-3 text-sm font-black text-white shadow-lg shadow-[#122B4E]/15">
                {counts.pendingItems} item{counts.pendingItems === 1 ? "" : "s"}{" "}
                need decision
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex min-h-12 items-center gap-3 rounded-[1.1rem] border border-slate-200 bg-white px-4 shadow-sm transition focus-within:border-[#F5A623]/50 xl:w-[640px]">
                <Search className="h-5 w-5 shrink-0 text-[#8EA0BA]" />

                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by request, customer, billboard, status, price..."
                  className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-[#071527] outline-none placeholder:text-[#8EA0BA]"
                />

                {search.trim() && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="rounded-xl bg-[#F4F7FB] px-3 py-1.5 text-xs font-black text-[#122B4E]"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="flex gap-2 overflow-x-auto pb-1 xl:pb-0">
                <FilterChip
                  label="All"
                  value={counts.groups}
                  active={filter === "ALL"}
                  onClick={() => setFilter("ALL")}
                />

                <FilterChip
                  label="Pending"
                  value={counts.pendingItems}
                  active={filter === "PENDING"}
                  onClick={() => setFilter("PENDING")}
                />

                <FilterChip
                  label="Approved"
                  value={counts.approvedGroups}
                  active={filter === "APPROVED"}
                  onClick={() => setFilter("APPROVED")}
                />

                <FilterChip
                  label="Rejected"
                  value={counts.rejectedGroups}
                  active={filter === "REJECTED"}
                  onClick={() => setFilter("REJECTED")}
                />
              </div>
            </div>
          </section>

          <section className="bg-white/45 p-3 sm:p-4">
            <div className="overflow-hidden rounded-[1.35rem] border border-slate-200/80 bg-white">
              {bookingItemsQuery.isLoading && (
                <LoadingState label="Loading booking requests..." />
              )}

              {bookingItemsQuery.isError && <ErrorState />}

              {!bookingItemsQuery.isLoading &&
                !bookingItemsQuery.isError &&
                filteredGroups.length === 0 && <EmptyState />}

              {!bookingItemsQuery.isLoading &&
                !bookingItemsQuery.isError &&
                filteredGroups.length > 0 && (
                  <>
                    <div className="hidden overflow-x-auto xl:block">
                      <table className="w-full min-w-[1180px] text-left">
                        <thead>
                          <tr className="border-b border-slate-200 bg-[#F8FAFC]">
                            <TableHead>Request</TableHead>
                            <TableHead>Customer</TableHead>
                            <TableHead>Inventory</TableHead>
                            <TableHead>Dates</TableHead>
                            <TableHead>Amount</TableHead>
                            <TableHead>Creative</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Action</TableHead>
                          </tr>
                        </thead>

                        <tbody>
                          {filteredGroups.map((group) => (
                            <BookingGroupTableRow
                              key={group.id}
                              group={group}
                              onView={() => setSelectedGroup(group)}
                            />
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="grid gap-3 p-3 xl:hidden">
                      {filteredGroups.map((group) => (
                        <BookingGroupMobileCard
                          key={group.id}
                          group={group}
                          onView={() => setSelectedGroup(group)}
                        />
                      ))}
                    </div>
                  </>
                )}
            </div>
          </section>
        </GlassCard>
      </div>
    </DashboardShell>
  );
}

function BookingGroupTableRow({
  group,
  onView,
}: {
  group: PartnerBookingGroup;
  onView: () => void;
}) {
  const dateRange = getGroupDateRange(group);
  const creativeAssets = getGroupCreativeAssets(group);
  const pendingItems = getPendingItems(group).length;

  return (
    <tr className="border-b border-slate-100 transition hover:bg-[#F8FAFC]/80 last:border-b-0">
      <td className="px-4 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[1rem] bg-[#122B4E] text-white shadow-sm">
            <RadioTower className="h-5 w-5" />
          </div>

          <div className="min-w-0">
            <p className="max-w-[220px] truncate font-black text-[#071527]">
              Request #{group.id.slice(0, 8)}
            </p>

            <p className="mt-1 text-xs font-semibold text-[#60728D]">
              {formatDate(group.createdAt)}
            </p>
          </div>
        </div>
      </td>

      <td className="px-4 py-5">
        <p className="max-w-[220px] truncate text-sm font-black text-[#071527]">
          {getCustomerCompany(group) || getCustomerName(group) || "Customer"}
        </p>

        <p className="mt-1 max-w-[220px] truncate text-xs font-semibold text-[#8EA0BA]">
          {formatEnumLabel(getCustomerScope(group))} ·{" "}
          {formatEnumLabel(getCustomerSector(group))}
        </p>
      </td>

      <td className="px-4 py-5">
        <p className="text-sm font-black text-[#122B4E]">
          {group.items.length} billboard item
          {group.items.length === 1 ? "" : "s"}
        </p>

        <p className="mt-1 max-w-[260px] truncate text-xs font-semibold text-[#8EA0BA]">
          {group.items
            .slice(0, 3)
            .map((item) => getBookingItemTitle(item))
            .join(", ")}
          {group.items.length > 3 ? "..." : ""}
        </p>
      </td>

      <td className="px-4 py-5">
        <p className="text-sm font-black text-[#122B4E]">
          {formatDate(dateRange.startDate)}
        </p>

        <p className="mt-1 text-xs font-semibold text-[#8EA0BA]">
          to {formatDate(dateRange.endDate)} ·{" "}
          {getDurationLabel(dateRange.startDate, dateRange.endDate)}
        </p>
      </td>

      <td className="px-4 py-5">
        <p className="text-sm font-black text-[#122B4E]">
          {formatGroupTotal(group)}
        </p>

        <p className="mt-1 text-xs font-semibold text-[#8EA0BA]">
          total snapshot
        </p>
      </td>

      <td className="px-4 py-5">
        <p className="text-sm font-black text-[#122B4E]">
          {creativeAssets.length}
        </p>

        <p className="mt-1 text-xs font-semibold text-[#8EA0BA]">
          uploaded file{creativeAssets.length === 1 ? "" : "s"}
        </p>
      </td>

      <td className="px-4 py-5">
        <div className="flex flex-col items-start gap-2">
          <StatusBadge status={getGroupStatus(group)} />

          {pendingItems > 0 && (
            <span className="rounded-full bg-[#F5A623]/15 px-2.5 py-1 text-[10px] font-black text-[#122B4E]">
              {pendingItems} pending
            </span>
          )}
        </div>
      </td>

      <td className="px-4 py-5">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onView}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-[0.95rem] bg-[#122B4E] px-4 text-sm font-black text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#0d213d]"
          >
            <Eye className="h-4 w-4" />
            Details
          </button>
        </div>
      </td>
    </tr>
  );
}

function BookingGroupMobileCard({
  group,
  onView,
}: {
  group: PartnerBookingGroup;
  onView: () => void;
}) {
  const dateRange = getGroupDateRange(group);
  const pendingItems = getPendingItems(group).length;

  return (
    <article className="rounded-[1.35rem] border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-[#F5A623]">
            Booking Request
          </p>

          <h3 className="mt-1 truncate text-lg font-black text-[#071527]">
            Request #{group.id.slice(0, 8)}
          </h3>

          <p className="mt-1 text-xs font-semibold text-[#60728D]">
            {group.items.length} item{group.items.length === 1 ? "" : "s"} ·{" "}
            {getDurationLabel(dateRange.startDate, dateRange.endDate)}
          </p>
        </div>

        <StatusBadge status={getGroupStatus(group)} />
      </div>

      <div className="mt-4 grid gap-3 rounded-2xl bg-[#F8FAFC] p-3 sm:grid-cols-2">
        <InfoBlock
          label="Customer"
          value={getCustomerCompany(group) || getCustomerName(group) || "—"}
        />

        <InfoBlock
          label="Dates"
          value={`${formatDate(dateRange.startDate)} → ${formatDate(
            dateRange.endDate,
          )}`}
        />

        <InfoBlock label="Amount" value={formatGroupTotal(group)} />

        <InfoBlock
          label="Creatives"
          value={String(getGroupCreativeAssets(group).length)}
        />
      </div>

      {pendingItems > 0 && (
        <div className="mt-3 rounded-2xl bg-[#F5A623]/12 px-3 py-2 text-xs font-black text-[#122B4E]">
          {pendingItems} item{pendingItems === 1 ? "" : "s"} need decision
        </div>
      )}

      <button
        type="button"
        onClick={onView}
        className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-[1rem] bg-[#122B4E] px-4 text-sm font-black text-white shadow-sm"
      >
        <Eye className="h-4 w-4" />
        Open details
      </button>
    </article>
  );
}

function BookingGroupDetailsDialog({
  group,
  isApproving,
  isRejecting,
  onClose,
  onApproveItem,
  onRejectItem,
  onApproveAllPending,
}: {
  group: PartnerBookingGroup;
  isApproving: boolean;
  isRejecting: boolean;
  onClose: () => void;
  onApproveItem: (item: BookingItem) => void;
  onRejectItem: (item: BookingItem) => void;
  onApproveAllPending: (group: PartnerBookingGroup) => void;
}) {
  const dateRange = getGroupDateRange(group);
  const creativeAssets = getGroupCreativeAssets(group);
  const registryUrl = getCommercialRegistryUrl(group);
  const pendingItems = getPendingItems(group);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#071527]/45 p-3 backdrop-blur-sm sm:p-4">
      <button
        type="button"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
        aria-label="Close booking details"
      />

      <section className="relative flex h-[min(92vh,900px)] w-full max-w-7xl flex-col overflow-hidden rounded-[1.75rem] bg-[#F7F8FA] shadow-2xl">
        <header className="shrink-0 border-b border-slate-200 bg-white px-5 py-4 sm:px-6">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[11px] font-black uppercase tracking-[0.24em] text-[#F5A623]">
                  Booking Request Details
                </p>

                <StatusBadge status={getGroupStatus(group)} />

                {pendingItems.length > 0 && (
                  <span className="rounded-full bg-[#F5A623]/15 px-3 py-1 text-xs font-black text-[#122B4E]">
                    {pendingItems.length} need decision
                  </span>
                )}
              </div>

              <h2 className="mt-2 text-2xl font-black tracking-tight text-[#071527]">
                Request #{group.id.slice(0, 8)}
              </h2>

              <p className="mt-1 text-sm leading-6 text-[#60728D]">
                Review customer information, commercial registry, all billboard
                details, uploaded creatives, prices, and booking duration.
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

        <div className="sela-scrollbar min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
          <div className="space-y-5">
            <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
              <SummaryTile
                label="Billboard items"
                value={String(group.items.length)}
                icon={<RadioTower className="h-5 w-5" />}
              />

              <SummaryTile
                label="Total amount"
                value={formatGroupTotal(group)}
                icon={<Wallet className="h-5 w-5" />}
              />

              <SummaryTile
                label="Start date"
                value={formatDate(dateRange.startDate)}
                icon={<CalendarDays className="h-5 w-5" />}
              />

              <SummaryTile
                label="End date"
                value={formatDate(dateRange.endDate)}
                icon={<Clock3 className="h-5 w-5" />}
              />

              <SummaryTile
                label="Duration"
                value={getDurationLabel(dateRange.startDate, dateRange.endDate)}
                icon={<CalendarDays className="h-5 w-5" />}
              />

              <SummaryTile
                label="Creative files"
                value={String(creativeAssets.length)}
                icon={<FileImage className="h-5 w-5" />}
              />
            </section>

            <section className="rounded-[1.35rem] border border-slate-200 bg-white p-4">
              <div className="mb-4 flex flex-col justify-between gap-3 md:flex-row md:items-end">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#F5A623]">
                    Customer Information
                  </p>

                  <h3 className="mt-1 text-lg font-black text-[#071527]">
                    Client and registry details
                  </h3>
                </div>

                {registryUrl ? (
                  <a
                    href={registryUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-4 text-xs font-black text-white transition hover:bg-[#0d213d]"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Open commercial registry
                  </a>
                ) : (
                  <span className="w-fit rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-500">
                    No registry file
                  </span>
                )}
              </div>

              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                <InfoTile
                  icon={<Building2 className="h-4 w-4" />}
                  label="Customer company"
                  value={getCustomerCompany(group) || "—"}
                />

                <InfoTile
                  icon={<UserRound className="h-4 w-4" />}
                  label="Customer name"
                  value={getCustomerName(group) || "—"}
                />

                <InfoTile
                  icon={<Globe2 className="h-4 w-4" />}
                  label="Company scope"
                  value={formatEnumLabel(getCustomerScope(group))}
                />

                <InfoTile
                  icon={<Building2 className="h-4 w-4" />}
                  label="Customer sector"
                  value={formatEnumLabel(getCustomerSector(group))}
                />

                <InfoTile
                  icon={<FileText className="h-4 w-4" />}
                  label="Commercial registry"
                  value={registryUrl ? "Uploaded" : "Not uploaded"}
                />

                <InfoTile
                  icon={<UserRound className="h-4 w-4" />}
                  label="Customer email"
                  value={getCustomerEmail(group) || "—"}
                />

                <InfoTile
                  icon={<UserRound className="h-4 w-4" />}
                  label="Customer phone"
                  value={getCustomerPhone(group) || "—"}
                />

                <InfoTile
                  icon={<FileText className="h-4 w-4" />}
                  label="Customer notes"
                  value={getCustomerNotes(group) || "No notes"}
                />
              </div>
            </section>

            <section className="rounded-[1.35rem] border border-slate-200 bg-white p-4">
              <div className="mb-4 flex flex-col justify-between gap-3 md:flex-row md:items-end">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#F5A623]">
                    Billboard Items
                  </p>

                  <h3 className="mt-1 text-lg font-black text-[#071527]">
                    Requested billboards and prices
                  </h3>

                  <p className="mt-1 text-sm font-semibold leading-6 text-[#60728D]">
                    Every card contains billboard name, location, type, full
                    technical details, unit price, snapshot price, and booking
                    duration.
                  </p>
                </div>

                {pendingItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onApproveAllPending(group)}
                    disabled={isApproving || isRejecting}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-5 text-sm font-black text-white shadow-lg shadow-[#122B4E]/15 transition hover:-translate-y-0.5 hover:bg-[#0d213d] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isApproving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" />
                    )}
                    Approve all pending
                  </button>
                )}
              </div>

              <div className="grid gap-4 xl:grid-cols-2">
                {group.items.map((item) => (
                  <BillboardItemCard
                    key={item.id}
                    item={item}
                    isApproving={isApproving}
                    isRejecting={isRejecting}
                    onApprove={() => onApproveItem(item)}
                    onReject={() => onRejectItem(item)}
                  />
                ))}
              </div>
            </section>
          </div>
        </div>

        <footer className="shrink-0 border-t border-slate-200 bg-white px-5 py-4">
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="h-11 rounded-[0.95rem] border border-slate-200 bg-white px-5 text-sm font-black text-[#122B4E] transition hover:bg-[#F8FAFC]"
            >
              Close
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}

function BillboardItemCard({
  item,
  isApproving,
  isRejecting,
  onApprove,
  onReject,
}: {
  item: BookingItem;
  isApproving: boolean;
  isRejecting: boolean;
  onApprove: () => void;
  onReject: () => void;
}) {
  const itemRecord = item as AnyRecord;
  const billboards = getBillboardsForItem(item);
  const creativeAssets = getCreativeAssetsFromItem(item);
  const mainImage = getItemPrimaryImage(item);
  const canDecide = normalizeStatus(item.status) === "PENDING";
  const priceDetails = getItemPriceDetails(item);
  const duration = getDurationLabel(item.startDate, item.endDate);

  return (
    <article className="overflow-hidden rounded-[1.35rem] border border-slate-200 bg-[#F8FAFC] shadow-sm">
      <div className="relative h-56 bg-[#122B4E]">
        {mainImage ? (
          <img
            src={mainImage}
            alt={getBookingItemTitle(item)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-white">
            <RadioTower className="h-12 w-12 opacity-80" />
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-[#071527]/75 via-transparent to-transparent" />

        <div className="absolute left-4 top-4 flex flex-wrap gap-2">
          <span className="rounded-full bg-white/95 px-3 py-1 text-[10px] font-black uppercase tracking-wide text-[#122B4E]">
            {formatBookingItemType(item.itemType)}
          </span>

          <StatusBadge status={item.status || "PENDING"} />
        </div>

        <div className="absolute bottom-4 left-4 right-4">
          <h4 className="line-clamp-1 text-xl font-black text-white">
            {getBookingItemTitle(item)}
          </h4>

          <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-white/80">
            <MapPin className="h-4 w-4 text-[#F5A623]" />
            <span className="line-clamp-1">{getBookingItemLocation(item)}</span>
          </p>
        </div>
      </div>

      <div className="space-y-4 p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <DetailTile
            icon={<CalendarDays className="h-4 w-4" />}
            label="Start"
            value={formatDate(item.startDate)}
          />

          <DetailTile
            icon={<Clock3 className="h-4 w-4" />}
            label="End"
            value={formatDate(item.endDate)}
          />

          <DetailTile
            icon={<CalendarDays className="h-4 w-4" />}
            label="Duration"
            value={duration}
          />

          <DetailTile
            icon={<Wallet className="h-4 w-4" />}
            label="Booked snapshot"
            value={priceDetails.snapshot}
          />

          <DetailTile
            icon={<Wallet className="h-4 w-4" />}
            label="Base price"
            value={priceDetails.unitPrice}
          />

          <DetailTile
            icon={<Zap className="h-4 w-4" />}
            label="Lighting"
            value={priceDetails.lighting}
          />

          <DetailTile
            icon={<Percent className="h-4 w-4" />}
            label="Tax"
            value={priceDetails.tax}
          />

          <DetailTile
            icon={<Wallet className="h-4 w-4" />}
            label="Tax amount"
            value={priceDetails.taxAmount}
          />

          <DetailTile
            icon={<Wallet className="h-4 w-4" />}
            label="Estimated total"
            value={priceDetails.estimatedTotal}
          />

          <DetailTile
            icon={<Ruler className="h-4 w-4" />}
            label="Size"
            value={getItemSize(item)}
          />

          <DetailTile
            icon={<RadioTower className="h-4 w-4" />}
            label="Type"
            value={formatEnumLabel(getItemBillboardType(item))}
          />

          <DetailTile
            icon={<Route className="h-4 w-4" />}
            label="Direction"
            value={formatEnumLabel(itemRecord.billboard?.direction || "—")}
          />

          <DetailTile
            icon={<Zap className="h-4 w-4" />}
            label="Lighting"
            value={formatLighting(item)}
          />

          <DetailTile
            icon={<Wallet className="h-4 w-4" />}
            label="Pricing unit"
            value={formatEnumLabel(itemRecord.billboard?.pricingUnit || "—")}
          />

          <DetailTile
            icon={<FileImage className="h-4 w-4" />}
            label="Creatives"
            value={String(creativeAssets.length)}
          />
        </div>

        {billboards.length > 1 && (
          <section className="rounded-[1.1rem] border border-slate-200 bg-white p-3">
            <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#8EA0BA]">
              Billboards inside this item
            </p>

            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {billboards.map((billboard) => (
                <div
                  key={billboard.id}
                  className="flex items-center gap-3 rounded-[0.9rem] bg-[#F8FAFC] p-2"
                >
                  <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-[#122B4E] text-white">
                    {billboard.imageUrl ? (
                      <img
                        src={billboard.imageUrl}
                        alt={billboard.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <RadioTower className="h-5 w-5" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-black text-[#071527]">
                      {billboard.title}
                    </p>

                    <p className="truncate text-xs font-semibold text-[#60728D]">
                      {billboard.location}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="rounded-[1.1rem] border border-slate-200 bg-white p-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#8EA0BA]">
              Creative files for this item
            </p>

            <span className="rounded-full bg-[#122B4E]/8 px-2.5 py-1 text-[10px] font-black text-[#122B4E]">
              {creativeAssets.length}
            </span>
          </div>

          {creativeAssets.length === 0 ? (
            <p className="mt-3 text-sm font-semibold text-[#60728D]">
              No creative files were found for this item.
            </p>
          ) : (
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {creativeAssets.map((asset) => (
                <CreativeMiniCard key={asset.id} asset={asset} />
              ))}
            </div>
          )}
        </section>

        {(item.partnerNotes || item.rejectionReason) && (
          <section className="rounded-[1.1rem] border border-slate-200 bg-white p-3">
            <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#8EA0BA]">
              Company notes
            </p>

            <p className="mt-2 text-sm font-semibold leading-6 text-[#122B4E]">
              {item.partnerNotes || item.rejectionReason}
            </p>
          </section>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onReject}
            disabled={!canDecide || isRejecting || isApproving}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-[0.95rem] border border-red-100 bg-red-50 px-5 text-sm font-black text-red-500 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isRejecting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <XCircle className="h-4 w-4" />
            )}
            Reject
          </button>

          <button
            type="button"
            onClick={onApprove}
            disabled={!canDecide || isApproving || isRejecting}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-[0.95rem] bg-[#122B4E] px-5 text-sm font-black text-white shadow-lg shadow-[#122B4E]/15 transition hover:-translate-y-0.5 hover:bg-[#0d213d] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isApproving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            Approve
          </button>
        </div>
      </div>
    </article>
  );
}

function CreativeMiniCard({ asset }: { asset: CreativeAsset }) {
  return (
    <a
      href={asset.url}
      target="_blank"
      rel="noreferrer"
      className="flex items-center gap-3 rounded-[0.9rem] bg-[#F8FAFC] p-2 transition hover:bg-[#FFF8EB]"
    >
      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#122B4E] text-white">
        {asset.type === "IMAGE" || isImageUrl(asset.url) ? (
          <img
            src={asset.url}
            alt={asset.label}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <FileText className="h-5 w-5" />
          </div>
        )}
      </div>

      <div className="min-w-0">
        <p className="truncate text-sm font-black text-[#071527]">
          {asset.type === "IMAGE" || isImageUrl(asset.url)
            ? "Creative image"
            : "Creative file"}
        </p>

        <p className="truncate text-xs font-semibold text-[#60728D]">
          Open file
        </p>
      </div>
    </a>
  );
}

/* ---------------- UI helpers ---------------- */

function CompactStat({
  title,
  value,
  icon: Icon,
  tone,
}: {
  title: string;
  value: string;
  icon: LucideIcon;
  tone: "navy" | "blue" | "orange" | "green";
}) {
  const toneClass =
    tone === "green"
      ? "bg-emerald-500 text-white"
      : tone === "orange"
        ? "bg-[#F5A623] text-[#071527]"
        : tone === "blue"
          ? "bg-[#2D4F7F] text-white"
          : "bg-[#122B4E] text-white";

  return (
    <div className="flex min-h-[76px] items-center gap-3 rounded-[1.25rem] border border-white/70 bg-white/75 px-4 py-3 shadow-[0_14px_35px_rgba(18,43,78,0.07)] backdrop-blur-xl">
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[1rem] shadow-md ${toneClass}`}
      >
        <Icon className="h-5 w-5" />
      </div>

      <div className="min-w-0">
        <p className="line-clamp-1 text-[11px] font-black uppercase tracking-wide text-[#60728D]">
          {title}
        </p>

        <p className="mt-1 text-2xl font-black leading-none tracking-tight text-[#071527]">
          {value}
        </p>
      </div>
    </div>
  );
}

function FilterChip({
  label,
  value,
  active,
  onClick,
}: {
  label: string;
  value: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-black transition ${
        active
          ? "bg-[#122B4E] text-white shadow-md shadow-[#122B4E]/15"
          : "bg-[#EEF3FA] text-[#122B4E] hover:bg-[#E2EAF5]"
      }`}
    >
      {label}{" "}
      <span className={active ? "text-white/70" : "text-[#60728D]"}>
        {value}
      </span>
    </button>
  );
}

function TableHead({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <th
      className={`px-4 py-3 text-xs font-black uppercase tracking-[0.18em] text-[#2D4F7F]/70 ${
        className || ""
      }`}
    >
      {children}
    </th>
  );
}

function SummaryTile({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: ReactNode;
}) {
  return (
    <div className="rounded-[1.2rem] border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#122B4E] text-white">
        {icon}
      </div>

      <p className="mt-3 text-[10px] font-black uppercase tracking-[0.16em] text-[#8EA0BA]">
        {label}
      </p>

      <p className="mt-1 line-clamp-2 text-sm font-black text-[#122B4E]">
        {value}
      </p>
    </div>
  );
}

function InfoTile({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-[1rem] border border-slate-200 bg-[#F8FAFC] px-4 py-3">
      <div className="flex items-center gap-2 text-[#122B4E]">
        {icon}

        <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#8EA0BA]">
          {label}
        </p>
      </div>

      <p className="mt-2 line-clamp-2 text-sm font-black leading-6 text-[#122B4E]">
        {value}
      </p>
    </div>
  );
}

function DetailTile({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-[1rem] border border-slate-200 bg-white px-3 py-3">
      <div className="flex items-center gap-2 text-[#122B4E]">
        {icon}

        <p className="text-[9px] font-black uppercase tracking-[0.14em] text-[#8EA0BA]">
          {label}
        </p>
      </div>

      <p className="mt-2 line-clamp-2 text-sm font-black leading-5 text-[#122B4E]">
        {value}
      </p>
    </div>
  );
}

function InfoBlock({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#8EA0BA]">
        {label}
      </p>

      <p className="mt-1 line-clamp-2 text-sm font-black leading-6 text-[#122B4E]">
        {value}
      </p>
    </div>
  );
}

function StatusBadge({ status }: { status?: string | null }) {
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
      className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wide ${className}`}
    >
      {formatEnumLabel(normalized)}
    </span>
  );
}

function LoadingState({ label }: { label: string }) {
  return (
    <div className="flex min-h-72 items-center justify-center px-6">
      <div className="flex items-center gap-3 rounded-[1rem] border border-slate-200 bg-white px-5 py-4 shadow-sm">
        <Loader2 className="h-5 w-5 animate-spin text-[#F5A623]" />

        <p className="text-sm font-bold text-[#122B4E]">{label}</p>
      </div>
    </div>
  );
}

function ErrorState() {
  return (
    <div className="flex min-h-72 items-center justify-center px-6 text-center">
      <div>
        <XCircle className="mx-auto h-9 w-9 text-red-500" />

        <h3 className="mt-3 text-xl font-black text-[#071527]">
          Could not load booking requests
        </h3>

        <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
          Make sure the backend is running and your Company Admin token is
          valid.
        </p>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex min-h-72 items-center justify-center px-6 text-center">
      <div>
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5A623]/15 text-[#122B4E]">
          <CalendarDays className="h-7 w-7" />
        </div>

        <h3 className="mt-4 text-xl font-black text-[#071527]">
          No booking requests found
        </h3>

        <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
          Booking requests related to your company will appear here.
        </p>
      </div>
    </div>
  );
}

/* ---------------- Group helpers ---------------- */

function groupPartnerBookingItems(items: BookingItem[]): PartnerBookingGroup[] {
  const map = new Map<string, PartnerBookingGroup>();

  items.forEach((item) => {
    const record = item as AnyRecord;
    const request = record.bookingRequest || null;

    const groupId = String(
      request?.id || item.bookingRequestId || item.bookingId || item.id,
    );

    const current = map.get(groupId);

    if (current) {
      current.items.push(item);
      return;
    }

    map.set(groupId, {
      id: groupId,
      request,
      items: [item],
      createdAt: request?.createdAt || item.createdAt || null,
    });
  });

  return Array.from(map.values()).sort((a, b) => {
    const aTime = new Date(a.createdAt || 0).getTime();
    const bTime = new Date(b.createdAt || 0).getTime();

    return bTime - aTime;
  });
}

function updateGroupItemStatus(
  group: PartnerBookingGroup | null,
  itemId: string,
  status: string,
  note?: string,
): PartnerBookingGroup | null {
  if (!group) return group;

  return {
    ...group,
    items: group.items.map((item) => {
      if (item.id !== itemId) return item;

      return {
        ...item,
        status,
        partnerNotes: note ?? item.partnerNotes,
        rejectionReason: status === "REJECTED" ? note : item.rejectionReason,
      } as BookingItem;
    }),
  };
}

function getPendingItems(group: PartnerBookingGroup) {
  return group.items.filter(
    (item) => normalizeStatus(item.status) === "PENDING",
  );
}

function getGroupStatus(group: PartnerBookingGroup) {
  const requestStatus = pickString(group.request, ["status"]);

  if (requestStatus) return requestStatus;

  const statuses = group.items.map((item) => normalizeStatus(item.status));

  if (statuses.length === 0) return "PENDING_REVIEW";
  if (statuses.every((status) => status === "APPROVED")) return "APPROVED";
  if (statuses.every((status) => status === "REJECTED")) return "REJECTED";
  if (statuses.includes("APPROVED") && statuses.includes("PENDING")) {
    return "PARTIALLY_APPROVED";
  }
  if (statuses.includes("REJECTED") && statuses.includes("PENDING")) {
    return "PARTIALLY_REJECTED";
  }
  if (statuses.includes("PENDING")) return "PENDING_REVIEW";

  return statuses[0] || "PENDING_REVIEW";
}

function getGroupDateRange(group: PartnerBookingGroup) {
  const starts = group.items
    .map((item) => item.startDate)
    .filter(Boolean) as string[];

  const ends = group.items
    .map((item) => item.endDate)
    .filter(Boolean) as string[];

  return {
    startDate: minDate(starts),
    endDate: maxDate(ends),
  };
}

function getGroupTotal(group: PartnerBookingGroup) {
  return group.items.reduce(
    (total, item) => total + getItemNumericPrice(item),
    0,
  );
}

function formatGroupTotal(group: PartnerBookingGroup) {
  const currency = getGroupCurrency(group);
  const total = group.items.reduce((sum, item) => {
    return sum + calculateItemEstimatedTotal(item as AnyRecord);
  }, 0);

  if (total <= 0) return "—";

  return `${formatMoneyNumber(total)} ${currency}`.trim();
}

function getGroupCurrency(group: PartnerBookingGroup) {
  return (
    group.items.find((item) => item.currency)?.currency ||
    (group.items[0] as AnyRecord | undefined)?.billboard?.currency ||
    "USD"
  );
}

function getGroupCreativeAssets(group: PartnerBookingGroup) {
  const assets: CreativeAsset[] = [];

  collectCreativesFromArray(group.request?.creatives, assets);

  group.items.forEach((item) => {
    getCreativeAssetsFromItem(item).forEach((asset) => assets.push(asset));
  });

  return dedupeCreativeAssets(assets);
}

/* ---------------- Customer helpers ---------------- */

function getCustomerName(group: PartnerBookingGroup) {
  return (
    pickString(group.request?.customer, ["fullName", "name"]) ||
    pickString(group.request, ["customerName", "fullName", "name"]) ||
    null
  );
}

function getCustomerCompany(group: PartnerBookingGroup) {
  return pickString(group.request, ["customerCompany", "companyName"]);
}

function getCustomerEmail(group: PartnerBookingGroup) {
  return (
    pickString(group.request?.customer, ["email"]) ||
    pickString(group.request, ["customerEmail", "email"]) ||
    null
  );
}

function getCustomerPhone(group: PartnerBookingGroup) {
  return (
    pickString(group.request?.customer, ["phone", "phoneNumber"]) ||
    pickString(group.request, ["customerPhone", "phone", "phoneNumber"]) ||
    null
  );
}

function getCustomerScope(group: PartnerBookingGroup) {
  return pickString(group.request, ["customerCompanyScope", "companyScope"]);
}

function getCustomerSector(group: PartnerBookingGroup) {
  return pickString(group.request, ["customerSector", "sector"]);
}

function getCustomerNotes(group: PartnerBookingGroup) {
  return pickString(group.request, ["customerNotes", "notes"]);
}

function getCommercialRegistryUrl(group: PartnerBookingGroup) {
  return pickString(group.request, [
    "commercialRegistryUrl",
    "commercialRegistry",
    "commercialRegistryFileUrl",
    "registryUrl",
  ]);
}

/* ---------------- Item helpers ---------------- */

function getBookingItemTitle(item: BookingItem | AnyRecord) {
  if (item.itemType === "OFFER") {
    return item.offer?.title || item.offerId || "Offer";
  }

  if (item.itemType === "ROAD_PACKAGE") {
    return item.roadPackage?.title || item.roadPackageId || "Road package";
  }

  return item.billboard?.title || item.billboardId || "Billboard";
}

function getBookingItemLocation(item: BookingItem | AnyRecord) {
  const source = item.billboard || item.roadPackage;

  return (
    [source?.city, source?.province, source?.country]
      .filter(Boolean)
      .join(", ") ||
    source?.addressText ||
    "Location"
  );
}

function getItemBillboardType(item: BookingItem | AnyRecord) {
  return item.billboard?.type || item.itemType || "BILLBOARD";
}

function getItemSize(item: BookingItem | AnyRecord) {
  const record = item as AnyRecord;
  const billboard = record.billboard || {};

  const width =
    record.widthSnapshot ??
    record.billboardWidthSnapshot ??
    record.width ??
    billboard.width;

  const height =
    record.heightSnapshot ??
    record.billboardHeightSnapshot ??
    record.height ??
    billboard.height;

  if (!width || !height) return "—";

  return `${width} × ${height}`;
}

function formatLighting(item: BookingItem | AnyRecord) {
  const record = item as AnyRecord;
  const billboard = record.billboard || {};
  const currency = record.currency || billboard.currency || "USD";

  if (hasLighting(record)) {
    const lightingPrice = getLightingPrice(record);

    if (lightingPrice > 0) {
      return `Lighting · ${formatMoneyNumber(lightingPrice)} ${currency}`;
    }

    return "With lighting";
  }

  if (hasKnownLightingField(record)) {
    return "No lighting";
  }

  return "—";
}

function getItemNumericPrice(item: BookingItem | AnyRecord) {
  const record = item as AnyRecord;

  const snapshot = toNumber(
    record.priceSnapshot ??
      record.totalPriceSnapshot ??
      record.finalPriceSnapshot ??
      record.bookedPriceSnapshot,
  );

  if (snapshot > 0) return snapshot;

  return calculateItemEstimatedTotal(record);
}

function formatItemPrice(item: BookingItem | AnyRecord) {
  const price = getItemNumericPrice(item);
  const currency = item.currency || item.billboard?.currency || "";

  if (price <= 0) return "—";

  return `${formatMoneyNumber(price)} ${currency}`.trim();
}
function getItemPriceDetails(item: BookingItem | AnyRecord) {
  const record = item as AnyRecord;
  const billboard = record.billboard || {};
  const currency = record.currency || billboard.currency || "USD";

  const snapshot = toNumber(
    record.priceSnapshot ??
      record.totalPriceSnapshot ??
      record.finalPriceSnapshot ??
      record.bookedPriceSnapshot,
  );

  const basePrice = getSelectedBasePrice(record);
  const lightingPrice = getLightingPrice(record);
  const taxRate = getTaxRate(record);
  const taxAmount = basePrice * (taxRate / 100);
  const estimatedTotal = basePrice + lightingPrice + taxAmount;

  return {
    snapshot:
      snapshot > 0 ? `${formatMoneyNumber(snapshot)} ${currency}`.trim() : "—",

    unitPrice:
      basePrice > 0
        ? `${formatMoneyNumber(basePrice)} ${currency}`.trim()
        : "—",

    lighting: hasLighting(record)
      ? lightingPrice > 0
        ? `${formatMoneyNumber(lightingPrice)} ${currency}`.trim()
        : "With lighting"
      : hasKnownLightingField(record)
        ? "No lighting"
        : "—",

    tax: taxRate > 0 ? `${taxRate}%` : "—",

    taxAmount:
      taxAmount > 0
        ? `${formatMoneyNumber(taxAmount)} ${currency}`.trim()
        : "—",

    estimatedTotal:
      estimatedTotal > 0
        ? `${formatMoneyNumber(estimatedTotal)} ${currency}`.trim()
        : "—",
  };
}

function getBillboardsForItem(
  item: BookingItem | AnyRecord,
): BillboardPreview[] {
  const billboards: BillboardPreview[] = [];

  if (item.billboard) {
    billboards.push(normalizeBillboardPreview(item.billboard));
  }

  const offerItems = Array.isArray(item.offer?.items) ? item.offer.items : [];

  offerItems.forEach((offerItem: AnyRecord) => {
    if (offerItem.billboard) {
      billboards.push(normalizeBillboardPreview(offerItem.billboard));
    }
  });

  const packageBillboards = Array.isArray(item.roadPackage?.billboards)
    ? item.roadPackage.billboards
    : [];

  packageBillboards.forEach((billboard: AnyRecord) => {
    billboards.push(normalizeBillboardPreview(billboard));
  });

  return dedupeById(billboards);
}

function normalizeBillboardPreview(billboard: AnyRecord): BillboardPreview {
  const price = Number(
    billboard.price ??
      billboard.localPrice ??
      billboard.internationalPrice ??
      billboard.localFlexPrice ??
      0,
  );

  return {
    id: String(billboard.id || billboard.title || Math.random()),
    title: billboard.title || "Billboard",
    location:
      [billboard.city, billboard.province, billboard.country]
        .filter(Boolean)
        .join(", ") ||
      billboard.addressText ||
      "Location",
    imageUrl: getBillboardImageUrl(billboard),
    type: billboard.type || "BILLBOARD",
    size:
      billboard.width && billboard.height
        ? `${billboard.width} × ${billboard.height}`
        : "—",
    price:
      Number.isFinite(price) && price > 0
        ? `${formatMoneyNumber(price)} ${billboard.currency || ""}`.trim()
        : "—",
  };
}

function getItemPrimaryImage(item: BookingItem | AnyRecord) {
  return (
    getBillboardImageUrl(item.billboard) ||
    getCreativeAssetsFromItem(item)[0]?.url
  );
}

function getBillboardImageUrl(billboard?: AnyRecord | null) {
  if (!billboard) return null;

  const direct = pickString(billboard, [
    "imageUrl",
    "coverImageUrl",
    "mainImageUrl",
    "thumbnailUrl",
  ]);

  if (direct) return direct;

  if (typeof billboard.mainImage === "string") return billboard.mainImage;
  if (billboard.mainImage?.url) return billboard.mainImage.url;

  const media = Array.isArray(billboard.media) ? billboard.media : [];

  const mainMedia = media.find(
    (mediaItem: AnyRecord) => mediaItem.isMain && mediaItem.url,
  );

  if (mainMedia?.url) return mainMedia.url;

  const firstImage = media.find(
    (mediaItem: AnyRecord) =>
      mediaItem.url && normalizeStatus(mediaItem.type) !== "VIDEO",
  );

  if (firstImage?.url) return firstImage.url;

  return media[0]?.url || null;
}

/* ---------------- Creative helpers ---------------- */

function getCreativeAssetsFromItem(item: BookingItem | AnyRecord) {
  const record = item as AnyRecord;
  const assets: CreativeAsset[] = [];

  collectCreativesFromArray(record.creatives, assets, {
    itemId: record.id,
    billboardId: record.billboardId,
    billboardTitle: getBookingItemTitle(record),
  });

  collectCreativeDirectFields(record, assets, {
    itemId: record.id,
    billboardId: record.billboardId,
    billboardTitle: getBookingItemTitle(record),
  });

  getItemInstallationUnits(record).forEach((unit, index) => {
    collectCreativeDirectFields(unit, assets, {
      itemId: record.id,
      billboardId: unit.billboardId || record.billboardId,
      billboardTitle:
        unit.billboard?.title ||
        record.billboard?.title ||
        getBookingItemTitle(record),
      prefix: `unit-${unit.id || index}`,
    });
  });

  return dedupeCreativeAssets(assets);
}

function collectCreativesFromArray(
  creatives: unknown,
  assets: CreativeAsset[],
  fallback: Partial<CreativeAsset> & { prefix?: string } = {},
) {
  if (!Array.isArray(creatives)) return;

  creatives.forEach((creative: AnyRecord, index) => {
    const id = String(
      creative.id ||
        `${fallback.prefix || fallback.itemId || fallback.billboardId || "creative"}-${index}`,
    );

    const billboardTitle =
      creative.billboard?.title || fallback.billboardTitle || "Billboard";

    const imageUrl = pickString(creative, [
      "creativeImageUrl",
      "customerCreativeImageUrl",
      "creativeUrl",
      "imageUrl",
    ]);

    const fileUrl = pickString(creative, [
      "creativeFileUrl",
      "customerCreativeFileUrl",
      "fileUrl",
      "documentUrl",
    ]);

    if (imageUrl) {
      assets.push({
        id: `${id}-image`,
        label: `${billboardTitle} creative image`,
        url: imageUrl,
        type: "IMAGE",
        billboardId: creative.billboardId || fallback.billboardId || null,
        billboardTitle,
        itemId:
          creative.bookingRequestItemId ||
          creative.bookingItemId ||
          fallback.itemId ||
          null,
        customerNotes: creative.customerNotes || null,
      });
    }

    if (fileUrl) {
      assets.push({
        id: `${id}-file`,
        label: `${billboardTitle} creative file`,
        url: fileUrl,
        type: isImageUrl(fileUrl) ? "IMAGE" : "FILE",
        billboardId: creative.billboardId || fallback.billboardId || null,
        billboardTitle,
        itemId:
          creative.bookingRequestItemId ||
          creative.bookingItemId ||
          fallback.itemId ||
          null,
        customerNotes: creative.customerNotes || null,
      });
    }
  });
}

function collectCreativeDirectFields(
  source: AnyRecord,
  assets: CreativeAsset[],
  fallback: Partial<CreativeAsset> & { prefix?: string } = {},
) {
  const imageUrl = pickString(source, [
    "creativeImageUrl",
    "customerCreativeImageUrl",
    "creativeUrl",
    "imageUrl",
  ]);

  const fileUrl = pickString(source, [
    "creativeFileUrl",
    "customerCreativeFileUrl",
    "fileUrl",
    "documentUrl",
  ]);

  const itemId = fallback.itemId || source.id || null;
  const billboardId = fallback.billboardId || source.billboardId || null;
  const billboardTitle =
    fallback.billboardTitle || source.billboard?.title || "Billboard";

  if (imageUrl) {
    assets.push({
      id: `${fallback.prefix || itemId || billboardId || imageUrl}-direct-image`,
      label: `${billboardTitle} creative image`,
      url: imageUrl,
      type: "IMAGE",
      billboardId,
      billboardTitle,
      itemId,
      customerNotes: source.customerNotes || null,
    });
  }

  if (fileUrl) {
    assets.push({
      id: `${fallback.prefix || itemId || billboardId || fileUrl}-direct-file`,
      label: `${billboardTitle} creative file`,
      url: fileUrl,
      type: isImageUrl(fileUrl) ? "IMAGE" : "FILE",
      billboardId,
      billboardTitle,
      itemId,
      customerNotes: source.customerNotes || null,
    });
  }
}

function getItemInstallationUnits(item: AnyRecord) {
  if (Array.isArray(item.installationUnits)) return item.installationUnits;
  if (Array.isArray(item.units)) return item.units;
  if (item.installationUnit) return [item.installationUnit];
  if (item.unit) return [item.unit];

  return [];
}

function dedupeCreativeAssets(assets: CreativeAsset[]) {
  const seen = new Set<string>();

  return assets.filter((asset) => {
    const key = `${asset.url}-${asset.itemId || ""}-${asset.billboardId || ""}`;

    if (seen.has(key)) return false;

    seen.add(key);

    return true;
  });
}

/* ---------------- General helpers ---------------- */

function formatBookingItemType(type?: string | null) {
  return formatEnumLabel(type || "Item");
}

function normalizeStatus(status?: string | null) {
  return (status || "PENDING").toUpperCase();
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

  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  }).format(date);
}

function minDate(values: string[]) {
  if (values.length === 0) return undefined;

  return values.reduce((min, value) =>
    new Date(value).getTime() < new Date(min).getTime() ? value : min,
  );
}

function maxDate(values: string[]) {
  if (values.length === 0) return undefined;

  return values.reduce((max, value) =>
    new Date(value).getTime() > new Date(max).getTime() ? value : max,
  );
}

function getDurationLabel(startDate?: string | null, endDate?: string | null) {
  if (!startDate || !endDate) return "—";

  const start = new Date(startDate).getTime();
  const end = new Date(endDate).getTime();

  if (Number.isNaN(start) || Number.isNaN(end)) return "—";

  const days = Math.max(1, Math.ceil((end - start) / 86_400_000) + 1);

  return `${days} day${days === 1 ? "" : "s"}`;
}

function formatMoneyNumber(value: number) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value);
}

function isImageUrl(url: string) {
  return /\.(png|jpe?g|webp|gif|svg)$/i.test(url.split("?")[0] || "");
}

function pickString(source: unknown, keys: string[]) {
  if (!source || typeof source !== "object") return null;

  const record = source as AnyRecord;

  for (const key of keys) {
    const value = record[key];

    if (typeof value === "string" && value.trim()) {
      return value;
    }
  }

  return null;
}

function dedupeById<T extends { id?: string | null }>(items: T[]) {
  const seen = new Set<string>();

  return items.filter((item, index) => {
    const key = item.id || `index-${index}`;

    if (seen.has(key)) return false;

    seen.add(key);

    return true;
  });
}

function calculateItemEstimatedTotal(item: BookingItem | AnyRecord) {
  const record = item as AnyRecord;

  const explicitTotal = toNumber(
    record.totalPriceSnapshot ??
      record.finalPriceSnapshot ??
      record.bookedTotalSnapshot,
  );

  if (explicitTotal > 0) return explicitTotal;

  const basePrice = getSelectedBasePrice(record);
  const lightingPrice = getLightingPrice(record);
  const taxRate = getTaxRate(record);
  const taxAmount = basePrice * (taxRate / 100);

  return basePrice + lightingPrice + taxAmount;
}

function getSelectedBasePrice(item: AnyRecord) {
  const billboard = item.billboard || {};
  const booking = item.bookingRequest || {};
  const scope = normalizeStatus(
    booking.customerCompanyScope || item.customerCompanyScope || "",
  );

  const snapshot = toNumber(
    item.basePriceSnapshot ??
      item.unitPriceSnapshot ??
      item.priceBeforeAddonsSnapshot,
  );

  if (snapshot > 0) return snapshot;

  if (scope === "INTERNATIONAL") {
    return toNumber(
      item.internationalPriceSnapshot ??
        billboard.internationalPriceSnapshot ??
        billboard.internationalPrice ??
        billboard.price,
    );
  }

  if (billboard.type === "PRINTED") {
    const printedSubtype = normalizeStatus(
      item.printedSubtypeSnapshot ||
        item.printedSubtype ||
        billboard.printedSubtype ||
        "FLEX",
    );

    const localFlex = toNumber(
      billboard.localFlexPrice ?? billboard.localPrice ?? billboard.price,
    );

    const internationalFlex = toNumber(
      billboard.internationalFlexPrice ??
        billboard.internationalPrice ??
        billboard.price,
    );

    const localStandard =
      localFlex + toNumber(billboard.localStandardAddedValue);

    const internationalStandard =
      internationalFlex + toNumber(billboard.internationalStandardAddedValue);

    if (scope === "INTERNATIONAL") {
      return printedSubtype === "STANDARD" || printedSubtype === "REFLECTED"
        ? internationalStandard
        : internationalFlex;
    }

    return printedSubtype === "STANDARD" || printedSubtype === "REFLECTED"
      ? localStandard
      : localFlex;
  }

  return toNumber(
    item.localPriceSnapshot ??
      billboard.localPriceSnapshot ??
      billboard.localPrice ??
      billboard.price,
  );
}

function getLightingPrice(item: AnyRecord) {
  const billboard = item.billboard || {};

  return toNumber(
    item.lightingPriceSnapshot ??
      item.lightingPrice ??
      billboard.lightingPriceSnapshot ??
      billboard.lightingPrice,
  );
}

function getTaxRate(item: AnyRecord) {
  const billboard = item.billboard || {};

  return toNumber(
    item.taxRatePercentSnapshot ??
      item.taxRatePercent ??
      billboard.taxRatePercentSnapshot ??
      billboard.taxRatePercent,
  );
}

function hasLighting(item: AnyRecord) {
  const billboard = item.billboard || {};

  const raw =
    item.hasLightingSnapshot ??
    item.hasLighting ??
    item.lightingEnabled ??
    billboard.hasLightingSnapshot ??
    billboard.hasLighting ??
    billboard.lightingEnabled;

  if (typeof raw === "boolean") return raw;
  if (typeof raw === "string") {
    return ["true", "1", "yes", "with_lighting"].includes(raw.toLowerCase());
  }

  return getLightingPrice(item) > 0;
}

function hasKnownLightingField(item: AnyRecord) {
  const billboard = item.billboard || {};

  return (
    item.hasLightingSnapshot !== undefined ||
    item.hasLighting !== undefined ||
    item.lightingEnabled !== undefined ||
    billboard.hasLightingSnapshot !== undefined ||
    billboard.hasLighting !== undefined ||
    billboard.lightingEnabled !== undefined ||
    getLightingPrice(item) > 0
  );
}

function toNumber(value: unknown) {
  const numeric = Number(value ?? 0);

  return Number.isFinite(numeric) ? numeric : 0;
}
