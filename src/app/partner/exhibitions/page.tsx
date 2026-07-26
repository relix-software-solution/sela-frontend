"use client";

import Link from "next/link";
import {
  useCallback,
  useDeferredValue,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Eye,
  Landmark,
  Loader2,
  Map,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { DashboardShell } from "@/components/layout/DashboardShell";
import { ServiceGuardLoader } from "@/components/auth/ServiceGuardLoader";
import { GlassCard } from "@/components/ui/GlassCard";
import { StatCard } from "@/components/ui/StatCard";
import { useRequireCompanyService } from "@/hooks/useRequireCompanyService";
import type { Exhibition } from "@/types/exhibition";
import {
  partnerExhibitionsQueryKeys,
  useDeletePartnerExhibitionMutation,
  usePartnerExhibitionsQuery,
  useSubmitPartnerExhibitionMutation,
} from "@/features/exhibitions/partner-exhibitions.hooks";
import { ExhibitionFormModal } from "@/features/exhibitions/components/ExhibitionFormModal";
import { getPartnerExhibition } from "@/features/exhibitions/partner-exhibitions.api";

const PAGE_LIMIT = 20;

export default function PartnerExhibitionsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const serviceGuard = useRequireCompanyService("EXHIBITIONS");

  const [page] = useState(1);
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedExhibition, setSelectedExhibition] =
    useState<Exhibition | null>(null);

  const [loadingEditId, setLoadingEditId] = useState<string | null>(null);
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Exhibition | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const exhibitionsQuery = usePartnerExhibitionsQuery({
    page,
    limit: PAGE_LIMIT,
  });

  const submitMutation = useSubmitPartnerExhibitionMutation();
  const deleteMutation = useDeletePartnerExhibitionMutation();

  const exhibitions = useMemo(
    () => exhibitionsQuery.data?.data ?? [],
    [exhibitionsQuery.data?.data],
  );

  const meta = exhibitionsQuery.data?.meta;

  const stats = useMemo(() => {
    return exhibitions.reduce(
      (acc, exhibition) => {
        const status = normalizeStatus(exhibition.status);

        acc.total += 1;

        if (status === "DRAFT" || !status) acc.draft += 1;
        if (status === "MAP_IN_PROGRESS") acc.mapProgress += 1;
        if (status === "PENDING_APPROVAL") acc.pending += 1;
        if (status === "APPROVED") acc.approved += 1;
        if (hasUploadedMap(exhibition)) acc.withMap += 1;
        if (canSubmitExhibition(exhibition)) acc.ready += 1;

        return acc;
      },
      {
        total: 0,
        draft: 0,
        mapProgress: 0,
        ready: 0,
        pending: 0,
        approved: 0,
        withMap: 0,
      },
    );
  }, [exhibitions]);

  const filteredExhibitions = useMemo(() => {
    const value = deferredSearch.trim().toLowerCase();

    if (!value) return exhibitions;

    return exhibitions.filter((exhibition) => {
      return [
        exhibition.title,
        exhibition.subtitle,
        exhibition.city,
        exhibition.province,
        exhibition.venueName,
        exhibition.status,
      ]
        .filter(Boolean)
        .some((field) => field?.toLowerCase().includes(value));
    });
  }, [exhibitions, deferredSearch]);

  const openCreateModal = useCallback(() => {
    setSelectedExhibition(null);
    setIsFormOpen(true);
  }, []);

  const closeFormModal = useCallback(() => {
    setIsFormOpen(false);
    setSelectedExhibition(null);
  }, []);

  const openEditModal = useCallback(
    async (exhibition: Exhibition) => {
      try {
        setLoadingEditId(exhibition.id);

        const fullExhibition = await queryClient.fetchQuery({
          queryKey: partnerExhibitionsQueryKeys.detail(exhibition.id),
          queryFn: () => getPartnerExhibition(exhibition.id),
          staleTime: 30_000,
        });

        setSelectedExhibition(fullExhibition);
        setIsFormOpen(true);
      } catch {
        toast.error("Could not load exhibition details");
      } finally {
        setLoadingEditId(null);
      }
    },
    [queryClient],
  );

  async function handleSubmitForApproval(exhibition: Exhibition) {
    if (!canSubmitExhibition(exhibition)) {
      toast.error("Confirm the map before submitting this exhibition");
      return;
    }

    try {
      setSubmittingId(exhibition.id);
      await submitMutation.mutateAsync(exhibition.id);
    } finally {
      setSubmittingId(null);
    }
  }

  function requestDelete(exhibition: Exhibition) {
    setDeleteTarget(exhibition);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;

    try {
      setDeletingId(deleteTarget.id);
      await deleteMutation.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setDeletingId(null);
    }
  }

  if (serviceGuard.isChecking) {
    return <ServiceGuardLoader title="Exhibitions" />;
  }

  return (
    <DashboardShell
      variant="partner"
      title="Exhibitions"
      description="Create exhibitions, upload floor plans, and manage booth maps."
    >
      <ExhibitionFormModal
        open={isFormOpen}
        exhibition={selectedExhibition}
        onClose={closeFormModal}
        onCreated={(createdExhibition) => {
          router.push(`/partner/exhibitions/${createdExhibition.id}/map`);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete exhibition?"
        description={
          deleteTarget
            ? `You are about to delete "${deleteTarget.title}". This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete exhibition"
        loading={Boolean(deletingId)}
        tone="danger"
        onCancel={() => {
          if (deletingId) return;
          setDeleteTarget(null);
        }}
        onConfirm={() => void confirmDelete()}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        <StatCard
          title="Total"
          value={String(meta?.total ?? stats.total)}
          description="Created exhibitions"
          icon={Landmark}
          tone="navy"
        />

        <StatCard
          title="Draft"
          value={String(stats.draft)}
          description="Basic info only"
          icon={Edit3}
          tone="blue"
        />

        <StatCard
          title="With Map"
          value={String(stats.withMap)}
          description="Map file uploaded"
          icon={Map}
          tone="navy"
        />

        <StatCard
          title="Ready"
          value={String(stats.ready)}
          description="Can submit"
          icon={CheckCircle2}
          tone="green"
        />

        <StatCard
          title="Pending"
          value={String(stats.pending)}
          description="Waiting approval"
          icon={Send}
          tone="orange"
        />

        <StatCard
          title="Approved"
          value={String(stats.approved)}
          description="Publicly visible"
          icon={ShieldCheck}
          tone="green"
        />
      </div>

      <GlassCard className="mt-5">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-3xl">
            <p className="text-xs font-extrabold uppercase tracking-[0.24em] text-[#F5A623]">
              Exhibition Center
            </p>

            <h2 className="mt-2 text-xl font-black tracking-tight text-[#071527] sm:text-2xl">
              Manage exhibitions
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Create the exhibition profile first, then continue to the map
              workflow to upload the floor plan, draw booths, confirm, and
              submit for approval.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => void exhibitionsQuery.refetch()}
              disabled={exhibitionsQuery.isFetching}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-[#122B4E] shadow-sm transition hover:-translate-y-0.5 hover:border-[#F5A623] disabled:cursor-not-allowed disabled:opacity-60 sm:w-fit"
            >
              {exhibitionsQuery.isFetching ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              Refresh
            </button>

            <button
              type="button"
              onClick={openCreateModal}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#122B4E]/20 transition hover:-translate-y-0.5 hover:bg-[#0d213d] sm:w-fit"
            >
              <Plus className="h-4 w-4" />
              New Exhibition
            </button>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-3 rounded-2xl border border-white/80 bg-white/70 px-4 py-3.5 shadow-sm transition focus-within:border-[#F5A623]/50 focus-within:bg-white/90">
          <Search className="h-5 w-5 shrink-0 text-slate-400" />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by title, city, venue, or status..."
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

        <div className="mt-5 overflow-hidden rounded-[1.75rem] border border-white/80 bg-white/55">
          {exhibitionsQuery.isLoading && (
            <CenteredState
              icon={<Loader2 className="h-5 w-5 animate-spin" />}
              title="Loading exhibitions..."
              description="Preparing your exhibition workspace."
            />
          )}

          {exhibitionsQuery.isError && (
            <CenteredState
              icon={<Landmark className="h-7 w-7" />}
              title="Could not load exhibitions"
              description="Make sure the backend is running and your Company Admin token is valid."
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
                title={
                  search.trim()
                    ? "No matching exhibitions"
                    : "No exhibitions found"
                }
                description={
                  search.trim()
                    ? "Try another search value or clear the search field."
                    : "Create your first exhibition, then upload its floor plan and add booths."
                }
                action={
                  !search.trim() ? (
                    <button
                      type="button"
                      onClick={openCreateModal}
                      className="mt-5 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-5 py-3 text-sm font-black text-white"
                    >
                      <Plus className="h-4 w-4" />
                      Create exhibition
                    </button>
                  ) : undefined
                }
              />
            )}

          {!exhibitionsQuery.isLoading &&
            !exhibitionsQuery.isError &&
            filteredExhibitions.length > 0 && (
              <div className="grid gap-4 p-3 md:grid-cols-2 2xl:grid-cols-3">
                {filteredExhibitions.map((exhibition) => (
                  <ExhibitionCard
                    key={exhibition.id}
                    exhibition={exhibition}
                    loadingEditId={loadingEditId}
                    submittingId={submittingId}
                    deletingId={deletingId}
                    onEdit={() => void openEditModal(exhibition)}
                    onSubmit={() => void handleSubmitForApproval(exhibition)}
                    onDelete={() => requestDelete(exhibition)}
                  />
                ))}
              </div>
            )}
        </div>
      </GlassCard>
    </DashboardShell>
  );
}

function ExhibitionCard({
  exhibition,
  loadingEditId,
  submittingId,
  deletingId,
  onEdit,
  onSubmit,
  onDelete,
}: {
  exhibition: Exhibition;
  loadingEditId: string | null;
  submittingId: string | null;
  deletingId: string | null;
  onEdit: () => void;
  onSubmit: () => void;
  onDelete: () => void;
}) {
  const editLoading = loadingEditId === exhibition.id;
  const submitLoading = submittingId === exhibition.id;
  const deleteLoading = deletingId === exhibition.id;

  const boothCount = getBoothCount(exhibition);
  const location =
    [exhibition.city, exhibition.province].filter(Boolean).join(", ") ||
    "No location";

  return (
    <article className="group overflow-hidden rounded-[1.75rem] border border-white/80 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl hover:shadow-[#122B4E]/10">
      <div className="relative h-2 bg-[#122B4E]">
        <div className="absolute inset-y-0 left-0 w-1/3 bg-[#F5A623]" />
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
                {exhibition.subtitle || `ID: ${exhibition.id.slice(0, 8)}`}
              </p>
            </div>
          </div>

          <StatusBadge status={exhibition.status || "DRAFT"} />
        </div>

        <div className="mt-5 grid gap-3 rounded-3xl bg-[#F7F8FA] p-4 sm:grid-cols-2">
          <InfoBlock label="Venue" value={exhibition.venueName || "—"} />
          <InfoBlock label="Location" value={location} />
          <InfoBlock label="Start" value={formatDate(exhibition.startsAt)} />
          <InfoBlock label="End" value={formatDate(exhibition.endsAt)} />
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <MapStatusBadge exhibition={exhibition} />

          <span
            className={`inline-flex rounded-full px-3 py-1.5 text-xs font-black ${
              boothCount > 0
                ? "bg-emerald-500/10 text-emerald-700"
                : "bg-slate-500/10 text-slate-500"
            }`}
          >
            {boothCount > 0 ? `${boothCount} Booths` : "No Booths"}
          </span>

          <span
            className={`inline-flex rounded-full px-3 py-1.5 text-xs font-black ${
              exhibition.mapConfirmedAt ||
              normalizeStatus(exhibition.status) === "MAP_CONFIRMED"
                ? "bg-emerald-500/10 text-emerald-700"
                : "bg-[#F5A623]/15 text-[#122B4E]"
            }`}
          >
            {exhibition.mapConfirmedAt ||
            normalizeStatus(exhibition.status) === "MAP_CONFIRMED"
              ? "Map Confirmed"
              : "Not Confirmed"}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2">
          <Link
            href={`/partner/exhibitions/${exhibition.id}/map`}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-black text-[#122B4E] transition hover:border-[#F5A623] hover:bg-[#FFF8EA]"
          >
            <Eye className="h-4 w-4" />
            Open
          </Link>

          <button
            type="button"
            onClick={onEdit}
            disabled={editLoading}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-black text-[#122B4E] transition hover:border-[#F5A623] hover:bg-[#FFF8EA] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {editLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Edit3 className="h-4 w-4" />
            )}
            Edit
          </button>

          <Link
            href={`/partner/exhibitions/${exhibition.id}/map`}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-black text-[#122B4E] transition hover:border-[#F5A623] hover:bg-[#FFF8EA]"
          >
            <Map className="h-4 w-4" />
            Map
          </Link>

          <button
            type="button"
            onClick={onDelete}
            disabled={deleteLoading}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-black text-red-500 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {deleteLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
            Delete
          </button>
        </div>

        {canSubmitExhibition(exhibition) && (
          <button
            type="button"
            onClick={onSubmit}
            disabled={submitLoading}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-black text-white shadow-lg shadow-emerald-600/20 transition hover:-translate-y-0.5 hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            Submit for approval
          </button>
        )}
      </div>
    </article>
  );
}

function ActionButton({
  children,
  disabled,
  onClick,
}: {
  children: ReactNode;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex h-10 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 text-xs font-black text-[#122B4E] transition hover:-translate-y-0.5 hover:border-[#F5A623] hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-60"
    >
      {children}
    </button>
  );
}

function ActionLink({
  href,
  icon,
  children,
  mobile,
}: {
  href: string;
  icon: ReactNode;
  children: ReactNode;
  mobile?: boolean;
}) {
  return (
    <Link
      href={href}
      className={
        mobile
          ? "flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-bold text-[#122B4E] transition hover:border-[#F5A623]"
          : "flex h-10 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 text-xs font-black text-[#122B4E] transition hover:-translate-y-0.5 hover:border-[#F5A623] hover:shadow-sm"
      }
    >
      {icon}
      {children}
    </Link>
  );
}

function DisabledAction({ label }: { label: string }) {
  return (
    <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-100 bg-slate-50 px-3 py-2.5 text-sm font-bold text-slate-300">
      <ShieldCheck className="h-4 w-4" />
      {label}
    </div>
  );
}

function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  loading,
  tone,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  loading: boolean;
  tone: "danger";
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!open) return null;

  const confirmClassName =
    tone === "danger"
      ? "bg-red-500 text-white shadow-lg shadow-red-500/20 hover:bg-red-600"
      : "bg-[#122B4E] text-white shadow-lg shadow-[#122B4E]/20 hover:bg-[#0d213d]";

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center px-4 py-6">
      <button
        type="button"
        onClick={onCancel}
        disabled={loading}
        className="absolute inset-0 bg-[#071527]/60 backdrop-blur-md disabled:cursor-not-allowed"
        aria-label="Close confirmation"
      />

      <div className="relative z-10 w-full max-w-md rounded-[2rem] border border-white/80 bg-white p-5 shadow-2xl shadow-[#071527]/25">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-red-500">
            <AlertTriangle className="h-6 w-6" />
          </div>

          <div className="min-w-0">
            <h3 className="text-xl font-black text-[#071527]">{title}</h3>
            <p className="mt-2 text-sm font-semibold leading-6 text-slate-500">
              {description}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="rounded-2xl bg-slate-100 px-5 py-3 text-sm font-black text-[#122B4E] transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-black transition disabled:cursor-not-allowed disabled:opacity-70 ${confirmClassName}`}
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function WorkflowBadges({ exhibition }: { exhibition: Exhibition }) {
  const confirmed =
    Boolean(exhibition.mapConfirmedAt) ||
    normalizeStatus(exhibition.status) === "MAP_CONFIRMED";

  return (
    <div className="flex flex-wrap gap-2">
      <MapStatusBadge exhibition={exhibition} />

      <span
        className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-black ${
          hasBooths(exhibition)
            ? "bg-emerald-500/10 text-emerald-700"
            : "bg-slate-500/10 text-slate-500"
        }`}
      >
        {hasBooths(exhibition)
          ? `${getBoothCount(exhibition)} Booths`
          : "No Booths"}
      </span>

      <span
        className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-black ${
          confirmed
            ? "bg-emerald-500/10 text-emerald-700"
            : "bg-[#F5A623]/15 text-[#122B4E]"
        }`}
      >
        {confirmed ? "Map Confirmed" : "Not Confirmed"}
      </span>
    </div>
  );
}

function TableHeader({
  children,
  align = "left",
}: {
  children: ReactNode;
  align?: "left" | "right";
}) {
  return (
    <th
      className={`px-5 py-4 text-xs font-black uppercase tracking-[0.18em] text-[#2D4F7F]/70 ${
        align === "right" ? "text-right" : "text-left"
      }`}
    >
      {children}
    </th>
  );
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

function MapStatusBadge({ exhibition }: { exhibition: Exhibition }) {
  const hasMap = hasUploadedMap(exhibition);

  return (
    <span
      className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-black ${
        hasMap
          ? "bg-emerald-500/10 text-emerald-700"
          : "bg-red-500/10 text-red-600"
      }`}
    >
      {hasMap ? "Map Uploaded" : "Map Missing"}
    </span>
  );
}

function canSubmitExhibition(exhibition: Exhibition) {
  const status = normalizeStatus(exhibition.status);

  if (["PENDING_APPROVAL", "APPROVED", "ARCHIVED"].includes(status)) {
    return false;
  }

  return Boolean(exhibition.mapConfirmedAt) || status === "MAP_CONFIRMED";
}

function canDeleteExhibition(_exhibition: Exhibition) {
  return true;
}

function hasUploadedMap(exhibition: Exhibition) {
  return Boolean(exhibition.mapImageUrl || exhibition.mapPdfUrl);
}

function hasBooths(exhibition: Exhibition) {
  return getBoothCount(exhibition) > 0;
}

function getBoothCount(exhibition: Exhibition) {
  return exhibition._count?.booths ?? exhibition.booths?.length ?? 0;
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
