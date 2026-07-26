"use client";

import Link from "next/link";
import { useDeferredValue, useMemo, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  Archive,
  Building2,
  CheckCircle2,
  Eye,
  Landmark,
  Loader2,
  Map,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  X,
  XCircle,
} from "lucide-react";

import { DashboardShell } from "@/components/layout/DashboardShell";
import { GlassCard } from "@/components/ui/GlassCard";
import { StatCard } from "@/components/ui/StatCard";
import type {
  Exhibition,
  ExhibitionBooth,
  ExhibitionStatus,
} from "@/types/exhibition";
import {
  useAdminExhibitionBoothsQuery,
  useAdminExhibitionQuery,
  useAdminExhibitionsQuery,
  useApproveAdminExhibitionMutation,
  useArchiveAdminExhibitionMutation,
  useDeleteAdminExhibitionMutation,
  useRejectAdminExhibitionMutation,
} from "@/features/exhibitions/admin-exhibitions.hooks";

type StatusFilter = "ALL" | ExhibitionStatus;

type ActionTarget =
  | {
      type: "approve";
      exhibition: Exhibition;
    }
  | {
      type: "reject";
      exhibition: Exhibition;
    }
  | {
      type: "archive";
      exhibition: Exhibition;
    }
  | {
      type: "delete";
      exhibition: Exhibition;
    };

const statusFilters: Array<{
  label: string;
  value: StatusFilter;
}> = [
  { label: "All", value: "ALL" },
  { label: "Pending", value: "PENDING_APPROVAL" },
  { label: "Approved", value: "APPROVED" },
  { label: "Rejected", value: "REJECTED" },
  { label: "Draft", value: "DRAFT" },
  { label: "Archived", value: "ARCHIVED" },
];

export default function SuperAdminExhibitionsPage() {
  const [page] = useState(1);
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [status, setStatus] = useState<StatusFilter>("ALL");

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [actionTarget, setActionTarget] = useState<ActionTarget | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const exhibitionsQuery = useAdminExhibitionsQuery({
    page,
    limit: 20,
    status: status === "ALL" ? undefined : status,
  });

  const detailQuery = useAdminExhibitionQuery(selectedId);

  const boothsQuery = useAdminExhibitionBoothsQuery(selectedId, {
    page: 1,
    limit: 500,
  });

  const approveMutation = useApproveAdminExhibitionMutation();
  const rejectMutation = useRejectAdminExhibitionMutation();
  const archiveMutation = useArchiveAdminExhibitionMutation();
  const deleteMutation = useDeleteAdminExhibitionMutation();

  const exhibitions = exhibitionsQuery.data?.data ?? [];
  const meta = exhibitionsQuery.data?.meta;

  const filteredExhibitions = useMemo(() => {
    const value = deferredSearch.trim().toLowerCase();

    if (!value) return exhibitions;

    return exhibitions.filter((exhibition) => {
      return [
        exhibition.title,
        exhibition.subtitle,
        exhibition.company?.name,
        exhibition.city,
        exhibition.province,
        exhibition.venueName,
        exhibition.status,
      ]
        .filter(Boolean)
        .some((item) => item?.toLowerCase().includes(value));
    });
  }, [deferredSearch, exhibitions]);

  const stats = useMemo(() => {
    return exhibitions.reduce(
      (acc, exhibition) => {
        const currentStatus = normalizeStatus(exhibition.status);

        acc.total += 1;

        if (currentStatus === "PENDING_APPROVAL") acc.pending += 1;
        if (currentStatus === "APPROVED") acc.approved += 1;
        if (currentStatus === "REJECTED") acc.rejected += 1;
        if (currentStatus === "ARCHIVED") acc.archived += 1;

        return acc;
      },
      {
        total: 0,
        pending: 0,
        approved: 0,
        rejected: 0,
        archived: 0,
      },
    );
  }, [exhibitions]);

  const isActionLoading =
    approveMutation.isPending ||
    rejectMutation.isPending ||
    archiveMutation.isPending ||
    deleteMutation.isPending;

  async function handleConfirmAction() {
    if (!actionTarget) return;

    const exhibitionId = actionTarget.exhibition.id;

    if (actionTarget.type === "approve") {
      await approveMutation.mutateAsync(exhibitionId);
      closeActionDialog();
      return;
    }

    if (actionTarget.type === "reject") {
      const reason = rejectReason.trim();

      if (reason.length < 3) return;

      await rejectMutation.mutateAsync({
        exhibitionId,
        payload: {
          reason,
        },
      });

      closeActionDialog();
      return;
    }

    if (actionTarget.type === "archive") {
      await archiveMutation.mutateAsync(exhibitionId);
      closeActionDialog();
      return;
    }

    await deleteMutation.mutateAsync(exhibitionId);

    if (selectedId === exhibitionId) {
      setSelectedId(null);
    }

    closeActionDialog();
  }

  function closeActionDialog() {
    setActionTarget(null);
    setRejectReason("");
  }

  return (
    <DashboardShell
      variant="super-admin"
      title="Exhibitions Review"
      description="Review partner exhibitions, approve public listings, reject incomplete maps, or archive old exhibitions."
    >
      <ActionDialog
        target={actionTarget}
        rejectReason={rejectReason}
        setRejectReason={setRejectReason}
        loading={isActionLoading}
        onClose={closeActionDialog}
        onConfirm={() => void handleConfirmAction()}
      />

      <ReviewDrawer
        open={Boolean(selectedId)}
        loading={detailQuery.isLoading || boothsQuery.isLoading}
        exhibition={detailQuery.data}
        booths={boothsQuery.data?.data ?? detailQuery.data?.booths ?? []}
        onClose={() => setSelectedId(null)}
        onApprove={(exhibition) =>
          setActionTarget({ type: "approve", exhibition })
        }
        onReject={(exhibition) =>
          setActionTarget({ type: "reject", exhibition })
        }
        onArchive={(exhibition) =>
          setActionTarget({ type: "archive", exhibition })
        }
        onDelete={(exhibition) =>
          setActionTarget({ type: "delete", exhibition })
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          title="Total"
          value={String(meta?.total ?? stats.total)}
          description="All exhibitions"
          icon={Landmark}
          tone="navy"
        />

        <StatCard
          title="Pending"
          value={String(stats.pending)}
          description="Needs review"
          icon={AlertTriangle}
          tone="orange"
        />

        <StatCard
          title="Approved"
          value={String(stats.approved)}
          description="Publicly visible"
          icon={ShieldCheck}
          tone="green"
        />

        <StatCard
          title="Rejected"
          value={String(stats.rejected)}
          description="Needs partner changes"
          icon={XCircle}
          tone="orange"
        />

        <StatCard
          title="Archived"
          value={String(stats.archived)}
          description="Hidden history"
          icon={Archive}
          tone="blue"
        />
      </div>

      <GlassCard className="mt-5">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-3xl">
            <p className="text-xs font-extrabold uppercase tracking-[0.24em] text-[#F5A623]">
              Super Admin Review
            </p>

            <h2 className="mt-2 text-xl font-black tracking-tight text-[#071527] sm:text-2xl">
              Exhibition approval queue
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Check exhibition content, company, map availability, booth count,
              and decide whether it can go public.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void exhibitionsQuery.refetch()}
            disabled={exhibitionsQuery.isFetching}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 text-sm font-black text-[#122B4E] shadow-sm transition hover:border-[#F5A623] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {exhibitionsQuery.isFetching ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            Refresh
          </button>
        </div>

        <div className="mt-5 grid gap-3 xl:grid-cols-[minmax(0,1fr)_auto]">
          <div className="flex items-center gap-3 rounded-2xl border border-white/80 bg-white/70 px-4 py-3.5 shadow-sm transition focus-within:border-[#F5A623]/50 focus-within:bg-white/90">
            <Search className="h-5 w-5 shrink-0 text-slate-400" />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by title, company, city, venue, or status..."
              className="w-full bg-transparent text-sm font-medium text-[#071527] outline-none placeholder:text-slate-400"
            />

            {search.trim() && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-black text-[#122B4E] transition hover:bg-slate-200"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {statusFilters.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setStatus(item.value)}
                className={`rounded-2xl px-4 py-3 text-xs font-black transition ${
                  status === item.value
                    ? "bg-[#122B4E] text-white shadow-lg shadow-[#122B4E]/15"
                    : "border border-slate-200 bg-white text-[#122B4E] hover:border-[#F5A623]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 overflow-hidden rounded-[1.75rem] border border-white/80 bg-white/55">
          {exhibitionsQuery.isLoading && (
            <CenteredState
              icon={<Loader2 className="h-5 w-5 animate-spin" />}
              title="Loading exhibitions..."
              description="Preparing the review queue."
            />
          )}

          {exhibitionsQuery.isError && (
            <CenteredState
              icon={<AlertTriangle className="h-7 w-7" />}
              title="Could not load exhibitions"
              description="Make sure your Super Admin token is valid and the backend is running."
              action={
                <button
                  type="button"
                  onClick={() => void exhibitionsQuery.refetch()}
                  className="mt-5 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-5 py-3 text-sm font-black text-white"
                >
                  <RefreshCw className="h-4 w-4" />
                  Try again
                </button>
              }
            />
          )}

          {!exhibitionsQuery.isLoading &&
            !exhibitionsQuery.isError &&
            filteredExhibitions.length === 0 && (
              <CenteredState
                icon={<Landmark className="h-7 w-7" />}
                title="No exhibitions found"
                description="Try another filter or clear the search field."
              />
            )}

          {!exhibitionsQuery.isLoading &&
            !exhibitionsQuery.isError &&
            filteredExhibitions.length > 0 && (
              <div className="grid gap-4 p-3 md:grid-cols-2 2xl:grid-cols-3">
                {filteredExhibitions.map((exhibition) => (
                  <AdminExhibitionCard
                    key={exhibition.id}
                    exhibition={exhibition}
                    onReview={() => setSelectedId(exhibition.id)}
                    onApprove={() =>
                      setActionTarget({ type: "approve", exhibition })
                    }
                    onReject={() =>
                      setActionTarget({ type: "reject", exhibition })
                    }
                    onArchive={() =>
                      setActionTarget({ type: "archive", exhibition })
                    }
                    onDelete={() =>
                      setActionTarget({ type: "delete", exhibition })
                    }
                  />
                ))}
              </div>
            )}
        </div>
      </GlassCard>
    </DashboardShell>
  );
}

function AdminExhibitionCard({
  exhibition,
  onReview,
  onApprove,
  onReject,
  onArchive,
  onDelete,
}: {
  exhibition: Exhibition;
  onReview: () => void;
  onApprove: () => void;
  onReject: () => void;
  onArchive: () => void;
  onDelete: () => void;
}) {
  const status = normalizeStatus(exhibition.status);
  const pending = status === "PENDING_APPROVAL";
  const approved = status === "APPROVED";
  const archived = status === "ARCHIVED";

  const boothCount =
    exhibition._count?.booths ?? exhibition.booths?.length ?? 0;
  const hasMap = Boolean(exhibition.mapImageUrl || exhibition.mapPdfUrl);

  return (
    <article className="group overflow-hidden rounded-[1.75rem] border border-white/80 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl hover:shadow-[#122B4E]/10">
      <div className="relative h-2 bg-[#122B4E]">
        <div
          className={`absolute inset-y-0 left-0 ${
            pending
              ? "w-1/2 bg-[#F5A623]"
              : approved
                ? "w-full bg-emerald-500"
                : archived
                  ? "w-full bg-slate-400"
                  : "w-1/3 bg-red-400"
          }`}
        />
      </div>

      <div className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#122B4E] text-white shadow-lg shadow-[#122B4E]/15">
              <Landmark className="h-5 w-5" />
            </div>

            <div className="min-w-0">
              <h3 className="line-clamp-1 text-lg font-black text-[#071527]">
                {exhibition.title}
              </h3>

              <p className="mt-1 line-clamp-1 text-sm font-semibold text-slate-500">
                {exhibition.company?.name ||
                  exhibition.subtitle ||
                  "No company"}
              </p>
            </div>
          </div>

          <StatusBadge status={exhibition.status || "DRAFT"} />
        </div>

        <div className="mt-5 grid gap-3 rounded-3xl bg-[#F7F8FA] p-4 sm:grid-cols-2">
          <InfoBlock label="Venue" value={exhibition.venueName || "—"} />
          <InfoBlock
            label="Location"
            value={
              [exhibition.city, exhibition.province]
                .filter(Boolean)
                .join(", ") || "No location"
            }
          />
          <InfoBlock label="Start" value={formatDate(exhibition.startsAt)} />
          <InfoBlock label="End" value={formatDate(exhibition.endsAt)} />
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <StatusPill
            label={hasMap ? "Map uploaded" : "Map missing"}
            tone={hasMap ? "green" : "red"}
          />

          <StatusPill
            label={boothCount > 0 ? `${boothCount} booths` : "No booths"}
            tone={boothCount > 0 ? "green" : "orange"}
          />

          {exhibition.mapConfirmedAt && (
            <StatusPill label="Map confirmed" tone="green" />
          )}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onReview}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-4 py-3 text-sm font-black text-white transition hover:bg-[#0d213d]"
          >
            <Eye className="h-4 w-4" />
            Review
          </button>

          {canApprove(exhibition) && (
            <button
              type="button"
              onClick={onApprove}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-3 text-sm font-black text-white transition hover:bg-emerald-600"
            >
              <CheckCircle2 className="h-4 w-4" />
              Approve
            </button>
          )}

          {canReject(exhibition) && (
            <button
              type="button"
              onClick={onReject}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-black text-red-500 transition hover:bg-red-100"
            >
              <XCircle className="h-4 w-4" />
              Reject
            </button>
          )}

          {!archived && (
            <button
              type="button"
              onClick={onArchive}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-black text-slate-600 transition hover:border-slate-400"
            >
              <Archive className="h-4 w-4" />
              Archive
            </button>
          )}

          <button
            type="button"
            onClick={onDelete}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-black text-red-500 transition hover:bg-red-100"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </button>
        </div>
      </div>
    </article>
  );
}

function ReviewDrawer({
  open,
  loading,
  exhibition,
  booths,
  onClose,
  onApprove,
  onReject,
  onArchive,
  onDelete,
}: {
  open: boolean;
  loading: boolean;
  exhibition?: Exhibition;
  booths: ExhibitionBooth[];
  onClose: () => void;
  onApprove: (exhibition: Exhibition) => void;
  onReject: (exhibition: Exhibition) => void;
  onArchive: (exhibition: Exhibition) => void;
  onDelete: (exhibition: Exhibition) => void;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex justify-end">
      <button
        type="button"
        onClick={onClose}
        className="absolute inset-0 bg-[#071527]/50 backdrop-blur-sm"
        aria-label="Close review drawer"
      />

      <aside className="relative z-10 flex h-full w-full max-w-xl flex-col overflow-hidden bg-[#F7F8FA] shadow-2xl shadow-[#071527]/30">
        <header className="shrink-0 border-b border-slate-200 bg-white px-5 py-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.2em] text-[#F5A623]">
                Review Details
              </p>

              <h2 className="mt-2 text-xl font-black text-[#071527]">
                {loading ? "Loading..." : exhibition?.title || "Exhibition"}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-[#122B4E] transition hover:bg-red-50 hover:text-red-500"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        <div className="sela-scrollbar min-h-0 flex-1 overflow-y-auto p-5">
          {loading && (
            <div className="flex min-h-80 items-center justify-center">
              <Loader2 className="h-7 w-7 animate-spin text-[#122B4E]" />
            </div>
          )}

          {!loading && exhibition && (
            <div className="space-y-4">
              <div className="rounded-[1.5rem] border border-white bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-black text-[#071527]">
                      {exhibition.title}
                    </h3>

                    <p className="mt-1 text-sm font-semibold leading-6 text-slate-500">
                      {exhibition.subtitle || "No subtitle"}
                    </p>
                  </div>

                  <StatusBadge status={exhibition.status || "DRAFT"} />
                </div>

                <p className="mt-4 text-sm font-semibold leading-6 text-slate-600">
                  {exhibition.description || "No description provided."}
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <ReviewInfo
                  icon={<Building2 />}
                  label="Company"
                  value={exhibition.company?.name || "—"}
                />
                <ReviewInfo
                  icon={<Map />}
                  label="Venue"
                  value={exhibition.venueName || "—"}
                />
                <ReviewInfo label="Country" value={exhibition.country || "—"} />
                <ReviewInfo label="City" value={exhibition.city || "—"} />
                <ReviewInfo
                  label="Starts"
                  value={formatDate(exhibition.startsAt)}
                />
                <ReviewInfo
                  label="Ends"
                  value={formatDate(exhibition.endsAt)}
                />
                <ReviewInfo
                  label="Map image"
                  value={exhibition.mapImageUrl ? "Uploaded" : "Missing"}
                />
                <ReviewInfo
                  label="Map PDF"
                  value={exhibition.mapPdfUrl ? "Uploaded" : "Missing"}
                />
                <ReviewInfo
                  label="Map confirmed"
                  value={exhibition.mapConfirmedAt ? "Yes" : "No"}
                />
                <ReviewInfo
                  label="Booths"
                  value={String(
                    exhibition._count?.booths ?? exhibition.booths?.length ?? 0,
                  )}
                />
              </div>

              {exhibition.rejectionReason && (
                <div className="rounded-[1.5rem] border border-red-100 bg-red-50 p-4">
                  <p className="text-sm font-black text-red-600">
                    Rejection reason
                  </p>

                  <p className="mt-2 text-sm font-semibold leading-6 text-red-600/80">
                    {exhibition.rejectionReason}
                  </p>
                </div>
              )}

              {exhibition.mapImageUrl && (
                <AdminMapPreview
                  title={exhibition.title}
                  mapImageUrl={exhibition.mapImageUrl}
                  booths={booths}
                />
              )}
            </div>
          )}
        </div>

        {exhibition && (
          <footer className="shrink-0 border-t border-slate-200 bg-white p-4">
            <div className="grid grid-cols-2 gap-2">
              {canApprove(exhibition) && (
                <button
                  type="button"
                  onClick={() => onApprove(exhibition)}
                  className="rounded-2xl bg-emerald-500 px-4 py-3 text-sm font-black text-white transition hover:bg-emerald-600"
                >
                  Approve
                </button>
              )}

              {canReject(exhibition) && (
                <button
                  type="button"
                  onClick={() => onReject(exhibition)}
                  className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-black text-red-500 transition hover:bg-red-100"
                >
                  Reject
                </button>
              )}

              {normalizeStatus(exhibition.status) !== "ARCHIVED" && (
                <button
                  type="button"
                  onClick={() => onArchive(exhibition)}
                  className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-black text-slate-600 transition hover:border-slate-400"
                >
                  Archive
                </button>
              )}

              <button
                type="button"
                onClick={() => onDelete(exhibition)}
                className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-black text-red-500 transition hover:bg-red-100"
              >
                Delete
              </button>
            </div>
          </footer>
        )}
      </aside>
    </div>
  );
}

function AdminMapPreview({
  title,
  mapImageUrl,
  booths,
}: {
  title: string;
  mapImageUrl: string;
  booths: ExhibitionBooth[];
}) {
  const [selectedBoothId, setSelectedBoothId] = useState<string | null>(null);

  const selectedBooth =
    booths.find((booth) => booth.id === selectedBoothId) ?? booths[0] ?? null;

  const rectangleBooths = booths.filter(
    (booth) => normalizeStatus(booth.shape) !== "POLYGON",
  );

  const polygonBooths = booths.filter(
    (booth) => normalizeStatus(booth.shape) === "POLYGON",
  );

  return (
    <div className="overflow-hidden rounded-[1.5rem] border border-slate-200 bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
        <div>
          <p className="text-sm font-black text-[#071527]">Interactive map</p>

          <p className="mt-0.5 text-xs font-semibold text-slate-500">
            Click any booth to review its details
          </p>
        </div>

        <StatusPill
          label={booths.length > 0 ? `${booths.length} booths` : "No booths"}
          tone={booths.length > 0 ? "green" : "orange"}
        />
      </div>

      <div className="bg-[#F8FAFC] p-4">
        <div className="overflow-hidden rounded-[1.25rem] border border-slate-200 bg-white">
          <div className="relative w-full bg-white">
            <img
              src={mapImageUrl}
              alt={title}
              className="block h-auto w-full select-none"
              draggable={false}
            />

            <div className="absolute inset-0">
              {rectangleBooths.map((booth) => (
                <AdminRectangleBoothOverlay
                  key={booth.id}
                  booth={booth}
                  selected={selectedBooth?.id === booth.id}
                  onSelect={() => setSelectedBoothId(booth.id)}
                />
              ))}

              <svg
                className="pointer-events-none absolute inset-0 h-full w-full"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
              >
                {polygonBooths.map((booth) => (
                  <AdminPolygonBoothOverlay
                    key={booth.id}
                    booth={booth}
                    selected={selectedBooth?.id === booth.id}
                    onSelect={() => setSelectedBoothId(booth.id)}
                  />
                ))}
              </svg>
            </div>
          </div>
        </div>

        {selectedBooth && (
          <div className="mt-4">
            <AdminBoothDetails booth={selectedBooth} />
          </div>
        )}
      </div>
    </div>
  );
}

function AdminRectangleBoothOverlay({
  booth,
  selected,
  onSelect,
}: {
  booth: ExhibitionBooth;
  selected: boolean;
  onSelect: () => void;
}) {
  const coordinates = booth.coordinates ?? [];

  if (coordinates.length < 2) return null;

  const topLeft = coordinates[0];
  const bottomRight = coordinates[1];

  const x = Math.min(topLeft.x, bottomRight.x);
  const y = Math.min(topLeft.y, bottomRight.y);
  const width = Math.abs(bottomRight.x - topLeft.x);
  const height = Math.abs(bottomRight.y - topLeft.y);

  return (
    <button
      type="button"
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onSelect();
      }}
      className={`absolute z-10 flex items-center justify-center border text-[10px] font-black text-[#071527] shadow-sm transition hover:brightness-105 ${
        selected ? "border-[#071527]" : "border-white/90"
      }`}
      style={{
        left: `${x}%`,
        top: `${y}%`,
        width: `${width}%`,
        height: `${height}%`,
        backgroundColor: booth.color || "#F5A623",
      }}
      title={`${booth.code} - ${booth.title}`}
    >
      <span className="truncate px-1">{booth.code}</span>
    </button>
  );
}

function AdminPolygonBoothOverlay({
  booth,
  selected,
  onSelect,
}: {
  booth: ExhibitionBooth;
  selected: boolean;
  onSelect: () => void;
}) {
  const points = booth.coordinates ?? [];

  if (points.length < 3) return null;

  const bounds = getBoundsFromCoordinates(points);

  return (
    <g>
      <polygon
        points={pointsToSvgPoints(points)}
        fill={booth.color || "#F5A623"}
        stroke={selected ? "#071527" : "#ffffff"}
        strokeWidth={selected ? 0.36 : 0.18}
        vectorEffect="non-scaling-stroke"
        opacity={selected ? 1 : 0.92}
        className="pointer-events-auto cursor-pointer transition hover:brightness-105"
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onSelect();
        }}
      />

      <text
        x={bounds.x + bounds.width / 2}
        y={bounds.y + bounds.height / 2}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize="2.2"
        fontWeight="900"
        fill="#071527"
        pointerEvents="none"
      >
        {booth.code}
      </text>
    </g>
  );
}

function AdminBoothDetails({ booth }: { booth: ExhibitionBooth }) {
  return (
    <div className="rounded-[1.25rem] border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-[#F5A623]">
            Selected Booth
          </p>

          <h3 className="mt-2 text-lg font-black text-[#071527]">
            {booth.code} — {booth.title}
          </h3>

          {booth.description && (
            <p className="mt-2 max-w-2xl text-sm font-semibold leading-6 text-slate-500">
              {booth.description}
            </p>
          )}
        </div>

        <span
          className="h-9 w-9 shrink-0 border border-slate-200 shadow-sm"
          style={{ backgroundColor: booth.color || "#F5A623" }}
        />
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
        <MiniInfo
          label="Status"
          value={formatEnumLabel(booth.status || "AVAILABLE")}
        />

        <MiniInfo
          label="Shape"
          value={formatEnumLabel(booth.shape || "RECTANGLE")}
        />

        <MiniInfo
          label="Sector"
          value={booth.sector?.title || booth.sectorId || "No sector"}
        />

        <MiniInfo
          label="Price"
          value={`${booth.localPrice ?? 0} ${booth.currency || "USD"}`}
        />

        <MiniInfo label="Area" value={booth.area || "—"} />
      </div>

      <details className="mt-4 rounded-2xl border border-slate-200 bg-white p-3">
        <summary className="cursor-pointer text-xs font-black text-[#122B4E]">
          Coordinates
        </summary>

        <pre className="mt-3 max-h-40 overflow-auto rounded-xl bg-slate-950 p-3 text-xs font-semibold text-slate-100">
          {JSON.stringify(booth.coordinates ?? [], null, 2)}
        </pre>
      </details>
    </div>
  );
}

function ActionDialog({
  target,
  rejectReason,
  setRejectReason,
  loading,
  onClose,
  onConfirm,
}: {
  target: ActionTarget | null;
  rejectReason: string;
  setRejectReason: (value: string) => void;
  loading: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  if (!target) return null;

  const config = getActionConfig(target.type);
  const isReject = target.type === "reject";
  const disabled = loading || (isReject && rejectReason.trim().length < 3);

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center px-4 py-6">
      <button
        type="button"
        onClick={onClose}
        disabled={loading}
        className="absolute inset-0 bg-[#071527]/60 backdrop-blur-md disabled:cursor-not-allowed"
      />

      <div className="relative z-10 w-full max-w-lg rounded-[2rem] border border-white/80 bg-white p-5 shadow-2xl shadow-[#071527]/25">
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-500 hover:bg-slate-200 disabled:opacity-60"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-start gap-4 pr-10">
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${config.iconClass}`}
          >
            {config.icon}
          </div>

          <div className="min-w-0">
            <h3 className="text-xl font-black text-[#071527]">
              {config.title}
            </h3>

            <p className="mt-2 text-sm font-semibold leading-6 text-slate-500">
              {config.description.replace("{title}", target.exhibition.title)}
            </p>
          </div>
        </div>

        {isReject && (
          <label className="mt-5 block">
            <span className="mb-2 block text-sm font-black text-[#122B4E]">
              Rejection reason
            </span>

            <textarea
              value={rejectReason}
              onChange={(event) => setRejectReason(event.target.value)}
              rows={4}
              placeholder="Please improve map clarity before approval."
              className="w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-[#071527] outline-none transition focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10"
            />
          </label>
        )}

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-2xl bg-slate-100 px-5 py-3 text-sm font-black text-[#122B4E] transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={disabled}
            className={`flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-black transition disabled:cursor-not-allowed disabled:opacity-60 ${config.buttonClass}`}
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {config.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function getActionConfig(type: ActionTarget["type"]) {
  if (type === "approve") {
    return {
      title: "Approve exhibition?",
      description: 'This will make "{title}" eligible to be public.',
      confirmLabel: "Approve",
      icon: <CheckCircle2 className="h-6 w-6" />,
      iconClass: "bg-emerald-50 text-emerald-600",
      buttonClass: "bg-emerald-500 text-white hover:bg-emerald-600",
    };
  }

  if (type === "reject") {
    return {
      title: "Reject exhibition?",
      description: 'Send "{title}" back to the partner with a reason.',
      confirmLabel: "Reject",
      icon: <XCircle className="h-6 w-6" />,
      iconClass: "bg-red-50 text-red-500",
      buttonClass: "bg-red-500 text-white hover:bg-red-600",
    };
  }

  if (type === "archive") {
    return {
      title: "Archive exhibition?",
      description: 'Archive "{title}" and hide it from active workflows.',
      confirmLabel: "Archive",
      icon: <Archive className="h-6 w-6" />,
      iconClass: "bg-slate-100 text-slate-600",
      buttonClass: "bg-slate-700 text-white hover:bg-slate-800",
    };
  }

  return {
    title: "Delete exhibition?",
    description: 'Delete "{title}" permanently. This action cannot be undone.',
    confirmLabel: "Delete",
    icon: <Trash2 className="h-6 w-6" />,
    iconClass: "bg-red-50 text-red-500",
    buttonClass: "bg-red-500 text-white hover:bg-red-600",
  };
}

function CenteredState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex min-h-72 items-center justify-center px-6 text-center">
      <div>
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5A623]/15 text-[#122B4E]">
          {icon}
        </div>

        <h3 className="mt-4 text-xl font-black text-[#071527]">{title}</h3>

        <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
          {description}
        </p>

        {action}
      </div>
    </div>
  );
}

function ReviewInfo({
  icon,
  label,
  value,
}: {
  icon?: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-[1.25rem] border border-white bg-white p-4 shadow-sm">
      <div className="flex items-center gap-2 text-slate-400">
        {icon ? <span className="[&>svg]:h-4 [&>svg]:w-4">{icon}</span> : null}

        <p className="text-xs font-black uppercase tracking-wide">{label}</p>
      </div>

      <p className="mt-2 line-clamp-2 text-sm font-black text-[#122B4E]">
        {value}
      </p>
    </div>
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

function StatusBadge({ status }: { status: string }) {
  const normalized = normalizeStatus(status);

  const className =
    normalized === "APPROVED"
      ? "bg-emerald-500/10 text-emerald-700"
      : normalized === "PENDING_APPROVAL"
        ? "bg-[#F5A623]/15 text-[#122B4E]"
        : normalized === "REJECTED"
          ? "bg-red-500/10 text-red-600"
          : normalized === "ARCHIVED"
            ? "bg-slate-500/10 text-slate-600"
            : normalized === "MAP_IN_PROGRESS" || normalized === "MAP_CONFIRMED"
              ? "bg-[#2D4F7F]/10 text-[#2D4F7F]"
              : "bg-[#2D4F7F]/10 text-[#2D4F7F]";

  return (
    <span
      className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-black ${className}`}
    >
      {formatEnumLabel(status)}
    </span>
  );
}

function StatusPill({
  label,
  tone,
}: {
  label: string;
  tone: "green" | "red" | "orange" | "navy";
}) {
  const className =
    tone === "green"
      ? "bg-emerald-500/10 text-emerald-700"
      : tone === "red"
        ? "bg-red-500/10 text-red-600"
        : tone === "orange"
          ? "bg-[#F5A623]/15 text-[#122B4E]"
          : "bg-[#122B4E]/10 text-[#122B4E]";

  return (
    <span className={`rounded-full px-3 py-1 text-xs font-black ${className}`}>
      {label}
    </span>
  );
}

function canApprove(exhibition: Exhibition) {
  const status = normalizeStatus(exhibition.status);

  return status === "PENDING_APPROVAL" || status === "REJECTED";
}

function canReject(exhibition: Exhibition) {
  const status = normalizeStatus(exhibition.status);

  return status === "PENDING_APPROVAL" || status === "APPROVED";
}

function normalizeStatus(status?: string | null) {
  return (status || "DRAFT").toUpperCase();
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

function formatEnumLabel(value?: string | null) {
  if (!value) return "—";

  return value
    .toLowerCase()
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getBoundsFromCoordinates(
  coordinates: Array<{ x: number; y: number }>,
) {
  const xs = coordinates.map((point) => point.x);
  const ys = coordinates.map((point) => point.y);

  const minX = xs.length ? Math.min(...xs) : 0;
  const maxX = xs.length ? Math.max(...xs) : 0;
  const minY = ys.length ? Math.min(...ys) : 0;
  const maxY = ys.length ? Math.max(...ys) : 0;

  return {
    x: minX,
    y: minY,
    width: Math.max(0, maxX - minX),
    height: Math.max(0, maxY - minY),
  };
}

function pointsToSvgPoints(points: Array<{ x: number; y: number }>) {
  return points.map((point) => `${point.x},${point.y}`).join(" ");
}

function MiniInfo({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-[#F8FAFC] px-3 py-2">
      <p className="text-xs font-black uppercase tracking-wide text-slate-400">
        {label}
      </p>

      <p className="mt-1 line-clamp-1 text-sm font-black text-[#122B4E]">
        {value}
      </p>
    </div>
  );
}
