"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import {
  Archive,
  CheckCircle2,
  CheckSquare2,
  Eye,
  Layers3,
  Loader2,
  MapPin,
  PackagePlus,
  RadioTower,
  Search,
  Square,
  Timer,
  XCircle,
} from "lucide-react";

import { useRouter } from "next/navigation";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { GlassCard } from "@/components/ui/GlassCard";
import { SelectField } from "@/components/ui/SelectField";
import { StatCard } from "@/components/ui/StatCard";
import type { Billboard } from "@/types/billboard";
import { getBillboardCoverImage } from "@/lib/billboard";
import {
  useAdminBillboardsQuery,
  useApproveBillboardMutation,
  useArchiveBillboardMutation,
} from "@/features/billboards/admin-billboards.hooks";
import { routes } from "@/constants/routes";
import { RejectBillboardModal } from "@/features/billboards/components/RejectBillboardModal";
import { AdminBillboardDetailsModal } from "@/features/billboards/components/AdminBillboardDetailsModal";
import { formatBillboardTotalPrice } from "@/lib/billboard-display";
import {
  getInventoryItemBillboards,
  groupBillboardsForInventory,
  inventoryItemMatchesSearch,
  type BillboardInventoryItem,
} from "@/lib/billboard-inventory-groups";

const AdminBillboardsMap = dynamic(
  () =>
    import("@/features/billboards/components/AdminBillboardsMap").then(
      (mod) => mod.AdminBillboardsMap,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-[430px] items-center justify-center rounded-[1.25rem] bg-[#071527] text-sm font-bold text-white">
        Loading map...
      </div>
    ),
  },
);

type RoadPackageInventoryItem = Extract<
  BillboardInventoryItem,
  { kind: "roadPackage" }
>;

const statusOptions = [
  {
    label: "All statuses",
    value: "ALL",
    description: "Show every billboard",
  },
  {
    label: "Pending",
    value: "PENDING",
    description: "Waiting for admin review",
  },
  {
    label: "Submitted",
    value: "SUBMITTED",
    description: "Submitted by company",
  },
  {
    label: "Approved",
    value: "APPROVED",
    description: "Visible on public map",
  },
  {
    label: "Rejected",
    value: "REJECTED",
    description: "Returned to partner",
  },
  {
    label: "Archived",
    value: "ARCHIVED",
    description: "Hidden from active workflow",
  },
];

const REVIEW_STATUSES = ["PENDING", "SUBMITTED", "PENDING_APPROVAL"];

function normalizeStatus(status?: string | null) {
  return String(status || "PENDING").toUpperCase();
}

function canApproveBillboard(billboard: Billboard) {
  return REVIEW_STATUSES.includes(normalizeStatus(billboard.status));
}

function getApproveReadyIdsFromItem(item: BillboardInventoryItem) {
  return getInventoryItemBillboards(item)
    .filter(canApproveBillboard)
    .map((billboard) => billboard.id);
}

function billboardMatchesStatusFilter(
  billboard: Billboard,
  statusFilter: string,
) {
  const currentStatus = normalizeStatus(billboard.status);

  return (
    statusFilter === "ALL" ||
    currentStatus === statusFilter ||
    (statusFilter === "PENDING" && REVIEW_STATUSES.includes(currentStatus))
  );
}

function billboardMatchesAdminSearch(billboard: Billboard, value: string) {
  if (!value) return true;

  return (
    billboard.title?.toLowerCase().includes(value) ||
    billboard.city?.toLowerCase().includes(value) ||
    billboard.province?.toLowerCase().includes(value) ||
    billboard.country?.toLowerCase().includes(value) ||
    billboard.status?.toLowerCase().includes(value) ||
    billboard.company?.name?.toLowerCase().includes(value) ||
    billboard.companyId?.toLowerCase().includes(value) ||
    billboard.type?.toLowerCase().includes(value)
  );
}

export default function SuperAdminBillboardsPage() {
  const router = useRouter();
  const [page] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBulkApproving, setIsBulkApproving] = useState(false);

  const [selectedBillboard, setSelectedBillboard] = useState<Billboard | null>(
    null,
  );

  const [detailsBillboard, setDetailsBillboard] = useState<Billboard | null>(
    null,
  );

  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);

  const billboardsQuery = useAdminBillboardsQuery({
    page,
    limit: 100,
  });

  const approveMutation = useApproveBillboardMutation();
  const archiveMutation = useArchiveBillboardMutation();

  const billboards = billboardsQuery.data?.data ?? [];
  const meta = billboardsQuery.data?.meta;

  const inventoryItems = useMemo(() => {
    return groupBillboardsForInventory(billboards);
  }, [billboards]);

  const filteredInventoryItems = useMemo(() => {
    const value = search.trim().toLowerCase();

    return inventoryItems.filter((item) => {
      const itemBillboards = getInventoryItemBillboards(item);

      const matchesSearch =
        !value ||
        inventoryItemMatchesSearch(item, search) ||
        itemBillboards.some((billboard) =>
          billboardMatchesAdminSearch(billboard, value),
        );

      const matchesStatus = itemBillboards.some((billboard) =>
        billboardMatchesStatusFilter(billboard, statusFilter),
      );

      return matchesSearch && matchesStatus;
    });
  }, [inventoryItems, search, statusFilter]);

  const filteredBillboards = useMemo(() => {
    const value = search.trim().toLowerCase();

    return filteredInventoryItems
      .flatMap(getInventoryItemBillboards)
      .filter((billboard) => {
        return (
          billboardMatchesStatusFilter(billboard, statusFilter) &&
          billboardMatchesAdminSearch(billboard, value)
        );
      });
  }, [filteredInventoryItems, search, statusFilter]);

  const pendingBillboards = useMemo(() => {
    return billboards.filter(canApproveBillboard);
  }, [billboards]);

  const filteredPendingInventoryItems = useMemo(() => {
    return filteredInventoryItems.filter((item) =>
      getInventoryItemBillboards(item).some(canApproveBillboard),
    );
  }, [filteredInventoryItems]);

  const filteredPendingBillboards = useMemo(() => {
    return filteredInventoryItems
      .flatMap(getInventoryItemBillboards)
      .filter(canApproveBillboard);
  }, [filteredInventoryItems]);

  const approveReadyIds = useMemo(() => {
    return filteredPendingBillboards.map((billboard) => billboard.id);
  }, [filteredPendingBillboards]);

  const selectedApproveReadyIds = useMemo(() => {
    return selectedIds.filter((id) => approveReadyIds.includes(id));
  }, [selectedIds, approveReadyIds]);

  const allApproveReadySelected =
    approveReadyIds.length > 0 &&
    selectedApproveReadyIds.length === approveReadyIds.length;

  useEffect(() => {
    setSelectedIds((current) =>
      current.filter((id) => approveReadyIds.includes(id)),
    );
  }, [approveReadyIds]);

  const approvedBillboards = billboards.filter(
    (item) => normalizeStatus(item.status) === "APPROVED",
  );

  const rejectedBillboards = billboards.filter(
    (item) => normalizeStatus(item.status) === "REJECTED",
  );

  const archivedBillboards = billboards.filter(
    (item) => normalizeStatus(item.status) === "ARCHIVED",
  );

  function openDetails(billboard: Billboard) {
    setDetailsBillboard(billboard);
    setIsDetailsModalOpen(true);
  }

  function openRejectModal(billboard: Billboard) {
    setSelectedBillboard(billboard);
    setIsRejectModalOpen(true);
  }

  function toggleBillboardSelection(billboardId: string) {
    setSelectedIds((current) =>
      current.includes(billboardId)
        ? current.filter((id) => id !== billboardId)
        : [...current, billboardId],
    );
  }

  function toggleInventoryItemSelection(item: BillboardInventoryItem) {
    const ids = getApproveReadyIdsFromItem(item);

    if (ids.length === 0) return;

    setSelectedIds((current) => {
      const allSelected = ids.every((id) => current.includes(id));

      if (allSelected) {
        return current.filter((id) => !ids.includes(id));
      }

      return Array.from(new Set([...current, ...ids]));
    });
  }

  function isInventoryItemSelected(item: BillboardInventoryItem) {
    const ids = getApproveReadyIdsFromItem(item);

    return ids.length > 0 && ids.every((id) => selectedIds.includes(id));
  }

  function toggleSelectAllApproveReady() {
    setSelectedIds((current) => {
      if (allApproveReadySelected) {
        return current.filter((id) => !approveReadyIds.includes(id));
      }

      return Array.from(new Set([...current, ...approveReadyIds]));
    });
  }

  async function handleApprove(billboard: Billboard) {
    if (!canApproveBillboard(billboard)) return;

    await approveMutation.mutateAsync(billboard.id);

    setSelectedIds((current) => current.filter((id) => id !== billboard.id));
  }

  async function handleApproveRoadPackage(item: RoadPackageInventoryItem) {
    const ids = getApproveReadyIdsFromItem(item);

    if (ids.length === 0) return;

    const confirmed = window.confirm(
      `Approve ${ids.length} billboard${ids.length > 1 ? "s" : ""} from "${item.title}"?`,
    );

    if (!confirmed) return;

    const results = await Promise.allSettled(
      ids.map((billboardId) => approveMutation.mutateAsync(billboardId)),
    );

    const failedCount = results.filter(
      (result) => result.status === "rejected",
    ).length;

    if (failedCount > 0) {
      window.alert(
        `${failedCount} billboard${failedCount > 1 ? "s" : ""} could not be approved. Please try again.`,
      );
    }

    setSelectedIds((current) => current.filter((id) => !ids.includes(id)));
  }

  async function handleBulkApprove() {
    if (selectedApproveReadyIds.length === 0) return;

    const confirmed = window.confirm(
      `Approve ${selectedApproveReadyIds.length} billboard${
        selectedApproveReadyIds.length > 1 ? "s" : ""
      }?`,
    );

    if (!confirmed) return;

    setIsBulkApproving(true);

    try {
      const results = await Promise.allSettled(
        selectedApproveReadyIds.map((billboardId) =>
          approveMutation.mutateAsync(billboardId),
        ),
      );

      const failedCount = results.filter(
        (result) => result.status === "rejected",
      ).length;

      if (failedCount > 0) {
        window.alert(
          `${failedCount} billboard${
            failedCount > 1 ? "s" : ""
          } could not be approved. Please try again.`,
        );
      }

      setSelectedIds([]);
    } finally {
      setIsBulkApproving(false);
    }
  }

  async function handleArchive(billboard: Billboard) {
    const confirmed = window.confirm(`Archive "${billboard.title}"?`);

    if (!confirmed) return;

    await archiveMutation.mutateAsync(billboard.id);

    setSelectedIds((current) => current.filter((id) => id !== billboard.id));
  }

  async function handleArchiveRoadPackage(item: RoadPackageInventoryItem) {
    const confirmed = window.confirm(
      `Archive "${item.title}" and its ${item.billboards.length} billboard${
        item.billboards.length > 1 ? "s" : ""
      }?`,
    );

    if (!confirmed) return;

    const results = await Promise.allSettled(
      item.billboards.map((billboard) =>
        archiveMutation.mutateAsync(billboard.id),
      ),
    );

    const failedCount = results.filter(
      (result) => result.status === "rejected",
    ).length;

    if (failedCount > 0) {
      window.alert(
        `${failedCount} billboard${failedCount > 1 ? "s" : ""} could not be archived. Please try again.`,
      );
    }

    setSelectedIds((current) =>
      current.filter(
        (id) => !item.billboards.some((billboard) => billboard.id === id),
      ),
    );
  }

  return (
    <DashboardShell
      variant="super-admin"
      title="Admin Billboards"
      description="Review company listings, approve public visibility, and monitor approved map inventory."
    >
      <RejectBillboardModal
        open={isRejectModalOpen}
        billboard={selectedBillboard}
        onClose={() => {
          setIsRejectModalOpen(false);
          setSelectedBillboard(null);
        }}
      />

      <AdminBillboardDetailsModal
        open={isDetailsModalOpen}
        billboard={detailsBillboard}
        onClose={() => {
          setIsDetailsModalOpen(false);
          setDetailsBillboard(null);
        }}
        onReject={(billboard) => {
          setIsDetailsModalOpen(false);
          setDetailsBillboard(null);
          setSelectedBillboard(billboard);
          setIsRejectModalOpen(true);
        }}
      />

      <div className="space-y-4">
        <section className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
          <StatCard
            title="Total Billboards"
            value={String(meta?.total ?? billboards.length)}
            description="All listings"
            icon={RadioTower}
            tone="navy"
          />

          <StatCard
            title="Pending Review"
            value={String(pendingBillboards.length)}
            description="Need decision"
            icon={Timer}
            tone="orange"
          />

          <StatCard
            title="Approved"
            value={String(approvedBillboards.length)}
            description="Public locations"
            icon={CheckCircle2}
            tone="green"
          />

          <StatCard
            title="Rejected"
            value={String(rejectedBillboards.length)}
            description="Returned items"
            icon={XCircle}
            tone="blue"
          />

          <StatCard
            title="Archived"
            value={String(archivedBillboards.length)}
            description="Hidden inventory"
            icon={Archive}
            tone="navy"
          />

          <StatCard
            title="Visible Results"
            value={String(filteredInventoryItems.length)}
            description="Current filter"
            icon={Layers3}
            tone="blue"
          />
        </section>

        <GlassCard className="overflow-hidden rounded-[1.5rem] p-0">
          <section className="border-b border-slate-200/70 px-4 py-4 sm:px-5">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
              <div className="min-w-0">
                <p className="text-[11px] font-black uppercase tracking-[0.3em] text-[#F5A623]">
                  Approval Command Center
                </p>

                <h2 className="mt-2 text-xl font-black tracking-tight text-[#071527] sm:text-2xl">
                  Review company billboard submissions
                </h2>

                <p className="mt-1 max-w-3xl text-sm leading-6 text-[#60728D]">
                  Inspect pending locations, approve public visibility, reject
                  invalid submissions, and monitor billboard coverage from one
                  clean workspace.
                </p>
              </div>

              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => router.push(routes.superAdmin.offers)}
                    className="inline-flex items-center gap-2 rounded-full border border-[#4C7CD7]/40 bg-gradient-to-r from-[#1D457C] via-[#122B4E] to-[#08204A] px-6 py-3 text-sm font-black text-white shadow-[0_18px_45px_-22px_rgba(18,43,78,0.95)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_24px_60px_-22px_rgba(18,43,78,0.95)]"
                  >
                    <PackagePlus className="h-4 w-4" />
                    View offers
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section className="grid max-h-[540px] grid-cols-1 lg:grid-cols-[370px_minmax(0,1fr)] xl:grid-cols-[410px_minmax(0,1fr)]">
            <aside className="order-2 flex max-h-[540px] flex-col border-t border-slate-200/70 bg-white/40 lg:order-1 lg:border-r lg:border-t-0">
              <div className="border-b border-slate-200/70 px-4 py-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-black text-[#071527]">
                      Review queue
                    </h3>

                    <p className="mt-1 text-sm text-[#60728D]">
                      Pending and newly submitted billboards
                    </p>
                  </div>

                  <span className="shrink-0 rounded-[1rem] bg-[#F5A623]/15 px-3 py-2 text-xs font-black text-[#122B4E]">
                    {pendingBillboards.length} pending
                  </span>
                </div>

                {filteredPendingBillboards.length > 0 && (
                  <div className="mt-3 rounded-[1rem] border border-[#F5A623]/25 bg-[#FFF7E8]/95 p-3">
                    <button
                      type="button"
                      onClick={toggleSelectAllApproveReady}
                      className="flex w-full items-center gap-2 text-left text-sm font-black text-[#122B4E]"
                    >
                      {allApproveReadySelected ? (
                        <CheckSquare2 className="h-5 w-5 shrink-0 text-[#F5A623]" />
                      ) : (
                        <Square className="h-5 w-5 shrink-0 text-[#60728D]" />
                      )}

                      <span>
                        {allApproveReadySelected
                          ? "Unselect all pending billboards"
                          : `Select all pending billboards (${filteredPendingBillboards.length})`}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleBulkApprove}
                      disabled={
                        selectedApproveReadyIds.length === 0 || isBulkApproving
                      }
                      className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-[1rem] bg-[#122B4E] px-4 py-2.5 text-sm font-black text-white shadow-lg shadow-[#122B4E]/20 transition hover:-translate-y-0.5 hover:bg-[#0d213d] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isBulkApproving ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4" />
                      )}
                      Approve selected ({selectedApproveReadyIds.length})
                    </button>
                  </div>
                )}
              </div>

              <div className="sela-scrollbar flex-1 space-y-2.5 overflow-y-auto p-3">
                {billboardsQuery.isLoading && (
                  <div className="flex min-h-[300px] items-center justify-center rounded-[1.25rem] bg-white/70">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#122B4E]">
                      <Loader2 className="h-5 w-5 animate-spin text-[#F5A623]" />
                      Loading billboards...
                    </div>
                  </div>
                )}

                {!billboardsQuery.isLoading &&
                  filteredPendingInventoryItems.length === 0 && (
                    <div className="flex min-h-[300px] items-center justify-center rounded-[1.25rem] border border-dashed border-slate-200 bg-white/70 p-5 text-center">
                      <div>
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600">
                          <CheckCircle2 className="h-7 w-7" />
                        </div>

                        <h4 className="mt-4 font-black text-[#071527]">
                          No pending reviews
                        </h4>

                        <p className="mt-2 text-sm leading-6 text-slate-500">
                          All submitted billboards have already been handled.
                        </p>
                      </div>
                    </div>
                  )}

                {!billboardsQuery.isLoading &&
                  filteredPendingInventoryItems.map((item) =>
                    item.kind === "roadPackage" ? (
                      <ReviewQueuePackageCard
                        key={item.id}
                        item={item}
                        selected={isInventoryItemSelected(item)}
                        onToggleSelect={() =>
                          toggleInventoryItemSelection(item)
                        }
                        onOpen={() => openDetails(item.representative)}
                      />
                    ) : (
                      <ReviewQueueCard
                        key={item.billboard.id}
                        billboard={item.billboard}
                        selected={selectedIds.includes(item.billboard.id)}
                        onToggleSelect={() =>
                          toggleBillboardSelection(item.billboard.id)
                        }
                        onOpen={() => openDetails(item.billboard)}
                      />
                    ),
                  )}
              </div>
            </aside>

            <div className="order-1 max-h-[540px] p-3 sm:p-4 lg:order-2">
              <div className="relative h-full min-h-[430px] overflow-hidden rounded-[1.25rem] border border-slate-200 bg-[#E9EEF5]">
                <div className="absolute right-4 top-4 z-10 rounded-full bg-[#122B4E] px-4 py-2 text-sm font-black text-white shadow-lg shadow-[#122B4E]/20">
                  {billboards.length} locations
                </div>

                <AdminBillboardsMap
                  billboards={billboards}
                  onViewBillboard={openDetails}
                />
              </div>
            </div>
          </section>
        </GlassCard>

        <GlassCard className="rounded-[1.5rem] p-0">
          <section className="border-b border-slate-200/70 px-4 py-4 sm:px-5">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
              <div>
                <p className="text-[11px] font-black uppercase tracking-[0.3em] text-[#F5A623]">
                  Full Inventory
                </p>

                <h2 className="mt-2 text-xl font-black tracking-tight text-[#071527] sm:text-2xl">
                  All billboards
                </h2>

                <p className="mt-1 max-w-3xl text-sm leading-6 text-[#60728D]">
                  Search, filter, inspect, approve, reject, or archive every
                  billboard submitted by partner companies.
                </p>
              </div>
            </div>
          </section>

          <section className="px-3 py-3 sm:px-4 sm:py-4">
            <div className="mb-3 grid gap-3 lg:grid-cols-[1fr_280px]">
              <div className="flex items-center gap-2 rounded-[1rem] border border-slate-200/80 bg-white px-3 py-2.5 shadow-sm transition focus-within:border-[#F5A623]/50">
                <Search className="h-4 w-4 shrink-0 text-slate-400" />

                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by title, city, company, type, or status..."
                  className="w-full bg-transparent text-sm font-semibold text-[#071527] outline-none placeholder:text-slate-400"
                />
              </div>

              <SelectField
                value={statusFilter}
                onChange={setStatusFilter}
                options={statusOptions}
              />
            </div>

            {filteredPendingBillboards.length > 0 && (
              <div className="sticky top-3 z-20 mb-3 flex flex-col gap-3 rounded-[1.15rem] border border-[#F5A623]/25 bg-[#FFF7E8]/95 p-3 shadow-sm backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={toggleSelectAllApproveReady}
                  className="inline-flex items-center gap-2 text-left text-sm font-black text-[#122B4E]"
                >
                  {allApproveReadySelected ? (
                    <CheckSquare2 className="h-5 w-5 shrink-0 text-[#F5A623]" />
                  ) : (
                    <Square className="h-5 w-5 shrink-0 text-[#60728D]" />
                  )}

                  <span>
                    {allApproveReadySelected
                      ? "Unselect all pending billboards"
                      : `Select all pending billboards (${filteredPendingBillboards.length})`}
                  </span>
                </button>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <p className="text-xs font-bold text-[#60728D]">
                    {selectedApproveReadyIds.length} selected
                  </p>

                  <button
                    type="button"
                    onClick={handleBulkApprove}
                    disabled={
                      selectedApproveReadyIds.length === 0 || isBulkApproving
                    }
                    className="inline-flex items-center justify-center gap-2 rounded-[1rem] bg-[#122B4E] px-4 py-2.5 text-sm font-black text-white shadow-lg shadow-[#122B4E]/20 transition hover:-translate-y-0.5 hover:bg-[#0d213d] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isBulkApproving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" />
                    )}
                    Approve selected
                  </button>
                </div>
              </div>
            )}

            <div className="overflow-hidden rounded-[1.25rem] border border-slate-200/80 bg-white/60">
              {billboardsQuery.isLoading && (
                <div className="flex min-h-64 items-center justify-center px-6">
                  <div className="flex items-center gap-3 rounded-2xl border border-white/80 bg-white px-5 py-4 shadow-sm">
                    <Loader2 className="h-5 w-5 animate-spin text-[#F5A623]" />

                    <p className="text-sm font-bold text-[#122B4E]">
                      Loading billboards...
                    </p>
                  </div>
                </div>
              )}

              {billboardsQuery.isError && (
                <div className="flex min-h-64 items-center justify-center px-6 text-center">
                  <div>
                    <h3 className="text-xl font-black text-[#071527]">
                      Could not load billboards
                    </h3>

                    <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                      Make sure the backend is running and your Super Admin
                      token is valid.
                    </p>
                  </div>
                </div>
              )}

              {!billboardsQuery.isLoading &&
                !billboardsQuery.isError &&
                filteredInventoryItems.length === 0 && (
                  <div className="flex min-h-64 items-center justify-center px-6 text-center">
                    <div>
                      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5A623]/15 text-[#122B4E]">
                        <RadioTower className="h-7 w-7" />
                      </div>

                      <h3 className="mt-4 text-xl font-black text-[#071527]">
                        No billboards found
                      </h3>

                      <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                        Try changing the search term or status filter.
                      </p>
                    </div>
                  </div>
                )}

              {!billboardsQuery.isLoading &&
                !billboardsQuery.isError &&
                filteredInventoryItems.length > 0 && (
                  <>
                    <div className="hidden overflow-x-auto lg:block">
                      <table className="w-full min-w-[1180px] text-left">
                        <thead>
                          <tr className="border-b border-slate-100 bg-[#F7F9FC]">
                            <TableHead className="w-[52px]">
                              <button
                                type="button"
                                onClick={toggleSelectAllApproveReady}
                                disabled={approveReadyIds.length === 0}
                                className="flex h-9 w-9 items-center justify-center rounded-[0.8rem] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                                aria-label="Select all pending billboards"
                              >
                                {allApproveReadySelected ? (
                                  <CheckSquare2 className="h-5 w-5 text-[#F5A623]" />
                                ) : (
                                  <Square className="h-5 w-5 text-slate-400" />
                                )}
                              </button>
                            </TableHead>

                            <TableHead>Billboard</TableHead>
                            <TableHead>Location</TableHead>
                            <TableHead>Company</TableHead>
                            <TableHead>Price</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">
                              Actions
                            </TableHead>
                          </tr>
                        </thead>

                        <tbody>
                          {filteredInventoryItems.map((item) =>
                            item.kind === "roadPackage" ? (
                              <RoadPackageTableRow
                                key={item.id}
                                item={item}
                                selected={isInventoryItemSelected(item)}
                                onToggleSelect={() =>
                                  toggleInventoryItemSelection(item)
                                }
                                onView={() => openDetails(item.representative)}
                                onApprove={() => handleApproveRoadPackage(item)}
                                onReject={() =>
                                  openRejectModal(item.representative)
                                }
                                onArchive={() => handleArchiveRoadPackage(item)}
                                approveLoading={
                                  approveMutation.isPending || isBulkApproving
                                }
                                archiveLoading={archiveMutation.isPending}
                              />
                            ) : (
                              <BillboardTableRow
                                key={item.billboard.id}
                                billboard={item.billboard}
                                selected={selectedIds.includes(
                                  item.billboard.id,
                                )}
                                onToggleSelect={() =>
                                  toggleBillboardSelection(item.billboard.id)
                                }
                                onView={() => openDetails(item.billboard)}
                                onApprove={() => handleApprove(item.billboard)}
                                onReject={() => openRejectModal(item.billboard)}
                                onArchive={() => handleArchive(item.billboard)}
                                approveLoading={
                                  approveMutation.isPending || isBulkApproving
                                }
                                archiveLoading={archiveMutation.isPending}
                              />
                            ),
                          )}
                        </tbody>
                      </table>
                    </div>

                    <div className="grid gap-3 p-3 lg:hidden">
                      {filteredInventoryItems.map((item) =>
                        item.kind === "roadPackage" ? (
                          <RoadPackageMobileCard
                            key={item.id}
                            item={item}
                            selected={isInventoryItemSelected(item)}
                            onToggleSelect={() =>
                              toggleInventoryItemSelection(item)
                            }
                            onView={() => openDetails(item.representative)}
                            onApprove={() => handleApproveRoadPackage(item)}
                            onReject={() =>
                              openRejectModal(item.representative)
                            }
                            onArchive={() => handleArchiveRoadPackage(item)}
                            approveLoading={
                              approveMutation.isPending || isBulkApproving
                            }
                            archiveLoading={archiveMutation.isPending}
                          />
                        ) : (
                          <MobileBillboardCard
                            key={item.billboard.id}
                            billboard={item.billboard}
                            selected={selectedIds.includes(item.billboard.id)}
                            onToggleSelect={() =>
                              toggleBillboardSelection(item.billboard.id)
                            }
                            onView={() => openDetails(item.billboard)}
                            onApprove={() => handleApprove(item.billboard)}
                            onReject={() => openRejectModal(item.billboard)}
                            onArchive={() => handleArchive(item.billboard)}
                            approveLoading={
                              approveMutation.isPending || isBulkApproving
                            }
                            archiveLoading={archiveMutation.isPending}
                          />
                        ),
                      )}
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

function ReviewQueuePackageCard({
  item,
  selected,
  onToggleSelect,
  onOpen,
}: {
  item: RoadPackageInventoryItem;
  selected: boolean;
  onToggleSelect: () => void;
  onOpen: () => void;
}) {
  const representative = item.representative;
  const readyCount = item.billboards.filter(canApproveBillboard).length;

  return (
    <div
      className={`group rounded-[1.15rem] border p-3 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#F5A623]/60 hover:bg-[#FFF7E8] hover:shadow-md ${
        selected
          ? "border-[#F5A623]/50 bg-[#F5A623]/10"
          : "border-[#F5A623]/30 bg-[#FFF7E8]/80"
      }`}
    >
      <div className="flex items-start gap-3">
        {readyCount > 0 && (
          <button
            type="button"
            onClick={onToggleSelect}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[0.9rem] border border-slate-200 bg-white transition hover:border-[#F5A623] hover:bg-[#F5A623]/10"
            aria-label="Select road package"
          >
            {selected ? (
              <CheckSquare2 className="h-5 w-5 text-[#F5A623]" />
            ) : (
              <Square className="h-5 w-5 text-slate-400" />
            )}
          </button>
        )}

        <button
          type="button"
          onClick={onOpen}
          className="flex min-w-0 flex-1 items-start gap-3 text-left"
        >
          <BillboardThumb billboard={representative} />

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <h4 className="line-clamp-1 text-sm font-black text-[#071527]">
                {item.title}
              </h4>

              <span className="rounded-full bg-[#122B4E] px-2.5 py-1 text-[10px] font-black text-white">
                {item.billboards.length} boards
              </span>
            </div>

            <p className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-500">
              <MapPin className="h-4 w-4 shrink-0 text-[#F5A623]" />
              <span className="line-clamp-1">
                {representative.city || "Unknown city"}
              </span>
            </p>

            <p className="mt-2 line-clamp-1 text-sm font-black text-[#2D4F7F]">
              {representative.company?.name ||
                representative.companyId ||
                "No company"}
            </p>

            <p className="mt-1 text-[11px] font-bold text-slate-400">
              Road package · {readyCount} pending
            </p>
          </div>
        </button>
      </div>
    </div>
  );
}

function ReviewQueueCard({
  billboard,
  selected,
  onToggleSelect,
  onOpen,
}: {
  billboard: Billboard;
  selected: boolean;
  onToggleSelect: () => void;
  onOpen: () => void;
}) {
  return (
    <div
      className={`group rounded-[1.15rem] border p-3 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#F5A623]/60 hover:bg-white hover:shadow-md ${
        selected
          ? "border-[#F5A623]/50 bg-[#F5A623]/10"
          : "border-slate-200/80 bg-white/85"
      }`}
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={onToggleSelect}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[0.9rem] border border-slate-200 bg-white transition hover:border-[#F5A623] hover:bg-[#F5A623]/10"
          aria-label="Select billboard"
        >
          {selected ? (
            <CheckSquare2 className="h-5 w-5 text-[#F5A623]" />
          ) : (
            <Square className="h-5 w-5 text-slate-400" />
          )}
        </button>

        <button
          type="button"
          onClick={onOpen}
          className="flex min-w-0 flex-1 items-start gap-3 text-left"
        >
          <BillboardThumb billboard={billboard} />

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <h4 className="line-clamp-1 text-sm font-black text-[#071527]">
                {billboard.title}
              </h4>

              <StatusBadge status={billboard.status || "PENDING"} />
            </div>

            <p className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-500">
              <MapPin className="h-4 w-4 shrink-0 text-[#F5A623]" />
              <span className="line-clamp-1">
                {billboard.city || "Unknown city"}
              </span>
            </p>

            <p className="mt-2 line-clamp-1 text-sm font-black text-[#2D4F7F]">
              {billboard.company?.name || billboard.companyId || "No company"}
            </p>
          </div>
        </button>
      </div>
    </div>
  );
}

function RoadPackageTableRow({
  item,
  selected,
  onToggleSelect,
  onView,
  onApprove,
  onReject,
  onArchive,
  approveLoading,
  archiveLoading,
}: {
  item: RoadPackageInventoryItem;
  selected: boolean;
  onToggleSelect: () => void;
  onView: () => void;
  onApprove: () => void;
  onReject: () => void;
  onArchive: () => void;
  approveLoading: boolean;
  archiveLoading: boolean;
}) {
  const representative = item.representative;
  const readyCount = item.billboards.filter(canApproveBillboard).length;

  return (
    <tr className="border-b border-slate-100 bg-[#FFF7E8]/55 transition last:border-b-0 hover:bg-[#FFF7E8]">
      <td className="px-4 py-3">
        {readyCount > 0 ? (
          <button
            type="button"
            onClick={onToggleSelect}
            className="flex h-9 w-9 items-center justify-center rounded-[0.8rem] border border-slate-200 bg-white transition hover:border-[#F5A623] hover:bg-[#F5A623]/10"
            aria-label="Select road package"
          >
            {selected ? (
              <CheckSquare2 className="h-5 w-5 text-[#F5A623]" />
            ) : (
              <Square className="h-5 w-5 text-slate-400" />
            )}
          </button>
        ) : (
          <span className="flex h-9 w-9 items-center justify-center rounded-[0.8rem] bg-[#122B4E] text-xs font-black text-white">
            {item.billboards.length}
          </span>
        )}
      </td>

      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <BillboardThumb billboard={representative} />

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="line-clamp-1 font-black text-[#071527]">
                {item.title}
              </p>

              <span className="rounded-full bg-[#122B4E]/10 px-2.5 py-1 text-[10px] font-black text-[#122B4E]">
                Road package · {item.billboards.length} billboards
              </span>

              {readyCount > 0 && (
                <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-black text-emerald-700">
                  {readyCount} ready
                </span>
              )}
            </div>

            <p className="mt-1 text-xs text-slate-500">
              {representative.type || "DIGITAL"} · Grouped inventory
            </p>
          </div>
        </div>
      </td>

      <td className="px-4 py-3">
        <LocationCell billboard={representative} />
      </td>

      <td className="px-4 py-3">
        <p className="text-sm font-bold text-[#122B4E]">
          {representative.company?.name || representative.companyId || "—"}
        </p>
      </td>

      <td className="px-4 py-3">
        <PriceCell billboard={representative} />
      </td>

      <td className="px-4 py-3">
        <StatusBadge status="PACKAGE" />
      </td>

      <td className="px-4 py-3">
        <div className="flex justify-end gap-2">
          <ActionButton label="View package sample" onClick={onView}>
            <Eye className="h-4 w-4" />
          </ActionButton>

          {readyCount > 0 && (
            <ActionButton
              label="Approve package billboards"
              onClick={onApprove}
              disabled={approveLoading}
              variant="success"
            >
              <CheckCircle2 className="h-4 w-4" />
            </ActionButton>
          )}

          {readyCount > 0 && (
            <ActionButton
              label="Reject package representative"
              onClick={onReject}
              variant="danger"
            >
              <XCircle className="h-4 w-4" />
            </ActionButton>
          )}

          <ActionButton
            label="Archive package billboards"
            onClick={onArchive}
            disabled={archiveLoading}
          >
            <Archive className="h-4 w-4" />
          </ActionButton>
        </div>
      </td>
    </tr>
  );
}

function BillboardTableRow({
  billboard,
  selected,
  onToggleSelect,
  onView,
  onApprove,
  onReject,
  onArchive,
  approveLoading,
  archiveLoading,
}: {
  billboard: Billboard;
  selected: boolean;
  onToggleSelect: () => void;
  onView: () => void;
  onApprove: () => void;
  onReject: () => void;
  onArchive: () => void;
  approveLoading: boolean;
  archiveLoading: boolean;
}) {
  const selectable = canApproveBillboard(billboard);

  return (
    <tr
      className={`border-b border-slate-100 transition last:border-b-0 ${
        selected ? "bg-[#F5A623]/8" : "hover:bg-white"
      }`}
    >
      <td className="px-4 py-3">
        {selectable ? (
          <button
            type="button"
            onClick={onToggleSelect}
            className="flex h-9 w-9 items-center justify-center rounded-[0.8rem] border border-slate-200 bg-white transition hover:border-[#F5A623] hover:bg-[#F5A623]/10"
            aria-label="Select billboard"
          >
            {selected ? (
              <CheckSquare2 className="h-5 w-5 text-[#F5A623]" />
            ) : (
              <Square className="h-5 w-5 text-slate-400" />
            )}
          </button>
        ) : (
          <span className="block h-9 w-9" />
        )}
      </td>

      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <BillboardThumb billboard={billboard} />

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="line-clamp-1 font-black text-[#071527]">
                {billboard.title}
              </p>

              {selectable && (
                <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-black text-emerald-700">
                  Ready to approve
                </span>
              )}
            </div>

            <p className="mt-1 text-xs text-slate-500">
              {billboard.type || "DIGITAL"} · ID: {billboard.id.slice(0, 8)}
            </p>
          </div>
        </div>
      </td>

      <td className="px-4 py-3">
        <LocationCell billboard={billboard} />
      </td>

      <td className="px-4 py-3">
        <p className="text-sm font-bold text-[#122B4E]">
          {billboard.company?.name || billboard.companyId || "—"}
        </p>
      </td>

      <td className="px-4 py-3">
        <PriceCell billboard={billboard} />
      </td>

      <td className="px-4 py-3">
        <StatusBadge status={billboard.status || "PENDING"} />
      </td>

      <td className="px-4 py-3">
        <TableActions
          billboard={billboard}
          onView={onView}
          onApprove={onApprove}
          onReject={onReject}
          onArchive={onArchive}
          approveLoading={approveLoading}
          archiveLoading={archiveLoading}
        />
      </td>
    </tr>
  );
}

function RoadPackageMobileCard({
  item,
  selected,
  onToggleSelect,
  onView,
  onApprove,
  onReject,
  onArchive,
  approveLoading,
  archiveLoading,
}: {
  item: RoadPackageInventoryItem;
  selected: boolean;
  onToggleSelect: () => void;
  onView: () => void;
  onApprove: () => void;
  onReject: () => void;
  onArchive: () => void;
  approveLoading: boolean;
  archiveLoading: boolean;
}) {
  const representative = item.representative;
  const readyCount = item.billboards.filter(canApproveBillboard).length;

  return (
    <div
      className={`rounded-[1.2rem] border p-3 shadow-sm transition ${
        selected
          ? "border-[#F5A623]/50 bg-[#F5A623]/10"
          : "border-[#F5A623]/35 bg-[#FFF7E8]/85"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {readyCount > 0 && (
            <button
              type="button"
              onClick={onToggleSelect}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[0.9rem] border border-slate-200 bg-white transition hover:border-[#F5A623] hover:bg-[#F5A623]/10"
              aria-label="Select road package"
            >
              {selected ? (
                <CheckSquare2 className="h-5 w-5 text-[#F5A623]" />
              ) : (
                <Square className="h-5 w-5 text-slate-400" />
              )}
            </button>
          )}

          <BillboardThumb billboard={representative} />

          <div className="min-w-0">
            <h3 className="line-clamp-1 font-black text-[#071527]">
              {item.title}
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              Road package · {item.billboards.length} billboards
            </p>

            {readyCount > 0 && (
              <span className="mt-2 inline-flex rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-black text-emerald-700">
                {readyCount} ready
              </span>
            )}
          </div>
        </div>

        <StatusBadge status="PACKAGE" />
      </div>

      <div className="mt-3 grid gap-2 rounded-[1rem] bg-white/70 p-3 sm:grid-cols-2">
        <InfoBlock
          label="Location"
          value={
            [
              representative.city,
              representative.province,
              representative.country,
            ]
              .filter(Boolean)
              .join(", ") || "No location"
          }
        />

        <InfoBlock
          label="Company"
          value={
            representative.company?.name || representative.companyId || "—"
          }
        />

        <InfoBlock
          label="Price"
          value={
            representative.price
              ? `${formatBillboardTotalPrice(representative)} / ${
                  representative.pricingUnit || ""
                }`
              : "—"
          }
        />
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <MobileActionButton label="View package sample" onClick={onView}>
          <Eye className="h-4 w-4" />
        </MobileActionButton>

        {readyCount > 0 && (
          <MobileActionButton
            label="Approve package"
            onClick={onApprove}
            disabled={approveLoading}
            variant="success"
          >
            <CheckCircle2 className="h-4 w-4" />
          </MobileActionButton>
        )}

        {readyCount > 0 && (
          <MobileActionButton
            label="Reject package representative"
            onClick={onReject}
            variant="danger"
          >
            <XCircle className="h-4 w-4" />
          </MobileActionButton>
        )}

        <MobileActionButton
          label="Archive package"
          onClick={onArchive}
          disabled={archiveLoading}
        >
          <Archive className="h-4 w-4" />
        </MobileActionButton>
      </div>
    </div>
  );
}

function MobileBillboardCard({
  billboard,
  selected,
  onToggleSelect,
  onView,
  onApprove,
  onReject,
  onArchive,
  approveLoading,
  archiveLoading,
}: {
  billboard: Billboard;
  selected: boolean;
  onToggleSelect: () => void;
  onView: () => void;
  onApprove: () => void;
  onReject: () => void;
  onArchive: () => void;
  approveLoading: boolean;
  archiveLoading: boolean;
}) {
  const canApprove = canApproveBillboard(billboard);

  return (
    <div
      className={`rounded-[1.2rem] border p-3 shadow-sm transition ${
        selected
          ? "border-[#F5A623]/50 bg-[#F5A623]/10"
          : "border-slate-200/80 bg-white/85"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {canApprove && (
            <button
              type="button"
              onClick={onToggleSelect}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[0.9rem] border border-slate-200 bg-white transition hover:border-[#F5A623] hover:bg-[#F5A623]/10"
              aria-label="Select billboard"
            >
              {selected ? (
                <CheckSquare2 className="h-5 w-5 text-[#F5A623]" />
              ) : (
                <Square className="h-5 w-5 text-slate-400" />
              )}
            </button>
          )}

          <BillboardThumb billboard={billboard} />

          <div className="min-w-0">
            <h3 className="line-clamp-1 font-black text-[#071527]">
              {billboard.title}
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              {billboard.type || "DIGITAL"} · ID: {billboard.id.slice(0, 8)}
            </p>

            {canApprove && (
              <span className="mt-2 inline-flex rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-black text-emerald-700">
                Ready to approve
              </span>
            )}
          </div>
        </div>

        <StatusBadge status={billboard.status || "PENDING"} />
      </div>

      <div className="mt-3 grid gap-2 rounded-[1rem] bg-slate-50/80 p-3 sm:grid-cols-2">
        <InfoBlock
          label="Location"
          value={
            [billboard.city, billboard.province, billboard.country]
              .filter(Boolean)
              .join(", ") || "No location"
          }
        />

        <InfoBlock
          label="Company"
          value={billboard.company?.name || billboard.companyId || "—"}
        />

        <InfoBlock
          label="Price"
          value={
            billboard.price
              ? `${formatBillboardTotalPrice(billboard)} / ${
                  billboard.pricingUnit || ""
                }`
              : "—"
          }
        />
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <MobileActionButton label="View billboard" onClick={onView}>
          <Eye className="h-4 w-4" />
        </MobileActionButton>

        {canApprove && (
          <MobileActionButton
            label="Approve billboard"
            onClick={onApprove}
            disabled={approveLoading}
            variant="success"
          >
            <CheckCircle2 className="h-4 w-4" />
          </MobileActionButton>
        )}

        {canApprove && (
          <MobileActionButton
            label="Reject billboard"
            onClick={onReject}
            variant="danger"
          >
            <XCircle className="h-4 w-4" />
          </MobileActionButton>
        )}

        <MobileActionButton
          label="Archive billboard"
          onClick={onArchive}
          disabled={archiveLoading}
        >
          <Archive className="h-4 w-4" />
        </MobileActionButton>
      </div>
    </div>
  );
}

function TableHead({
  children,
  className,
}: {
  children: React.ReactNode;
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

function TableActions({
  billboard,
  onView,
  onApprove,
  onReject,
  onArchive,
  approveLoading,
  archiveLoading,
}: {
  billboard: Billboard;
  onView: () => void;
  onApprove: () => void;
  onReject: () => void;
  onArchive: () => void;
  approveLoading: boolean;
  archiveLoading: boolean;
}) {
  const canApprove = canApproveBillboard(billboard);

  return (
    <div className="flex justify-end gap-2">
      <ActionButton label="View billboard" onClick={onView}>
        <Eye className="h-4 w-4" />
      </ActionButton>

      {canApprove && (
        <ActionButton
          label="Approve billboard"
          onClick={onApprove}
          disabled={approveLoading}
          variant="success"
        >
          <CheckCircle2 className="h-4 w-4" />
        </ActionButton>
      )}

      {canApprove && (
        <ActionButton
          label="Reject billboard"
          onClick={onReject}
          variant="danger"
        >
          <XCircle className="h-4 w-4" />
        </ActionButton>
      )}

      <ActionButton
        label="Archive billboard"
        onClick={onArchive}
        disabled={archiveLoading}
      >
        <Archive className="h-4 w-4" />
      </ActionButton>
    </div>
  );
}

function ActionButton({
  children,
  label,
  onClick,
  disabled,
  variant = "default",
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  variant?: "default" | "success" | "danger";
}) {
  const variantClass =
    variant === "success"
      ? "border-emerald-100 bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
      : variant === "danger"
        ? "border-red-100 bg-red-50 text-red-500 hover:bg-red-100"
        : "border-slate-200 bg-white text-[#122B4E] hover:border-[#F5A623]";

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex h-10 w-10 items-center justify-center rounded-[0.9rem] border transition hover:-translate-y-0.5 hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-60 ${variantClass}`}
      aria-label={label}
    >
      {children}
    </button>
  );
}

function MobileActionButton({
  children,
  label,
  onClick,
  disabled,
  variant = "default",
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  variant?: "default" | "success" | "danger";
}) {
  const variantClass =
    variant === "success"
      ? "border-emerald-100 bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
      : variant === "danger"
        ? "border-red-100 bg-red-50 text-red-500 hover:bg-red-100"
        : "border-slate-200 bg-white text-[#122B4E] hover:border-[#F5A623]";

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex items-center justify-center rounded-[0.9rem] border px-3 py-2.5 transition disabled:cursor-not-allowed disabled:opacity-60 ${variantClass}`}
      aria-label={label}
    >
      {children}
    </button>
  );
}

function BillboardThumb({ billboard }: { billboard: Billboard }) {
  const image = getBillboardCoverImage(billboard);

  return (
    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-[1rem] bg-[#122B4E] text-white shadow-sm">
      {image ? (
        <img
          src={image}
          alt={billboard.title}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center">
          <RadioTower className="h-5 w-5" />
        </div>
      )}
    </div>
  );
}

function LocationCell({ billboard }: { billboard: Billboard }) {
  return (
    <div className="flex items-start gap-2">
      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#F5A623]" />

      <div>
        <p className="text-sm font-bold text-[#122B4E]">
          {billboard.city || "Unknown city"}
        </p>

        <p className="mt-1 text-sm text-slate-500">
          {[billboard.province, billboard.country].filter(Boolean).join(", ") ||
            "No location"}
        </p>
      </div>
    </div>
  );
}

function PriceCell({ billboard }: { billboard: Billboard }) {
  return (
    <>
      <p className="text-sm font-black text-[#071527]">
        {billboard.price ? formatBillboardTotalPrice(billboard) : "—"}
      </p>

      <p className="mt-1 text-sm text-slate-500">
        {billboard.pricingUnit || "—"}
      </p>
    </>
  );
}

function InfoBlock({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] font-black uppercase tracking-wide text-slate-400">
        {label}
      </p>

      <p className="mt-1 line-clamp-2 text-sm font-semibold leading-6 text-[#122B4E]">
        {value}
      </p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const normalized = status.toUpperCase();

  const className =
    normalized === "PACKAGE"
      ? "bg-[#F5A623]/15 text-[#122B4E]"
      : normalized === "APPROVED"
        ? "bg-emerald-500/10 text-emerald-700"
        : normalized === "REJECTED"
          ? "bg-red-500/10 text-red-600"
          : normalized === "ARCHIVED"
            ? "bg-slate-500/10 text-slate-600"
            : normalized === "PENDING" ||
                normalized === "SUBMITTED" ||
                normalized === "PENDING_APPROVAL"
              ? "bg-[#F5A623]/15 text-[#122B4E]"
              : "bg-[#2D4F7F]/10 text-[#2D4F7F]";

  return (
    <span
      className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-black ${className}`}
    >
      {normalized === "PACKAGE" ? "PACKAGE" : status}
    </span>
  );
}
