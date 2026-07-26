"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  CheckSquare2,
  Edit3,
  Eye,
  FilePenLine,
  Loader2,
  MapPin,
  PackagePlus,
  Plus,
  RadioTower,
  Search,
  Send,
  Square,
  Trash2,
} from "lucide-react";

import { DashboardShell } from "@/components/layout/DashboardShell";
import { ServiceGuardLoader } from "@/components/auth/ServiceGuardLoader";
import { GlassCard } from "@/components/ui/GlassCard";
import { StatCard } from "@/components/ui/StatCard";
import { useRequireCompanyService } from "@/hooks/useRequireCompanyService";
import type { Billboard } from "@/types/billboard";
import {
  useDeletePartnerBillboardMutation,
  usePartnerBillboardsQuery,
  useSubmitPartnerBillboardMutation,
  useUpdatePartnerBillboardMutation,
} from "@/features/billboards/partner-billboards.hooks";
import { PartnerBillboardFormModal } from "@/features/billboards/components/PartnerBillboardFormModal";
import { PartnerBillboardGroupEditModal } from "@/features/billboards/components/PartnerBillboardGroupEditModal";
import { PartnerBillboardDetailsModal } from "@/features/billboards/components/PartnerBillboardDetailsModal";
import { PartnerRoadPackageFormModal } from "@/features/road-packages/components/PartnerRoadPackageFormModal";
import { getBillboardCoverImage } from "@/lib/billboard";
import { formatBillboardTotalPrice } from "@/lib/billboard-display";
import {
  getInventoryItemBillboards,
  groupBillboardsForInventory,
  inventoryItemMatchesSearch,
  type BillboardInventoryItem,
} from "@/lib/billboard-inventory-groups";

const PartnerBillboardsMap = dynamic(
  () =>
    import("@/features/billboards/components/PartnerBillboardsMap").then(
      (mod) => mod.PartnerBillboardsMap,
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

function canSubmitBillboard(billboard: Billboard) {
  const status = (billboard.status || "DRAFT").toUpperCase();

  return ["DRAFT", "REJECTED"].includes(status);
}

export default function PartnerBillboardsPage() {
  const serviceGuard = useRequireCompanyService("BILLBOARDS");

  const [page] = useState(1);
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBulkSubmitting, setIsBulkSubmitting] = useState(false);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isRoadPackageModalOpen, setIsRoadPackageModalOpen] = useState(false);

  const [selectedBillboard, setSelectedBillboard] = useState<Billboard | null>(
    null,
  );

  const [initialCoordinates, setInitialCoordinates] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);

  const [detailsBillboard, setDetailsBillboard] = useState<Billboard | null>(
    null,
  );

  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  const [editingRoadPackage, setEditingRoadPackage] =
    useState<RoadPackageInventoryItem | null>(null);

  const [isRoadPackageEditOpen, setIsRoadPackageEditOpen] = useState(false);

  const billboardsQuery = usePartnerBillboardsQuery({
    page,
    limit: 20,
  });

  const submitMutation = useSubmitPartnerBillboardMutation();
  const deleteMutation = useDeletePartnerBillboardMutation();
  const updateMutation = useUpdatePartnerBillboardMutation();

  const billboards = billboardsQuery.data?.data ?? [];
  const meta = billboardsQuery.data?.meta;

  const inventoryItems = useMemo(() => {
    return groupBillboardsForInventory(billboards);
  }, [billboards]);

  const filteredInventoryItems = useMemo(() => {
    return inventoryItems.filter((item) =>
      inventoryItemMatchesSearch(item, search),
    );
  }, [inventoryItems, search]);

  const filteredBillboards = useMemo(() => {
    return filteredInventoryItems.flatMap(getInventoryItemBillboards);
  }, [filteredInventoryItems]);

  const submitableBillboards = useMemo(() => {
    return filteredBillboards.filter(canSubmitBillboard);
  }, [filteredBillboards]);

  const submitableIds = useMemo(() => {
    return submitableBillboards.map((billboard) => billboard.id);
  }, [submitableBillboards]);

  const selectedSubmitableIds = useMemo(() => {
    return selectedIds.filter((id) => submitableIds.includes(id));
  }, [selectedIds, submitableIds]);

  const allSubmitableSelected =
    submitableIds.length > 0 &&
    selectedSubmitableIds.length === submitableIds.length;

  useEffect(() => {
    setSelectedIds((current) =>
      current.filter((id) => submitableIds.includes(id)),
    );
  }, [submitableIds]);

  const approvedCount = billboards.filter(
    (item) => item.status === "APPROVED",
  ).length;

  const pendingCount = billboards.filter((item) =>
    ["PENDING", "SUBMITTED"].includes(item.status || ""),
  ).length;

  const draftCount = billboards.filter(
    (item) => !item.status || item.status === "DRAFT",
  ).length;

  const pricedCount = billboards.filter((item) => item.price).length;

  if (serviceGuard.isChecking) {
    return <ServiceGuardLoader title="Billboards" />;
  }

  function openCreateModal() {
    setSelectedBillboard(null);
    setInitialCoordinates(null);
    setIsFormOpen(true);
  }

  function openCreateFromMap(point: { latitude: number; longitude: number }) {
    setSelectedBillboard(null);
    setInitialCoordinates(point);
    setIsFormOpen(true);
  }

  function openEditModal(billboard: Billboard) {
    setSelectedBillboard(billboard);
    setInitialCoordinates(null);
    setIsFormOpen(true);
  }

  function openRoadPackageEditModal(item: RoadPackageInventoryItem) {
    setEditingRoadPackage(item);
    setIsRoadPackageEditOpen(true);
  }

  function openDetailsModal(billboard: Billboard) {
    setDetailsBillboard(billboard);
    setIsDetailsOpen(true);
  }

  function toggleBillboardSelection(billboardId: string) {
    setSelectedIds((current) =>
      current.includes(billboardId)
        ? current.filter((id) => id !== billboardId)
        : [...current, billboardId],
    );
  }

  function toggleSelectAllSubmitable() {
    setSelectedIds((current) => {
      if (allSubmitableSelected) {
        return current.filter((id) => !submitableIds.includes(id));
      }

      return Array.from(new Set([...current, ...submitableIds]));
    });
  }

  async function handleSubmitForApproval(billboard: Billboard) {
    if (!canSubmitBillboard(billboard)) return;

    await submitMutation.mutateAsync(billboard.id);
  }

  async function handleSubmitRoadPackageForApproval(
    item: RoadPackageInventoryItem,
  ) {
    const ids = item.billboards.filter(canSubmitBillboard).map((b) => b.id);

    if (ids.length === 0) return;

    const confirmed = window.confirm(
      `Submit ${ids.length} billboard${ids.length > 1 ? "s" : ""} from this package for approval?`,
    );

    if (!confirmed) return;

    await Promise.allSettled(
      ids.map((billboardId) => submitMutation.mutateAsync(billboardId)),
    );
  }

  async function handleBulkSubmitForApproval() {
    if (selectedSubmitableIds.length === 0) return;

    const confirmed = window.confirm(
      `Submit ${selectedSubmitableIds.length} billboard${
        selectedSubmitableIds.length > 1 ? "s" : ""
      } for approval?`,
    );

    if (!confirmed) return;

    setIsBulkSubmitting(true);

    try {
      const results = await Promise.allSettled(
        selectedSubmitableIds.map((billboardId) =>
          submitMutation.mutateAsync(billboardId),
        ),
      );

      const failedCount = results.filter(
        (result) => result.status === "rejected",
      ).length;

      if (failedCount > 0) {
        window.alert(
          `${failedCount} billboard${
            failedCount > 1 ? "s" : ""
          } could not be submitted. Please try again.`,
        );
      }

      setSelectedIds([]);
    } finally {
      setIsBulkSubmitting(false);
    }
  }

  async function handleDelete(billboard: Billboard) {
    const confirmed = window.confirm(`Delete "${billboard.title}"?`);

    if (!confirmed) return;

    await deleteMutation.mutateAsync(billboard.id);
  }

  async function handleDeleteRoadPackage(item: RoadPackageInventoryItem) {
    const confirmed = window.confirm(
      `Delete "${item.title}" and its ${item.billboards.length} billboard${
        item.billboards.length > 1 ? "s" : ""
      }?`,
    );

    if (!confirmed) return;

    await Promise.allSettled(
      item.billboards.map((billboard) =>
        deleteMutation.mutateAsync(billboard.id),
      ),
    );
  }

  async function handleMoveBillboard(
    billboard: Billboard,
    point: {
      latitude: number;
      longitude: number;
    },
  ) {
    await updateMutation.mutateAsync({
      billboardId: billboard.id,
      payload: {
        latitude: point.latitude,
        longitude: point.longitude,
      },
    });
  }

  return (
    <DashboardShell
      variant="partner"
      title="My Billboards"
      description="Create, edit, submit, and manage your advertising locations."
    >
      <PartnerBillboardFormModal
        open={isFormOpen}
        billboard={selectedBillboard}
        initialCoordinates={initialCoordinates}
        onClose={() => {
          setIsFormOpen(false);
          setSelectedBillboard(null);
          setInitialCoordinates(null);
        }}
      />

      <PartnerRoadPackageFormModal
        open={isRoadPackageModalOpen}
        onClose={() => setIsRoadPackageModalOpen(false)}
      />

      <PartnerBillboardGroupEditModal
        open={isRoadPackageEditOpen}
        group={editingRoadPackage}
        onClose={() => {
          setIsRoadPackageEditOpen(false);
          setEditingRoadPackage(null);
        }}
      />

      <PartnerBillboardDetailsModal
        open={isDetailsOpen}
        billboard={detailsBillboard}
        onClose={() => {
          setIsDetailsOpen(false);
          setDetailsBillboard(null);
        }}
        onEdit={(billboard) => {
          setIsDetailsOpen(false);
          setDetailsBillboard(null);
          openEditModal(billboard);
        }}
      />

      <div className="space-y-4">
        <section className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
          <StatCard
            title="Total Billboards"
            value={String(meta?.total ?? billboards.length)}
            description="Your locations"
            icon={RadioTower}
            tone="navy"
          />

          <StatCard
            title="Approved"
            value={String(approvedCount)}
            description="Visible publicly"
            icon={CheckCircle2}
            tone="green"
          />

          <StatCard
            title="Pending"
            value={String(pendingCount)}
            description="Waiting review"
            icon={Send}
            tone="orange"
          />

          <StatCard
            title="Drafts"
            value={String(draftCount)}
            description="Not submitted"
            icon={FilePenLine}
            tone="blue"
          />

          <StatCard
            title="Priced"
            value={String(pricedCount)}
            description="With pricing"
            icon={CalendarDays}
            tone="navy"
          />

          <StatCard
            title="Ready to Submit"
            value={String(submitableBillboards.length)}
            description="Draft or rejected"
            icon={CheckSquare2}
            tone="green"
          />
        </section>

        <GlassCard className="overflow-hidden rounded-[1.5rem] p-0">
          <section className="border-b border-slate-200/70 px-4 py-4 sm:px-5">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
              <div className="min-w-0">
                <p className="text-[11px] font-black uppercase tracking-[0.3em] text-[#F5A623]">
                  Location Intelligence
                </p>

                <h2 className="mt-2 text-xl font-black tracking-tight text-[#071527] sm:text-2xl">
                  Manage billboards visually
                </h2>

                <p className="mt-1 max-w-3xl text-sm leading-6 text-[#60728D]">
                  Select a billboard from the list or click anywhere on the map
                  to create a new listing at that location.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-[1rem] bg-[#122B4E] px-4 py-2.5 text-sm font-black text-white shadow-lg shadow-[#122B4E]/20 transition hover:-translate-y-0.5 hover:bg-[#0d213d] sm:w-fit"
                >
                  <Plus className="h-4 w-4" />
                  Add billboard
                </button>

                <button
                  type="button"
                  onClick={() => setIsRoadPackageModalOpen(true)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-[1rem] border border-[#F5A623]/35 bg-[#F5A623]/12 px-4 py-2.5 text-sm font-black text-[#122B4E] transition hover:bg-[#F5A623]/20 sm:w-fit"
                >
                  <PackagePlus className="h-4 w-4" />
                  Add road package
                </button>
              </div>
            </div>
          </section>

          <section className="grid max-h-[540px] grid-cols-1 lg:grid-cols-[370px_minmax(0,1fr)] xl:grid-cols-[410px_minmax(0,1fr)]">
            <aside className="order-2 flex max-h-[540px] flex-col border-t border-slate-200/70 bg-white/40 lg:order-1 lg:border-r lg:border-t-0">
              <div className="border-b border-slate-200/70 px-4 py-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-black text-[#071527]">
                      Billboard list
                    </h3>

                    <p className="mt-1 text-sm text-[#60728D]">
                      Your interactive map inventory
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-2 rounded-[1rem] border border-slate-200/80 bg-white px-3 py-2.5 shadow-sm transition focus-within:border-[#F5A623]/50">
                  <Search className="h-4 w-4 shrink-0 text-slate-400" />

                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search title, city, status..."
                    className="w-full bg-transparent text-sm font-semibold text-[#071527] outline-none placeholder:text-slate-400"
                  />
                </div>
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

                {!billboardsQuery.isLoading && billboards.length === 0 && (
                  <EmptyBillboardsState />
                )}

                {!billboardsQuery.isLoading &&
                  billboards.length > 0 &&
                  filteredInventoryItems.length === 0 && (
                    <div className="flex min-h-[300px] items-center justify-center rounded-[1.25rem] border border-dashed border-slate-200 bg-white/70 p-5 text-center">
                      <div>
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F5A623]/15 text-[#122B4E]">
                          <Search className="h-6 w-6" />
                        </div>

                        <h4 className="mt-3 font-black text-[#071527]">
                          No matching billboards
                        </h4>

                        <p className="mt-1 text-sm leading-6 text-slate-500">
                          Try another title, city, type, or status.
                        </p>
                      </div>
                    </div>
                  )}

                {!billboardsQuery.isLoading &&
                  filteredInventoryItems.map((item) =>
                    item.kind === "roadPackage" ? (
                      <RoadPackageListCard
                        key={item.id}
                        item={item}
                        onClick={() => openRoadPackageEditModal(item)}
                      />
                    ) : (
                      <BillboardListCard
                        key={item.billboard.id}
                        billboard={item.billboard}
                        onClick={() => openEditModal(item.billboard)}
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

                <PartnerBillboardsMap
                  billboards={billboards}
                  onCreateAtLocation={openCreateFromMap}
                  onEditBillboard={openEditModal}
                  onViewBillboard={openDetailsModal}
                  onMoveBillboard={handleMoveBillboard}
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
                  Partner Inventory
                </p>

                <h2 className="mt-2 text-xl font-black tracking-tight text-[#071527] sm:text-2xl">
                  Manage your billboards
                </h2>

                <p className="mt-1 max-w-3xl text-sm leading-6 text-[#60728D]">
                  Edit pricing, submit locations for approval, and manage
                  availability from one clean workspace.
                </p>
              </div>
            </div>
          </section>

          <section className="px-3 py-3 sm:px-4 sm:py-4">
            <div className="mb-3 flex items-center gap-2 rounded-[1rem] border border-slate-200/80 bg-white px-3 py-2.5 shadow-sm transition focus-within:border-[#F5A623]/50">
              <Search className="h-4 w-4 shrink-0 text-slate-400" />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by title, city, type, or status..."
                className="w-full bg-transparent text-sm font-semibold text-[#071527] outline-none placeholder:text-slate-400"
              />
            </div>

            {submitableBillboards.length > 0 && (
              <div className="sticky top-3 z-20 mb-3 flex flex-col gap-3 rounded-[1.15rem] border border-[#F5A623]/25 bg-[#FFF7E8]/95 p-3 shadow-sm backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={toggleSelectAllSubmitable}
                  className="inline-flex items-center gap-2 text-left text-sm font-black text-[#122B4E]"
                >
                  {allSubmitableSelected ? (
                    <CheckSquare2 className="h-5 w-5 shrink-0 text-[#F5A623]" />
                  ) : (
                    <Square className="h-5 w-5 shrink-0 text-[#60728D]" />
                  )}

                  <span>
                    {allSubmitableSelected
                      ? "Unselect all submit-ready billboards"
                      : `Select all submit-ready billboards (${submitableBillboards.length})`}
                  </span>
                </button>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <p className="text-xs font-bold text-[#60728D]">
                    {selectedSubmitableIds.length} selected
                  </p>

                  <button
                    type="button"
                    onClick={handleBulkSubmitForApproval}
                    disabled={
                      selectedSubmitableIds.length === 0 || isBulkSubmitting
                    }
                    className="inline-flex items-center justify-center gap-2 rounded-[1rem] bg-[#122B4E] px-4 py-2.5 text-sm font-black text-white shadow-lg shadow-[#122B4E]/20 transition hover:-translate-y-0.5 hover:bg-[#0d213d] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isBulkSubmitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    Submit selected for approval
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
                      Make sure the backend is running and your Company Admin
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
                        Create your first billboard listing and submit it for
                        admin approval.
                      </p>
                    </div>
                  </div>
                )}

              {!billboardsQuery.isLoading &&
                !billboardsQuery.isError &&
                filteredInventoryItems.length > 0 && (
                  <>
                    <div className="hidden overflow-x-auto lg:block">
                      <table className="w-full min-w-[1120px] text-left">
                        <thead>
                          <tr className="border-b border-slate-100 bg-[#F7F9FC]">
                            <TableHead className="w-[52px]">
                              <button
                                type="button"
                                onClick={toggleSelectAllSubmitable}
                                disabled={submitableIds.length === 0}
                                className="flex h-9 w-9 items-center justify-center rounded-[0.8rem] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                                aria-label="Select all submit-ready billboards"
                              >
                                {allSubmitableSelected ? (
                                  <CheckSquare2 className="h-5 w-5 text-[#F5A623]" />
                                ) : (
                                  <Square className="h-5 w-5 text-slate-400" />
                                )}
                              </button>
                            </TableHead>

                            <TableHead>Billboard</TableHead>
                            <TableHead>Location</TableHead>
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
                                onView={() =>
                                  openDetailsModal(item.representative)
                                }
                                onEdit={() => openRoadPackageEditModal(item)}
                                onSubmit={() =>
                                  handleSubmitRoadPackageForApproval(item)
                                }
                                onDelete={() => handleDeleteRoadPackage(item)}
                                submitLoading={
                                  submitMutation.isPending || isBulkSubmitting
                                }
                                deleteLoading={deleteMutation.isPending}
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
                                onView={() => openDetailsModal(item.billboard)}
                                onEdit={() => openEditModal(item.billboard)}
                                onSubmit={() =>
                                  handleSubmitForApproval(item.billboard)
                                }
                                onDelete={() => handleDelete(item.billboard)}
                                submitLoading={
                                  submitMutation.isPending || isBulkSubmitting
                                }
                                deleteLoading={deleteMutation.isPending}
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
                            onView={() => openDetailsModal(item.representative)}
                            onEdit={() => openRoadPackageEditModal(item)}
                            onSubmit={() =>
                              handleSubmitRoadPackageForApproval(item)
                            }
                            onDelete={() => handleDeleteRoadPackage(item)}
                            submitLoading={
                              submitMutation.isPending || isBulkSubmitting
                            }
                            deleteLoading={deleteMutation.isPending}
                          />
                        ) : (
                          <MobileBillboardCard
                            key={item.billboard.id}
                            billboard={item.billboard}
                            selected={selectedIds.includes(item.billboard.id)}
                            onToggleSelect={() =>
                              toggleBillboardSelection(item.billboard.id)
                            }
                            onView={() => openDetailsModal(item.billboard)}
                            onEdit={() => openEditModal(item.billboard)}
                            onSubmit={() =>
                              handleSubmitForApproval(item.billboard)
                            }
                            onDelete={() => handleDelete(item.billboard)}
                            submitLoading={
                              submitMutation.isPending || isBulkSubmitting
                            }
                            deleteLoading={deleteMutation.isPending}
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

function RoadPackageListCard({
  item,
  onClick,
}: {
  item: RoadPackageInventoryItem;
  onClick: () => void;
}) {
  const representative = item.representative;

  return (
    <button
      type="button"
      onClick={onClick}
      className="group w-full rounded-[1.15rem] border border-[#F5A623]/35 bg-[#FFF7E8]/85 p-3 text-left shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#F5A623]/70 hover:bg-[#FFF7E8] hover:shadow-md"
    >
      <div className="flex items-start gap-3">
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
            {representative.price
              ? `${formatBillboardTotalPrice(representative)} / ${
                  representative.pricingUnit || ""
                }`
              : "Price not set"}
          </p>

          <p className="mt-1 text-[11px] font-bold text-slate-400">
            Road package group
          </p>
        </div>
      </div>
    </button>
  );
}

function BillboardListCard({
  billboard,
  onClick,
}: {
  billboard: Billboard;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group w-full rounded-[1.15rem] border border-slate-200/80 bg-white/85 p-3 text-left shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#F5A623]/60 hover:bg-white hover:shadow-md"
    >
      <div className="flex items-start gap-3">
        <BillboardThumb billboard={billboard} />

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h4 className="line-clamp-1 text-sm font-black text-[#071527]">
              {billboard.title}
            </h4>

            <StatusBadge status={billboard.status || "DRAFT"} />
          </div>

          <p className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-500">
            <MapPin className="h-4 w-4 shrink-0 text-[#F5A623]" />
            <span className="line-clamp-1">
              {billboard.city || "Unknown city"}
            </span>
          </p>

          <p className="mt-2 line-clamp-1 text-sm font-black text-[#2D4F7F]">
            {billboard.price
              ? `${formatBillboardTotalPrice(billboard)} / ${
                  billboard.pricingUnit || ""
                }`
              : "Price not set"}
          </p>

          <p className="mt-1 text-[11px] font-bold text-slate-400">
            Lat: {billboard.latitude ?? "—"} · Lng: {billboard.longitude ?? "—"}
          </p>
        </div>
      </div>
    </button>
  );
}

function RoadPackageTableRow({
  item,
  onView,
  onEdit,
  onSubmit,
  onDelete,
  submitLoading,
  deleteLoading,
}: {
  item: RoadPackageInventoryItem;
  onView: () => void;
  onEdit: () => void;
  onSubmit: () => void;
  onDelete: () => void;
  submitLoading: boolean;
  deleteLoading: boolean;
}) {
  const representative = item.representative;
  const readyCount = item.billboards.filter(canSubmitBillboard).length;

  return (
    <tr className="border-b border-slate-100 bg-[#FFF7E8]/55 transition last:border-b-0 hover:bg-[#FFF7E8]">
      <td className="px-4 py-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-[0.8rem] bg-[#122B4E] text-xs font-black text-white">
          {item.billboards.length}
        </span>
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
        <div className="flex items-start gap-2">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#F5A623]" />

          <div>
            <p className="text-sm font-bold text-[#122B4E]">
              {representative.city || "Unknown city"}
            </p>

            <p className="mt-1 text-sm text-slate-500">
              {[representative.province, representative.country]
                .filter(Boolean)
                .join(", ") || "No location"}
            </p>
          </div>
        </div>
      </td>

      <td className="px-4 py-3">
        <p className="text-sm font-black text-[#071527]">
          {representative.price
            ? formatBillboardTotalPrice(representative)
            : "—"}
        </p>

        <p className="mt-1 text-sm text-slate-500">
          {representative.pricingUnit || "—"}
        </p>
      </td>

      <td className="px-4 py-3">
        <StatusBadge status="PACKAGE" />
      </td>

      <td className="px-4 py-3">
        <div className="flex justify-end gap-2">
          <ActionButton label="View package sample" onClick={onView}>
            <Eye className="h-4 w-4" />
          </ActionButton>

          <ActionButton label="Edit package billboards" onClick={onEdit}>
            <Edit3 className="h-4 w-4" />
          </ActionButton>

          {readyCount > 0 && (
            <ActionButton
              label="Submit package billboards"
              onClick={onSubmit}
              disabled={submitLoading}
              variant="success"
            >
              <Send className="h-4 w-4" />
            </ActionButton>
          )}

          <ActionButton
            label="Delete package billboards"
            onClick={onDelete}
            disabled={deleteLoading}
            variant="danger"
          >
            <Trash2 className="h-4 w-4" />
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
  onEdit,
  onSubmit,
  onDelete,
  submitLoading,
  deleteLoading,
}: {
  billboard: Billboard;
  selected: boolean;
  onToggleSelect: () => void;
  onView: () => void;
  onEdit: () => void;
  onSubmit: () => void;
  onDelete: () => void;
  submitLoading: boolean;
  deleteLoading: boolean;
}) {
  return (
    <tr
      className={`border-b border-slate-100 transition last:border-b-0 ${
        selected ? "bg-[#F5A623]/8" : "hover:bg-white"
      }`}
    >
      <td className="px-4 py-3">
        {canSubmitBillboard(billboard) ? (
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

              {canSubmitBillboard(billboard) && (
                <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-black text-emerald-700">
                  Ready to submit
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
        <div className="flex items-start gap-2">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#F5A623]" />

          <div>
            <p className="text-sm font-bold text-[#122B4E]">
              {billboard.city || "Unknown city"}
            </p>

            <p className="mt-1 text-sm text-slate-500">
              {[billboard.province, billboard.country]
                .filter(Boolean)
                .join(", ") || "No location"}
            </p>
          </div>
        </div>
      </td>

      <td className="px-4 py-3">
        <p className="text-sm font-black text-[#071527]">
          {billboard.price ? formatBillboardTotalPrice(billboard) : "—"}
        </p>

        <p className="mt-1 text-sm text-slate-500">
          {billboard.pricingUnit || "—"}
        </p>
      </td>

      <td className="px-4 py-3">
        <StatusBadge status={billboard.status || "DRAFT"} />
      </td>

      <td className="px-4 py-3">
        <TableActions
          billboard={billboard}
          onView={onView}
          onEdit={onEdit}
          onSubmit={onSubmit}
          onDelete={onDelete}
          submitLoading={submitLoading}
          deleteLoading={deleteLoading}
        />
      </td>
    </tr>
  );
}

function RoadPackageMobileCard({
  item,
  onView,
  onEdit,
  onSubmit,
  onDelete,
  submitLoading,
  deleteLoading,
}: {
  item: RoadPackageInventoryItem;
  onView: () => void;
  onEdit: () => void;
  onSubmit: () => void;
  onDelete: () => void;
  submitLoading: boolean;
  deleteLoading: boolean;
}) {
  const representative = item.representative;
  const readyCount = item.billboards.filter(canSubmitBillboard).length;

  return (
    <div className="rounded-[1.2rem] border border-[#F5A623]/35 bg-[#FFF7E8]/85 p-3 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[0.9rem] bg-[#122B4E] text-xs font-black text-white">
            {item.billboards.length}
          </div>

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

        <MobileActionButton label="Edit package" onClick={onEdit}>
          <Edit3 className="h-4 w-4" />
        </MobileActionButton>

        {readyCount > 0 && (
          <MobileActionButton
            label="Submit package"
            onClick={onSubmit}
            disabled={submitLoading}
            variant="success"
          >
            <Send className="h-4 w-4" />
          </MobileActionButton>
        )}

        <MobileActionButton
          label="Delete package"
          onClick={onDelete}
          disabled={deleteLoading}
          variant="danger"
        >
          <Trash2 className="h-4 w-4" />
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
  onEdit,
  onSubmit,
  onDelete,
  submitLoading,
  deleteLoading,
}: {
  billboard: Billboard;
  selected: boolean;
  onToggleSelect: () => void;
  onView: () => void;
  onEdit: () => void;
  onSubmit: () => void;
  onDelete: () => void;
  submitLoading: boolean;
  deleteLoading: boolean;
}) {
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
          {canSubmitBillboard(billboard) && (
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

            {canSubmitBillboard(billboard) && (
              <span className="mt-2 inline-flex rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-black text-emerald-700">
                Ready to submit
              </span>
            )}
          </div>
        </div>

        <StatusBadge status={billboard.status || "DRAFT"} />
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

        <MobileActionButton label="Edit billboard" onClick={onEdit}>
          <Edit3 className="h-4 w-4" />
        </MobileActionButton>

        {canSubmitBillboard(billboard) && (
          <MobileActionButton
            label="Submit billboard"
            onClick={onSubmit}
            disabled={submitLoading}
            variant="success"
          >
            <Send className="h-4 w-4" />
          </MobileActionButton>
        )}

        <Link
          href={`/partner/availability?billboardId=${billboard.id}`}
          className="flex items-center justify-center rounded-[0.9rem] border border-slate-200 bg-white px-3 py-2.5 text-[#122B4E] transition hover:border-[#F5A623]"
          aria-label="Manage availability"
        >
          <CalendarDays className="h-4 w-4" />
        </Link>

        <MobileActionButton
          label="Delete billboard"
          onClick={onDelete}
          disabled={deleteLoading}
          variant="danger"
        >
          <Trash2 className="h-4 w-4" />
        </MobileActionButton>
      </div>
    </div>
  );
}

function EmptyBillboardsState() {
  return (
    <div className="flex min-h-[300px] items-center justify-center rounded-[1.25rem] border border-dashed border-slate-200 bg-white/70 p-5 text-center">
      <div>
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5A623]/15 text-[#122B4E]">
          <RadioTower className="h-7 w-7" />
        </div>

        <h4 className="mt-4 font-black text-[#071527]">No billboards yet</h4>

        <p className="mt-2 text-sm leading-6 text-slate-500">
          Click on the map to choose your first billboard location.
        </p>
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
  onEdit,
  onSubmit,
  onDelete,
  submitLoading,
  deleteLoading,
}: {
  billboard: Billboard;
  onView: () => void;
  onEdit: () => void;
  onSubmit: () => void;
  onDelete: () => void;
  submitLoading: boolean;
  deleteLoading: boolean;
}) {
  return (
    <div className="flex justify-end gap-2">
      <ActionButton label="View billboard" onClick={onView}>
        <Eye className="h-4 w-4" />
      </ActionButton>

      <ActionButton label="Edit billboard" onClick={onEdit}>
        <Edit3 className="h-4 w-4" />
      </ActionButton>

      {canSubmitBillboard(billboard) && (
        <ActionButton
          label="Submit billboard"
          onClick={onSubmit}
          disabled={submitLoading}
          variant="success"
        >
          <Send className="h-4 w-4" />
        </ActionButton>
      )}

      <Link
        href={`/partner/availability?billboardId=${billboard.id}`}
        className="flex h-10 w-10 items-center justify-center rounded-[0.9rem] border border-slate-200 bg-white text-[#122B4E] transition hover:-translate-y-0.5 hover:border-[#F5A623] hover:shadow-sm"
        aria-label="Manage availability"
      >
        <CalendarDays className="h-4 w-4" />
      </Link>

      <ActionButton
        label="Delete billboard"
        onClick={onDelete}
        disabled={deleteLoading}
        variant="danger"
      >
        <Trash2 className="h-4 w-4" />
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
            : normalized === "PENDING" || normalized === "SUBMITTED"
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
