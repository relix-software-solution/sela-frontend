"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Eye,
  FileImage,
  HardHat,
  ImageIcon,
  Loader2,
  MapPin,
  MessageSquareWarning,
  RadioTower,
  Search,
  Send,
  UserPlus,
  X,
  XCircle,
} from "lucide-react";

import { DashboardShell } from "@/components/layout/DashboardShell";
import { ServiceGuardLoader } from "@/components/auth/ServiceGuardLoader";
import { GlassCard } from "@/components/ui/GlassCard";
import { StatCard } from "@/components/ui/StatCard";
import { useRequireCompanyService } from "@/hooks/useRequireCompanyService";
import { getBillboardCoverImage } from "@/lib/billboard";
import type {
  InstallationAssignment,
  InstallationEvidence,
  PartnerInstallationUnit,
} from "@/types/booking";
import { usePartnerInstallersQuery } from "@/features/installers/partner-installers.hooks";
import {
  useApprovePartnerInstallationUnitMutation,
  useAssignPartnerInstallationUnitInstallersMutation,
  usePartnerInstallationUnitsQuery,
  useRequestPartnerInstallationRevisionMutation,
} from "@/features/installation-units/partner-installation-units.hooks";

type AnyRecord = Record<string, any>;

type UnitStatusFilter =
  | "ALL"
  | "READY"
  | "ASSIGNED"
  | "IN_PROGRESS"
  | "SUBMITTED"
  | "APPROVED"
  | "REVISION";

const statusOptions = [
  { label: "All", value: "ALL" },
  { label: "Ready", value: "READY" },
  { label: "Assigned", value: "ASSIGNED" },
  { label: "In Progress", value: "IN_PROGRESS" },
  { label: "Submitted", value: "SUBMITTED" },
  { label: "Approved", value: "APPROVED" },
  { label: "Revision", value: "REVISION" },
];

export default function PartnerInstallationUnitsPage() {
  const serviceGuard = useRequireCompanyService("BILLBOARDS");

  const [page] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<UnitStatusFilter>("ALL");

  const [assignUnit, setAssignUnit] = useState<PartnerInstallationUnit | null>(
    null,
  );

  const [detailsUnit, setDetailsUnit] =
    useState<PartnerInstallationUnit | null>(null);

  const unitsQuery = usePartnerInstallationUnitsQuery({
    page,
    limit: 100,
    status: statusFilter === "ALL" ? undefined : statusFilter,
  });

  const units = unitsQuery.data?.data ?? [];
  const meta = unitsQuery.data?.meta;

  const counts = useMemo(() => {
    return {
      total: meta?.total ?? units.length,
      ready: units.filter((unit) => getUnitStage(unit) === "READY").length,
      assigned: units.filter((unit) => getUnitStage(unit) === "ASSIGNED")
        .length,
      inProgress: units.filter((unit) => getUnitStage(unit) === "IN_PROGRESS")
        .length,
      submitted: units.filter((unit) => getUnitStage(unit) === "SUBMITTED")
        .length,
      approved: units.filter((unit) => getUnitStage(unit) === "APPROVED")
        .length,
      revision: units.filter((unit) => getUnitStage(unit) === "REVISION")
        .length,
    };
  }, [meta?.total, units]);

  const filteredUnits = useMemo(() => {
    const value = search.trim().toLowerCase();

    return units.filter((unit) => {
      const stage = getUnitStage(unit);

      const matchesStatus =
        statusFilter === "ALL" ? true : stage === statusFilter;

      if (!matchesStatus) return false;

      if (!value) return true;

      const billboard = unit.billboard;
      const assignments = getAssignments(unit);
      const evidence = getEvidences(unit);

      return [
        unit.id,
        unit.status,
        stage,
        unit.customerNotes,
        unit.companyNotes,
        billboard?.title,
        billboard?.city,
        billboard?.province,
        billboard?.country,
        billboard?.addressText,
        ...assignments.flatMap((assignment) => [
          assignment.status,
          assignment.notes,
          assignment.installer?.fullName,
          assignment.installer?.email,
        ]),
        ...evidence.flatMap((item) => [item.type, item.notes, item.url]),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(value);
    });
  }, [search, statusFilter, units]);

  if (serviceGuard.isChecking) {
    return <ServiceGuardLoader title="Installation Units" />;
  }

  return (
    <DashboardShell
      variant="partner"
      title="Installation Units"
      description="Assign installers, review installation evidence, request revisions, and approve final installations."
    >
      <AssignInstallersModal
        unit={assignUnit}
        open={Boolean(assignUnit)}
        onClose={() => setAssignUnit(null)}
      />

      <InstallationUnitDetailsModal
        unit={detailsUnit}
        open={Boolean(detailsUnit)}
        onClose={() => setDetailsUnit(null)}
      />

      <div className="space-y-4">
        <section className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
          <StatCard
            title="Total Units"
            value={String(counts.total)}
            description="Physical billboards"
            icon={ClipboardList}
            tone="navy"
          />

          <StatCard
            title="Ready"
            value={String(counts.ready)}
            description="Need assignment"
            icon={UserPlus}
            tone="orange"
          />

          <StatCard
            title="Assigned"
            value={String(counts.assigned)}
            description="With installers"
            icon={HardHat}
            tone="blue"
          />

          <StatCard
            title="Submitted"
            value={String(counts.submitted)}
            description="Waiting review"
            icon={FileImage}
            tone="navy"
          />

          <StatCard
            title="Approved"
            value={String(counts.approved)}
            description="Completed"
            icon={CheckCircle2}
            tone="green"
          />

          <StatCard
            title="Revision"
            value={String(counts.revision)}
            description="Needs fix"
            icon={MessageSquareWarning}
            tone="orange"
          />
        </section>

        <GlassCard className="overflow-hidden rounded-[1.6rem] p-0">
          <section className="border-b border-slate-200/70 px-4 py-5 sm:px-5">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
              <div className="max-w-4xl">
                <p className="text-[11px] font-black uppercase tracking-[0.3em] text-[#F5A623]">
                  Installation Workflow
                </p>

                <h2 className="mt-2 text-2xl font-black tracking-tight text-[#071527]">
                  Manage installation units
                </h2>

                <p className="mt-1 text-sm leading-6 text-[#60728D]">
                  Assign field workers, view customer creatives, review
                  installer evidence, and approve final installation results.
                </p>
              </div>

              <div className="rounded-[1rem] bg-[#122B4E] px-4 py-3 text-sm font-black text-white shadow-lg shadow-[#122B4E]/15">
                {counts.submitted} waiting review
              </div>
            </div>

            <div className="mt-5 grid gap-3 lg:grid-cols-[minmax(0,1fr)_360px]">
              <div className="flex min-h-12 items-center gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 shadow-sm transition focus-within:border-[#F5A623]/50">
                <Search className="h-5 w-5 shrink-0 text-slate-400" />

                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by billboard, city, installer, status, evidence, or unit ID..."
                  className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-[#071527] outline-none placeholder:text-slate-400"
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

              <div className="flex gap-2 overflow-x-auto pb-1">
                {statusOptions.map((item) => (
                  <FilterChip
                    key={item.value}
                    label={item.label}
                    active={statusFilter === item.value}
                    onClick={() =>
                      setStatusFilter(item.value as UnitStatusFilter)
                    }
                  />
                ))}
              </div>
            </div>
          </section>

          <section className="bg-white/45 p-3 sm:p-4">
            <div className="overflow-hidden rounded-[1.35rem] border border-slate-200/80 bg-white">
              {unitsQuery.isLoading && (
                <StateBlock>
                  <LoadingBox label="Loading installation units..." />
                </StateBlock>
              )}

              {unitsQuery.isError && (
                <StateBlock>
                  <ErrorBox
                    title="Could not load installation units"
                    description="Make sure the backend is running and your Company Admin token is valid."
                  />
                </StateBlock>
              )}

              {!unitsQuery.isLoading &&
                !unitsQuery.isError &&
                filteredUnits.length === 0 && (
                  <StateBlock>
                    <EmptyBox
                      icon={<ClipboardList className="h-7 w-7" />}
                      title="No installation units found"
                      description="Units appear after booking items are approved and installation units are created."
                    />
                  </StateBlock>
                )}

              {!unitsQuery.isLoading &&
                !unitsQuery.isError &&
                filteredUnits.length > 0 && (
                  <>
                    <div className="hidden overflow-x-auto xl:block">
                      <table className="w-full min-w-[1180px] text-left">
                        <thead>
                          <tr className="border-b border-slate-100 bg-[#F7F9FC]">
                            <TableHead>Billboard</TableHead>
                            <TableHead>Creative</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Installers</TableHead>
                            <TableHead>Evidence</TableHead>
                            <TableHead align="right">Actions</TableHead>
                          </tr>
                        </thead>

                        <tbody>
                          {filteredUnits.map((unit) => (
                            <InstallationUnitRow
                              key={unit.id}
                              unit={unit}
                              onView={() => setDetailsUnit(unit)}
                              onAssign={() => setAssignUnit(unit)}
                            />
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="grid gap-3 p-3 xl:hidden">
                      {filteredUnits.map((unit) => (
                        <InstallationUnitCard
                          key={unit.id}
                          unit={unit}
                          onView={() => setDetailsUnit(unit)}
                          onAssign={() => setAssignUnit(unit)}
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

function InstallationUnitRow({
  unit,
  onView,
  onAssign,
}: {
  unit: PartnerInstallationUnit;
  onView: () => void;
  onAssign: () => void;
}) {
  const image = unit.billboard ? getBillboardCoverImage(unit.billboard) : null;
  const assignments = getAssignments(unit);
  const evidences = getEvidences(unit);
  const stage = getUnitStage(unit);

  return (
    <tr className="border-b border-slate-100 transition hover:bg-[#F8FAFC] last:border-b-0">
      <td className="px-4 py-4">
        <div className="flex items-center gap-3">
          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-[1rem] bg-[#122B4E] text-white">
            {image ? (
              <img
                src={image}
                alt={unit.billboard?.title || "Billboard"}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <ImageIcon className="h-5 w-5" />
              </div>
            )}
          </div>

          <div className="min-w-0">
            <p className="line-clamp-1 font-black text-[#071527]">
              {unit.billboard?.title || "Billboard installation"}
            </p>

            <p className="mt-1 line-clamp-1 text-xs font-semibold text-slate-500">
              {formatLocation(unit)} · ID: {unit.id.slice(0, 8)}
            </p>
          </div>
        </div>
      </td>

      <td className="px-4 py-4">
        <CreativeLinks unit={unit} />
      </td>

      <td className="px-4 py-4">
        <StatusBadge status={unit.status || "PENDING_INSTALLATION"} />
      </td>

      <td className="px-4 py-4">
        <p className="text-sm font-black text-[#122B4E]">
          {assignments.length}
        </p>
        <p className="mt-1 text-xs font-semibold text-slate-500">
          assigned installer{assignments.length === 1 ? "" : "s"}
        </p>
      </td>

      <td className="px-4 py-4">
        <p className="text-sm font-black text-[#122B4E]">{evidences.length}</p>
        <p className="mt-1 text-xs font-semibold text-slate-500">
          evidence file{evidences.length === 1 ? "" : "s"}
        </p>
      </td>

      <td className="px-4 py-4">
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onView}
            className="flex h-10 w-10 items-center justify-center rounded-[0.9rem] border border-slate-200 bg-white text-[#122B4E] transition hover:-translate-y-0.5 hover:border-[#F5A623] hover:shadow-sm"
            aria-label="View unit"
          >
            <Eye className="h-4 w-4" />
          </button>

          {stage !== "APPROVED" && (
            <button
              type="button"
              onClick={onAssign}
              className="flex h-10 w-10 items-center justify-center rounded-[0.9rem] border border-[#F5A623]/40 bg-[#FFF8EA] text-[#122B4E] transition hover:-translate-y-0.5 hover:bg-[#F5A623]"
              aria-label="Assign installers"
            >
              <UserPlus className="h-4 w-4" />
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}

function InstallationUnitCard({
  unit,
  onView,
  onAssign,
}: {
  unit: PartnerInstallationUnit;
  onView: () => void;
  onAssign: () => void;
}) {
  const assignments = getAssignments(unit);
  const evidences = getEvidences(unit);
  const stage = getUnitStage(unit);
  const image = unit.billboard ? getBillboardCoverImage(unit.billboard) : null;

  return (
    <article className="overflow-hidden rounded-[1.3rem] border border-slate-200/80 bg-white shadow-sm">
      <div className="relative h-44 bg-[#122B4E]">
        {image ? (
          <img
            src={image}
            alt={unit.billboard?.title || "Billboard"}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-white">
            <RadioTower className="h-10 w-10 opacity-80" />
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-[#071527]/75 via-transparent to-transparent" />

        <div className="absolute left-4 top-4">
          <StatusBadge status={unit.status || "PENDING_INSTALLATION"} />
        </div>

        <div className="absolute bottom-4 left-4 right-4">
          <h3 className="line-clamp-1 text-lg font-black text-white">
            {unit.billboard?.title || "Billboard installation"}
          </h3>

          <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-white/80">
            <MapPin className="h-3.5 w-3.5 text-[#F5A623]" />
            {formatLocation(unit)}
          </p>
        </div>
      </div>

      <div className="p-4">
        <div className="grid gap-3 rounded-2xl bg-[#F8FAFC] p-3 sm:grid-cols-2">
          <InfoBlock label="Installers" value={String(assignments.length)} />
          <InfoBlock label="Evidence" value={String(evidences.length)} />
          <InfoBlock
            label="Creative"
            value={hasCreative(unit) ? "Uploaded" : "No creative"}
          />
          <InfoBlock label="Unit ID" value={unit.id.slice(0, 8)} />
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onView}
            className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-bold text-[#122B4E] transition hover:border-[#F5A623]"
          >
            <Eye className="h-4 w-4" />
            View
          </button>

          {stage !== "APPROVED" && (
            <button
              type="button"
              onClick={onAssign}
              className="flex items-center justify-center gap-2 rounded-2xl border border-[#F5A623]/40 bg-[#FFF8EA] px-3 py-2.5 text-sm font-bold text-[#122B4E] transition hover:bg-[#F5A623]"
            >
              <UserPlus className="h-4 w-4" />
              Assign
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function AssignInstallersModal({
  open,
  unit,
  onClose,
}: {
  open: boolean;
  unit: PartnerInstallationUnit | null;
  onClose: () => void;
}) {
  const [selectedInstallerIds, setSelectedInstallerIds] = useState<string[]>(
    [],
  );
  const [notes, setNotes] = useState("");

  const installersQuery = usePartnerInstallersQuery({
    page: 1,
    limit: 100,
  });

  const assignMutation = useAssignPartnerInstallationUnitInstallersMutation();

  const installers = (installersQuery.data?.data ?? []).filter(
    (installer) => normalizeStatus(installer.status) === "ACTIVE",
  );

  useEffect(() => {
    if (!open || !unit) return;

    setSelectedInstallerIds(
      getAssignments(unit)
        .map((assignment) => assignment.installerId)
        .filter(Boolean) as string[],
    );
    setNotes("");
  }, [open, unit]);

  useEffect(() => {
    if (!open) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [open]);

  if (!open || !unit) return null;
  const installationUnitId = unit.id;

  function toggleInstaller(installerId: string) {
    setSelectedInstallerIds((current) =>
      current.includes(installerId)
        ? current.filter((id) => id !== installerId)
        : [...current, installerId],
    );
  }

  async function handleAssign() {
    if (selectedInstallerIds.length === 0) return;

    await assignMutation.mutateAsync({
      installationUnitId,
      installerIds: selectedInstallerIds,
      notes,
    });

    setSelectedInstallerIds([]);
    setNotes("");
    onClose();
  }

  return (
    <BaseModal
      maxWidth="max-w-4xl"
      onClose={onClose}
      icon={<UserPlus className="h-6 w-6" />}
      eyebrow="Assign Installers"
      title="Choose installation workers"
      description="Assign one or more active installers to this physical billboard."
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={assignMutation.isPending}
            className="h-12 rounded-[1rem] border border-slate-200 bg-white px-6 text-sm font-black text-[#122B4E] shadow-sm transition hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleAssign}
            disabled={
              assignMutation.isPending || selectedInstallerIds.length === 0
            }
            className="flex h-12 items-center justify-center gap-2 rounded-[1rem] bg-[#122B4E] px-6 text-sm font-black text-white shadow-md shadow-[#122B4E]/18 transition hover:-translate-y-0.5 hover:bg-[#0d213d] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {assignMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            Assign installers
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <section className="rounded-[1.35rem] border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="text-base font-black text-[#071527]">
            {unit.billboard?.title || "Installation unit"}
          </h3>

          <p className="mt-1 text-xs font-bold text-slate-500">
            Unit ID: {unit.id}
          </p>

          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <InfoTile label="Location" value={formatLocation(unit)} />
            <InfoTile
              label="Current status"
              value={formatEnumLabel(unit.status || "PENDING_INSTALLATION")}
            />
            <InfoTile
              label="Existing assignments"
              value={String(getAssignments(unit).length)}
            />
          </div>
        </section>

        <section className="rounded-[1.35rem] border border-slate-200 bg-white p-4 shadow-sm">
          <label className="mb-2 block text-sm font-black text-[#122B4E]">
            Assignment notes
          </label>

          <textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            rows={3}
            placeholder="Install by Sunday, contact site guard, upload clear photos..."
            className="w-full resize-none rounded-[1rem] border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-[#071527] outline-none transition focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10"
          />

          <div className="mt-5">
            <p className="mb-3 text-sm font-black text-[#122B4E]">
              Active installers
            </p>

            {installersQuery.isLoading && (
              <div className="flex min-h-32 items-center justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-[#F5A623]" />
              </div>
            )}

            {!installersQuery.isLoading && installers.length === 0 && (
              <EmptyMini label="No active installers found. Create or activate installers first." />
            )}

            {!installersQuery.isLoading && installers.length > 0 && (
              <div className="grid gap-2 sm:grid-cols-2">
                {installers.map((installer) => {
                  const selected = selectedInstallerIds.includes(installer.id);

                  return (
                    <button
                      key={installer.id}
                      type="button"
                      onClick={() => toggleInstaller(installer.id)}
                      className={`rounded-2xl border p-3 text-left transition ${
                        selected
                          ? "border-[#F5A623] bg-[#FFF8EA] ring-4 ring-[#F5A623]/10"
                          : "border-slate-200 bg-white hover:border-[#F5A623]/50"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-black text-[#071527]">
                            {installer.fullName}
                          </p>

                          <p className="mt-1 truncate text-xs font-bold text-slate-500">
                            {installer.email}
                          </p>
                        </div>

                        {selected && (
                          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </BaseModal>
  );
}

function InstallationUnitDetailsModal({
  open,
  unit,
  onClose,
}: {
  open: boolean;
  unit: PartnerInstallationUnit | null;
  onClose: () => void;
}) {
  const approveMutation = useApprovePartnerInstallationUnitMutation();
  const revisionMutation = useRequestPartnerInstallationRevisionMutation();
  const [revisionNotes, setRevisionNotes] = useState("");

  useEffect(() => {
    if (!open) return;
    setRevisionNotes("");
  }, [open, unit?.id]);

  if (!open || !unit) return null;
  const unitId = unit.id;

  const assignments = getAssignments(unit);
  const evidences = getEvidences(unit);
  const canApprove = evidences.length > 0 && getUnitStage(unit) !== "APPROVED";
  const canRequestRevision =
    evidences.length > 0 && getUnitStage(unit) !== "APPROVED";

  async function handleApprove() {
    await approveMutation.mutateAsync(unitId);
    onClose();
  }

  async function handleRevision() {
    if (!revisionNotes.trim()) return;

    await revisionMutation.mutateAsync({
      installationUnitId: unitId,
      companyNotes: revisionNotes.trim(),
    });

    setRevisionNotes("");
    onClose();
  }

  return (
    <BaseModal
      maxWidth="max-w-6xl"
      onClose={onClose}
      icon={<Eye className="h-6 w-6" />}
      eyebrow="Installation Unit"
      title={unit.billboard?.title || "Unit details"}
      description="Review customer creative, assigned installers, submitted evidence, and final approval actions."
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="h-12 rounded-[1rem] border border-slate-200 bg-white px-6 text-sm font-black text-[#122B4E] shadow-sm transition hover:bg-[#F8FAFC]"
          >
            Close
          </button>

          <button
            type="button"
            onClick={handleRevision}
            disabled={
              revisionMutation.isPending ||
              !revisionNotes.trim() ||
              !canRequestRevision
            }
            className="flex h-12 items-center justify-center gap-2 rounded-[1rem] bg-red-50 px-6 text-sm font-black text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {revisionMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <MessageSquareWarning className="h-4 w-4" />
            )}
            Request revision
          </button>

          <button
            type="button"
            onClick={handleApprove}
            disabled={approveMutation.isPending || !canApprove}
            className="flex h-12 items-center justify-center gap-2 rounded-[1rem] bg-emerald-600 px-6 text-sm font-black text-white shadow-md transition hover:-translate-y-0.5 hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {approveMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            Approve installation
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <SummaryTile label="Status" value={formatEnumLabel(unit.status)} />
          <SummaryTile
            label="Stage"
            value={formatEnumLabel(getUnitStage(unit))}
          />
          <SummaryTile label="Installers" value={String(assignments.length)} />
          <SummaryTile label="Evidence" value={String(evidences.length)} />
          <SummaryTile
            label="Creative"
            value={hasCreative(unit) ? "Uploaded" : "Not uploaded"}
          />
        </section>

        <section className="rounded-[1.35rem] border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="font-black text-[#071527]">Billboard details</h3>

          <div className="mt-4 grid gap-3 md:grid-cols-[180px_minmax(0,1fr)]">
            <BillboardImage unit={unit} />

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <InfoTile
                label="Billboard"
                value={unit.billboard?.title || "Billboard"}
              />
              <InfoTile label="Location" value={formatLocation(unit)} />
              <InfoTile label="Unit ID" value={unit.id} />
              <InfoTile
                label="Customer notes"
                value={unit.customerNotes || "No customer notes"}
              />
              <InfoTile
                label="Company notes"
                value={unit.companyNotes || "No company notes"}
              />
            </div>
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          <Panel title="Customer creative">
            <CreativePreview unit={unit} />
          </Panel>

          <Panel title="Installer evidence">
            <EvidenceGallery evidences={evidences} />
          </Panel>
        </section>

        <section className="rounded-[1.35rem] border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="font-black text-[#071527]">Assignments</h3>

          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {assignments.length === 0 && (
              <EmptyMini label="No installers assigned yet" />
            )}

            {assignments.map((assignment) => (
              <AssignmentCard key={assignment.id} assignment={assignment} />
            ))}
          </div>
        </section>

        <section className="rounded-[1.35rem] border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="font-black text-[#071527]">Revision request</h3>

          <p className="mt-1 text-sm leading-6 text-[#60728D]">
            If the evidence is unclear or incomplete, write revision notes and
            send it back to the installer.
          </p>

          <textarea
            value={revisionNotes}
            onChange={(event) => setRevisionNotes(event.target.value)}
            rows={3}
            placeholder="Write revision reason..."
            className="mt-4 w-full resize-none rounded-[1rem] border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-[#071527] outline-none transition focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10"
          />
        </section>
      </div>
    </BaseModal>
  );
}

function BaseModal({
  children,
  icon,
  eyebrow,
  title,
  description,
  footer,
  onClose,
  maxWidth = "max-w-4xl",
}: {
  children: ReactNode;
  icon: ReactNode;
  eyebrow: string;
  title: string;
  description: string;
  footer: ReactNode;
  onClose: () => void;
  maxWidth?: string;
}) {
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto px-4 py-6">
      <button
        type="button"
        aria-label="Close modal"
        onClick={onClose}
        className="fixed inset-0 bg-[#071527]/62 backdrop-blur-sm"
      />

      <div
        className={`relative z-10 flex max-h-[92vh] w-full ${maxWidth} flex-col overflow-hidden rounded-[1.65rem] border border-slate-200 bg-white shadow-2xl shadow-[#071527]/25`}
      >
        <header className="shrink-0 border-b border-slate-200 bg-white px-5 py-4 sm:px-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[1rem] bg-[#122B4E] text-white shadow-md shadow-[#122B4E]/15">
                {icon}
              </div>

              <div className="min-w-0">
                <p className="text-[11px] font-black uppercase tracking-[0.24em] text-[#F5A623]">
                  {eyebrow}
                </p>

                <h2 className="mt-1 text-2xl font-black tracking-tight text-[#071527]">
                  {title}
                </h2>

                <p className="mt-2 max-w-3xl text-sm leading-6 text-[#60728D]">
                  {description}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F4F7FB] text-[#122B4E] transition hover:bg-red-50 hover:text-red-500"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        <div className="sela-scrollbar min-h-0 flex-1 overflow-y-auto bg-[#F6F8FB] p-4 sm:p-5">
          {children}
        </div>

        <footer className="shrink-0 border-t border-slate-200 bg-white px-5 py-4 sm:px-6">
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
            {footer}
          </div>
        </footer>
      </div>
    </div>
  );
}

function BillboardImage({ unit }: { unit: PartnerInstallationUnit }) {
  const image = unit.billboard ? getBillboardCoverImage(unit.billboard) : null;

  return (
    <div className="h-40 overflow-hidden rounded-[1.2rem] bg-[#122B4E] text-white md:h-full">
      {image ? (
        <img
          src={image}
          alt={unit.billboard?.title || "Billboard"}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full items-center justify-center">
          <RadioTower className="h-10 w-10 opacity-80" />
        </div>
      )}
    </div>
  );
}

function CreativePreview({ unit }: { unit: PartnerInstallationUnit }) {
  const creativeImage = getCreativeImageUrl(unit);
  const creativeFile = getCreativeFileUrl(unit);

  if (!creativeImage && !creativeFile) {
    return <EmptyMini label="No customer creative uploaded" />;
  }

  return (
    <div className="space-y-3">
      {creativeImage && (
        <a
          href={creativeImage}
          target="_blank"
          rel="noreferrer"
          className="block overflow-hidden rounded-2xl border border-slate-200 bg-slate-50"
        >
          <img
            src={creativeImage}
            alt="Creative"
            className="max-h-80 w-full object-contain"
          />
        </a>
      )}

      {creativeFile && (
        <a
          href={creativeFile}
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-center gap-2 rounded-2xl border border-[#F5A623]/40 bg-[#FFF8EA] px-4 py-3 text-sm font-black text-[#122B4E] transition hover:bg-[#F5A623]"
        >
          <FileImage className="h-4 w-4" />
          Open creative file
        </a>
      )}

      {unit.customerNotes && (
        <div className="rounded-2xl bg-slate-50 p-4">
          <p className="text-xs font-black uppercase tracking-wide text-slate-400">
            Customer notes
          </p>
          <p className="mt-1 text-sm leading-6 text-[#122B4E]">
            {unit.customerNotes}
          </p>
        </div>
      )}
    </div>
  );
}

function EvidenceGallery({ evidences }: { evidences: InstallationEvidence[] }) {
  if (evidences.length === 0) {
    return <EmptyMini label="No evidence uploaded yet" />;
  }

  return (
    <div className="space-y-3">
      {evidences.map((item) => {
        const evidenceIsImage =
          item.type?.toUpperCase() === "IMAGE" || isImageUrl(item.url);

        return (
          <a
            key={item.id}
            href={item.url}
            target="_blank"
            rel="noreferrer"
            className="block overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 transition hover:border-[#F5A623]"
          >
            {evidenceIsImage ? (
              <div className="bg-white">
                <img
                  src={item.url}
                  alt={item.notes || "Installation evidence"}
                  className="max-h-80 w-full object-contain"
                />
              </div>
            ) : (
              <div className="p-4">
                <p className="text-sm font-black text-[#122B4E]">
                  {item.type || "Evidence"}
                </p>

                <p className="mt-1 break-all text-xs text-slate-500">
                  {item.url}
                </p>
              </div>
            )}

            <div className="border-t border-slate-200 bg-white p-4">
              <p className="text-xs font-black uppercase tracking-wide text-slate-400">
                {item.type || "Evidence"}
              </p>

              <p className="mt-2 text-sm leading-6 text-[#122B4E]">
                {item.notes || "No notes provided."}
              </p>
            </div>
          </a>
        );
      })}
    </div>
  );
}

function AssignmentCard({
  assignment,
}: {
  assignment: InstallationAssignment;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-black text-[#071527]">
            {assignment.installer?.fullName || "Installer"}
          </p>
          <p className="mt-1 truncate text-xs font-bold text-slate-500">
            {assignment.installer?.email || assignment.installerId || "—"}
          </p>
        </div>

        <StatusBadge status={assignment.status || "ASSIGNED"} />
      </div>

      {assignment.notes && (
        <p className="mt-3 text-sm leading-6 text-[#60728D]">
          {assignment.notes}
        </p>
      )}
    </div>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-[1.35rem] border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="font-black text-[#071527]">{title}</h3>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function CreativeLinks({ unit }: { unit: PartnerInstallationUnit }) {
  const creativeImage = getCreativeImageUrl(unit);
  const creativeFile = getCreativeFileUrl(unit);

  if (!creativeImage && !creativeFile) {
    return <p className="text-sm font-bold text-slate-400">No creative</p>;
  }

  return (
    <div className="flex flex-wrap gap-2">
      {creativeImage && (
        <a
          href={creativeImage}
          target="_blank"
          rel="noreferrer"
          className="rounded-full bg-[#F5A623]/15 px-3 py-1 text-xs font-black text-[#122B4E] transition hover:bg-[#F5A623]"
        >
          Image
        </a>
      )}

      {creativeFile && (
        <a
          href={creativeFile}
          target="_blank"
          rel="noreferrer"
          className="rounded-full bg-[#2D4F7F]/10 px-3 py-1 text-xs font-black text-[#2D4F7F] transition hover:bg-[#2D4F7F]/20"
        >
          File
        </a>
      )}
    </div>
  );
}

function getAssignments(unit: PartnerInstallationUnit) {
  return unit.assignments ?? [];
}

function getEvidences(unit: PartnerInstallationUnit): InstallationEvidence[] {
  const assignments = getAssignments(unit);

  return dedupeByUrl([
    ...(unit.evidences ?? []),
    ...assignments.flatMap((assignment) => [
      ...(assignment.evidence ?? []),
      ...(assignment.evidences ?? []),
    ]),
  ]);
}

function getUnitStage(unit: PartnerInstallationUnit): UnitStatusFilter {
  const status = normalizeStatus(unit.status);

  if (
    [
      "READY_FOR_ASSIGNMENT",
      "PENDING_INSTALLATION",
      "CREATIVE_UPLOADED",
    ].includes(status)
  ) {
    return "READY";
  }

  if (["ASSIGNED"].includes(status)) return "ASSIGNED";
  if (["IN_PROGRESS"].includes(status)) return "IN_PROGRESS";
  if (["SUBMITTED", "INSTALLED"].includes(status)) return "SUBMITTED";
  if (["APPROVED"].includes(status)) return "APPROVED";

  if (
    ["REVISION_REQUIRED", "REVISION_REQUESTED", "REVISION_REQUIRED"].includes(
      status,
    )
  ) {
    return "REVISION";
  }

  return "READY";
}

function getCreativeImageUrl(unit: PartnerInstallationUnit) {
  const record = unit as AnyRecord;

  return (
    unit.creativeImageUrl ||
    record.customerCreativeImageUrl ||
    record.creativeUrl ||
    record.creative?.creativeImageUrl ||
    record.creative?.imageUrl ||
    null
  );
}

function getCreativeFileUrl(unit: PartnerInstallationUnit) {
  const record = unit as AnyRecord;

  return (
    unit.creativeFileUrl ||
    record.customerCreativeFileUrl ||
    record.creativeFile ||
    record.creative?.creativeFileUrl ||
    record.creative?.fileUrl ||
    null
  );
}

function hasCreative(unit: PartnerInstallationUnit) {
  return Boolean(getCreativeImageUrl(unit) || getCreativeFileUrl(unit));
}

function formatLocation(unit: PartnerInstallationUnit) {
  const billboard = unit.billboard;

  return (
    [billboard?.city, billboard?.province, billboard?.country]
      .filter(Boolean)
      .join(", ") ||
    billboard?.addressText ||
    "Location"
  );
}

function isImageUrl(url?: string | null) {
  if (!url) return false;

  const cleanUrl = url.split("?")[0]?.toLowerCase() || "";

  return /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(cleanUrl);
}

function StatusBadge({ status }: { status: string }) {
  const normalized = normalizeStatus(status);

  const className =
    normalized === "APPROVED"
      ? "bg-emerald-500/10 text-emerald-700"
      : normalized === "SUBMITTED" || normalized === "INSTALLED"
        ? "bg-[#2D4F7F]/10 text-[#2D4F7F]"
        : normalized === "ASSIGNED" || normalized === "IN_PROGRESS"
          ? "bg-[#F5A623]/15 text-[#122B4E]"
          : normalized === "REVISION_REQUIRED" ||
              normalized === "REVISION_REQUESTED"
            ? "bg-red-500/10 text-red-600"
            : "bg-slate-500/10 text-slate-600";

  return (
    <span
      className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-black ${className}`}
    >
      {formatEnumLabel(status)}
    </span>
  );
}

function FilterChip({
  label,
  active,
  onClick,
}: {
  label: string;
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
      {label}
    </button>
  );
}

function StateBlock({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-72 items-center justify-center px-6">
      {children}
    </div>
  );
}

function LoadingBox({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-white/80 bg-white px-5 py-4 shadow-sm">
      <Loader2 className="h-5 w-5 animate-spin text-[#F5A623]" />
      <p className="text-sm font-bold text-[#122B4E]">{label}</p>
    </div>
  );
}

function ErrorBox({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="text-center">
      <XCircle className="mx-auto h-9 w-9 text-red-500" />
      <h3 className="mt-3 text-xl font-black text-[#071527]">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
        {description}
      </p>
    </div>
  );
}

function EmptyBox({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5A623]/15 text-[#122B4E]">
        {icon}
      </div>

      <h3 className="mt-4 text-xl font-black text-[#071527]">{title}</h3>

      <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
        {description}
      </p>
    </div>
  );
}

function EmptyMini({ label }: { label: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-5 text-center text-sm font-bold text-slate-500">
      {label}
    </div>
  );
}

function TableHead({
  children,
  align = "left",
}: {
  children: ReactNode;
  align?: "left" | "right";
}) {
  return (
    <th
      className={`px-4 py-3 text-xs font-black uppercase tracking-[0.18em] text-[#2D4F7F]/70 ${
        align === "right" ? "text-right" : "text-left"
      }`}
    >
      {children}
    </th>
  );
}

function InfoBlock({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
        {label}
      </p>

      <p className="mt-1 break-words text-sm font-semibold leading-6 text-[#122B4E]">
        {value}
      </p>
    </div>
  );
}

function InfoTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[1rem] border border-slate-200 bg-[#F8FAFC] p-3">
      <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#8EA0BA]">
        {label}
      </p>

      <p className="mt-1 line-clamp-2 text-sm font-black leading-6 text-[#122B4E]">
        {value}
      </p>
    </div>
  );
}

function SummaryTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[1.1rem] border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#8EA0BA]">
        {label}
      </p>

      <p className="mt-2 line-clamp-2 text-sm font-black text-[#122B4E]">
        {value}
      </p>
    </div>
  );
}

function dedupeByUrl(items: InstallationEvidence[]) {
  const seen = new Set<string>();

  return items.filter((item) => {
    const key = item.url || item.id;

    if (seen.has(key)) return false;

    seen.add(key);

    return true;
  });
}

function normalizeStatus(status?: string | null) {
  return (status || "").toUpperCase();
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
