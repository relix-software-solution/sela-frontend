"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Eye,
  FileImage,
  ImageIcon,
  Loader2,
  MapPin,
  MessageSquareWarning,
  Play,
  RadioTower,
  Search,
  UploadCloud,
  X,
  XCircle,
} from "lucide-react";

import { DashboardShell } from "@/components/layout/DashboardShell";
import { GlassCard } from "@/components/ui/GlassCard";
import { SelectField } from "@/components/ui/SelectField";
import { StatCard } from "@/components/ui/StatCard";
import { getBillboardCoverImage } from "@/lib/billboard";
import type {
  InstallationEvidence,
  InstallerAssignment,
  PartnerInstallationUnit,
} from "@/types/booking";
import {
  useInstallerAssignmentsQuery,
  useStartInstallerAssignmentMutation,
  useUploadInstallerEvidenceMutation,
} from "@/features/installation-units/installer-assignments.hooks";

type AnyRecord = Record<string, any>;

type UploadState = {
  files: File[];
  notes: string;
};

const statusOptions = [
  {
    label: "All assignments",
    value: "",
    description: "Show every assigned installation task",
  },
  {
    label: "Assigned",
    value: "ASSIGNED",
    description: "Tasks waiting to be started",
  },
  {
    label: "In Progress",
    value: "IN_PROGRESS",
    description: "Tasks currently being installed",
  },
  {
    label: "Submitted",
    value: "SUBMITTED",
    description: "Evidence uploaded and waiting review",
  },
  {
    label: "Approved",
    value: "APPROVED",
    description: "Completed and approved by company",
  },
  {
    label: "Revision Required",
    value: "REVISION_REQUIRED",
    description: "Company requested another evidence upload",
  },
];

export default function InstallerAssignmentsPage() {
  const [page] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [detailsAssignment, setDetailsAssignment] =
    useState<InstallerAssignment | null>(null);
  const [uploadAssignment, setUploadAssignment] =
    useState<InstallerAssignment | null>(null);

  const assignmentsQuery = useInstallerAssignmentsQuery({
    page,
    limit: 100,
    status: status || undefined,
  });

  const assignments = assignmentsQuery.data?.data ?? [];
  const meta = assignmentsQuery.data?.meta;

  const filteredAssignments = useMemo(() => {
    const value = search.trim().toLowerCase();

    if (!value) return assignments;

    return assignments.filter((assignment) => {
      const unit = getAssignmentUnit(assignment);
      const billboard = unit?.billboard;
      const evidences = getAssignmentEvidences(assignment);

      return [
        assignment.id,
        assignment.status,
        assignment.notes,
        assignment.companyNotes,
        assignment.revisionNotes,
        unit?.companyNotes,
        unit?.customerNotes,
        billboard?.title,
        billboard?.city,
        billboard?.province,
        billboard?.country,
        billboard?.addressText,
        ...evidences.flatMap((item) => [item.url, item.notes, item.type]),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(value);
    });
  }, [assignments, search]);

  const counts = useMemo(() => {
    return {
      total: meta?.total ?? assignments.length,
      assigned: assignments.filter(
        (item) => normalizeStatus(item.status) === "ASSIGNED",
      ).length,
      inProgress: assignments.filter(
        (item) => normalizeStatus(item.status) === "IN_PROGRESS",
      ).length,
      submitted: assignments.filter((item) =>
        ["SUBMITTED", "INSTALLED"].includes(normalizeStatus(item.status)),
      ).length,
      approved: assignments.filter(
        (item) => normalizeStatus(item.status) === "APPROVED",
      ).length,
      revision: assignments.filter((item) =>
        ["REVISION_REQUIRED", "REVISION_REQUESTED"].includes(
          normalizeStatus(item.status),
        ),
      ).length,
    };
  }, [assignments, meta?.total]);

  return (
    <DashboardShell
      variant="installer"
      title="My Assignments"
      description="Track billboard installation tasks and upload final work evidence."
    >
      <AssignmentDetailsModal
        open={Boolean(detailsAssignment)}
        assignment={detailsAssignment}
        onClose={() => setDetailsAssignment(null)}
      />

      <UploadEvidenceModal
        open={Boolean(uploadAssignment)}
        assignment={uploadAssignment}
        onClose={() => setUploadAssignment(null)}
      />

      <div className="space-y-4">
        <section className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
          <StatCard
            title="Total"
            value={String(counts.total)}
            description="All tasks"
            icon={ClipboardList}
            tone="navy"
          />

          <StatCard
            title="Assigned"
            value={String(counts.assigned)}
            description="New tasks"
            icon={ClipboardList}
            tone="navy"
          />

          <StatCard
            title="In Progress"
            value={String(counts.inProgress)}
            description="Started work"
            icon={Play}
            tone="orange"
          />

          <StatCard
            title="Submitted"
            value={String(counts.submitted)}
            description="Waiting review"
            icon={UploadCloud}
            tone="blue"
          />

          <StatCard
            title="Revision"
            value={String(counts.revision)}
            description="Needs fix"
            icon={MessageSquareWarning}
            tone="orange"
          />

          <StatCard
            title="Approved"
            value={String(counts.approved)}
            description="Completed"
            icon={CheckCircle2}
            tone="green"
          />
        </section>

        <GlassCard className="overflow-hidden rounded-[1.6rem] p-0">
          <section className="border-b border-slate-200/70 px-4 py-5 sm:px-5">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
              <div className="max-w-4xl">
                <p className="text-[11px] font-black uppercase tracking-[0.3em] text-[#F5A623]">
                  Installation Tasks
                </p>

                <h2 className="mt-2 text-2xl font-black tracking-tight text-[#071527]">
                  Assigned installation work
                </h2>

                <p className="mt-1 text-sm leading-6 text-[#60728D]">
                  Start your task, review customer creative, install the
                  billboard, then upload clear evidence photos for company
                  approval.
                </p>
              </div>

              <div className="rounded-[1rem] bg-[#122B4E] px-4 py-3 text-white">
                <p className="text-[10px] font-black uppercase tracking-[0.24em] text-[#F5A623]">
                  Visible
                </p>
                <p className="mt-1 text-xl font-black">
                  {filteredAssignments.length} tasks
                </p>
              </div>
            </div>

            <div className="mt-5 grid items-end gap-3 lg:grid-cols-[minmax(0,1fr)_320px]">
              <div className="flex h-[52px] items-center gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 shadow-sm transition focus-within:border-[#F5A623]/50">
                <Search className="h-5 w-5 shrink-0 text-slate-400" />

                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by billboard, city, status, notes, or task ID..."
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

              <SelectField
                label="Status"
                value={status}
                onChange={(value) => setStatus(value)}
                placeholder="Filter by status"
                options={statusOptions}
              />
            </div>
          </section>

          <section className="bg-white/45 p-3 sm:p-4">
            <div className="overflow-hidden rounded-[1.35rem] border border-slate-200/80 bg-white">
              {assignmentsQuery.isLoading && (
                <StateBlock>
                  <LoadingBox label="Loading assignments..." />
                </StateBlock>
              )}

              {assignmentsQuery.isError && (
                <StateBlock>
                  <ErrorBox
                    title="Could not load assignments"
                    description="Make sure the backend is running and your installer token is valid."
                  />
                </StateBlock>
              )}

              {!assignmentsQuery.isLoading &&
                !assignmentsQuery.isError &&
                filteredAssignments.length === 0 && (
                  <StateBlock>
                    <EmptyBox
                      icon={<ClipboardList className="h-7 w-7" />}
                      title="No assignments found"
                      description="Assigned installation tasks will appear here after the company assigns you to a billboard."
                    />
                  </StateBlock>
                )}

              {!assignmentsQuery.isLoading &&
                !assignmentsQuery.isError &&
                filteredAssignments.length > 0 && (
                  <>
                    <div className="hidden overflow-x-auto xl:block">
                      <table className="w-full min-w-[1180px] text-left">
                        <thead>
                          <tr className="border-b border-slate-100 bg-[#F7F9FC]">
                            <TableHead>Billboard</TableHead>
                            <TableHead>Creative</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Evidence</TableHead>
                            <TableHead>Notes</TableHead>
                            <TableHead align="right">Actions</TableHead>
                          </tr>
                        </thead>

                        <tbody>
                          {filteredAssignments.map((assignment) => (
                            <AssignmentRow
                              key={assignment.id}
                              assignment={assignment}
                              onView={() => setDetailsAssignment(assignment)}
                              onUpload={() => setUploadAssignment(assignment)}
                            />
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="grid gap-3 p-3 xl:hidden">
                      {filteredAssignments.map((assignment) => (
                        <AssignmentCard
                          key={assignment.id}
                          assignment={assignment}
                          onView={() => setDetailsAssignment(assignment)}
                          onUpload={() => setUploadAssignment(assignment)}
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

function AssignmentRow({
  assignment,
  onView,
  onUpload,
}: {
  assignment: InstallerAssignment;
  onView: () => void;
  onUpload: () => void;
}) {
  const startMutation = useStartInstallerAssignmentMutation();

  const unit = getAssignmentUnit(assignment);
  const billboard = unit?.billboard;
  const image = billboard ? getBillboardCoverImage(billboard) : null;
  const evidences = getAssignmentEvidences(assignment);

  const canStart = canStartAssignment(assignment);
  const canUpload = canUploadEvidence(assignment);

  async function handleStart() {
    await startMutation.mutateAsync(assignment.id);
  }

  return (
    <tr className="border-b border-slate-100 transition hover:bg-[#F8FAFC] last:border-b-0">
      <td className="px-4 py-4">
        <div className="flex items-center gap-3">
          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-[1rem] bg-[#122B4E] text-white">
            {image ? (
              <img
                src={image}
                alt={billboard?.title || "Billboard"}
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
              {billboard?.title || "Billboard installation"}
            </p>

            <p className="mt-1 line-clamp-1 text-xs font-semibold text-slate-500">
              {formatLocation(unit)} · Task ID: {assignment.id.slice(0, 8)}
            </p>
          </div>
        </div>
      </td>

      <td className="px-4 py-4">
        <CreativeLinks unit={unit} />
      </td>

      <td className="px-4 py-4">
        <StatusBadge status={assignment.status || "ASSIGNED"} />
      </td>

      <td className="px-4 py-4">
        <p className="text-sm font-black text-[#122B4E]">{evidences.length}</p>
        <p className="mt-1 text-xs font-semibold text-slate-500">
          uploaded file{evidences.length === 1 ? "" : "s"}
        </p>
      </td>

      <td className="px-4 py-4">
        <p className="line-clamp-2 max-w-xs text-sm font-semibold leading-6 text-[#60728D]">
          {getAssignmentMainNote(assignment, unit)}
        </p>
      </td>

      <td className="px-4 py-4">
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onView}
            className="flex h-10 w-10 items-center justify-center rounded-[0.9rem] border border-slate-200 bg-white text-[#122B4E] transition hover:-translate-y-0.5 hover:border-[#F5A623] hover:shadow-sm"
            aria-label="View assignment"
          >
            <Eye className="h-4 w-4" />
          </button>

          {canStart && (
            <button
              type="button"
              onClick={handleStart}
              disabled={startMutation.isPending}
              className="flex h-10 w-10 items-center justify-center rounded-[0.9rem] border border-[#F5A623]/40 bg-[#FFF8EA] text-[#122B4E] transition hover:-translate-y-0.5 hover:bg-[#F5A623] disabled:cursor-not-allowed disabled:opacity-60"
              aria-label="Start work"
            >
              {startMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4" />
              )}
            </button>
          )}

          {canUpload && (
            <button
              type="button"
              onClick={onUpload}
              className="flex h-10 w-10 items-center justify-center rounded-[0.9rem] border border-emerald-100 bg-emerald-50 text-emerald-700 transition hover:-translate-y-0.5 hover:bg-emerald-100"
              aria-label="Upload evidence"
            >
              <UploadCloud className="h-4 w-4" />
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}

function AssignmentCard({
  assignment,
  onView,
  onUpload,
}: {
  assignment: InstallerAssignment;
  onView: () => void;
  onUpload: () => void;
}) {
  const startMutation = useStartInstallerAssignmentMutation();

  const unit = getAssignmentUnit(assignment);
  const billboard = unit?.billboard;
  const image = billboard ? getBillboardCoverImage(billboard) : null;
  const evidences = getAssignmentEvidences(assignment);

  const canStart = canStartAssignment(assignment);
  const canUpload = canUploadEvidence(assignment);

  async function handleStart() {
    await startMutation.mutateAsync(assignment.id);
  }

  return (
    <article className="overflow-hidden rounded-[1.3rem] border border-slate-200/80 bg-white shadow-sm">
      <div className="relative h-44 bg-[#122B4E]">
        {image ? (
          <img
            src={image}
            alt={billboard?.title || "Billboard"}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-white">
            <RadioTower className="h-10 w-10 opacity-80" />
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-[#071527]/75 via-transparent to-transparent" />

        <div className="absolute left-4 top-4">
          <StatusBadge status={assignment.status || "ASSIGNED"} />
        </div>

        <div className="absolute bottom-4 left-4 right-4">
          <h3 className="line-clamp-1 text-lg font-black text-white">
            {billboard?.title || "Billboard installation"}
          </h3>

          <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-white/80">
            <MapPin className="h-3.5 w-3.5 text-[#F5A623]" />
            {formatLocation(unit)}
          </p>
        </div>
      </div>

      <div className="p-4">
        <div className="grid gap-3 rounded-2xl bg-[#F8FAFC] p-3 sm:grid-cols-2">
          <InfoBlock
            label="Creative"
            value={hasCreative(unit) ? "Uploaded" : "No creative"}
          />

          <InfoBlock label="Evidence" value={String(evidences.length)} />

          <InfoBlock label="Task ID" value={assignment.id.slice(0, 8)} />

          <InfoBlock
            label="Notes"
            value={getAssignmentMainNote(assignment, unit)}
          />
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

          {canStart && (
            <button
              type="button"
              onClick={handleStart}
              disabled={startMutation.isPending}
              className="flex items-center justify-center gap-2 rounded-2xl border border-[#F5A623]/40 bg-[#FFF8EA] px-3 py-2.5 text-sm font-bold text-[#122B4E] transition hover:bg-[#F5A623] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {startMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              Start
            </button>
          )}

          {canUpload && (
            <button
              type="button"
              onClick={onUpload}
              className="flex items-center justify-center gap-2 rounded-2xl border border-emerald-100 bg-emerald-50 px-3 py-2.5 text-sm font-bold text-emerald-700 transition hover:bg-emerald-100"
            >
              <UploadCloud className="h-4 w-4" />
              Evidence
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function AssignmentDetailsModal({
  open,
  assignment,
  onClose,
}: {
  open: boolean;
  assignment: InstallerAssignment | null;
  onClose: () => void;
}) {
  if (!open || !assignment) return null;

  const unit = getAssignmentUnit(assignment);
  const evidences = getAssignmentEvidences(assignment);
  const revisionReason =
    assignment.companyNotes ||
    assignment.revisionNotes ||
    unit?.companyNotes ||
    null;

  return (
    <BaseModal
      maxWidth="max-w-6xl"
      onClose={onClose}
      icon={<Eye className="h-6 w-6" />}
      eyebrow="Assignment Details"
      title={unit?.billboard?.title || "Installation task"}
      description="Review billboard location, customer creative, task notes, revision notes, and your uploaded evidence."
      footer={
        <button
          type="button"
          onClick={onClose}
          className="h-12 rounded-[1rem] border border-slate-200 bg-white px-6 text-sm font-black text-[#122B4E] shadow-sm transition hover:bg-[#F8FAFC]"
        >
          Close
        </button>
      }
    >
      <div className="space-y-4">
        <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <SummaryTile
            label="Status"
            value={formatEnumLabel(assignment.status || "ASSIGNED")}
          />
          <SummaryTile label="Location" value={formatLocation(unit)} />
          <SummaryTile
            label="Creative"
            value={hasCreative(unit) ? "Uploaded" : "No creative"}
          />
          <SummaryTile label="Evidence" value={String(evidences.length)} />
          <SummaryTile label="Task ID" value={assignment.id.slice(0, 8)} />
        </section>

        {normalizeStatus(assignment.status) === "REVISION_REQUIRED" ||
        normalizeStatus(assignment.status) === "REVISION_REQUESTED" ? (
          <section className="rounded-[1.35rem] border border-red-100 bg-red-50 p-4">
            <p className="text-xs font-black uppercase tracking-wide text-red-500">
              Revision reason
            </p>

            <p className="mt-2 text-sm font-bold leading-6 text-red-700">
              {revisionReason || "No revision reason provided."}
            </p>
          </section>
        ) : null}

        <section className="grid gap-4 lg:grid-cols-2">
          <Panel title="Customer creative">
            <CreativePreview unit={unit} />
          </Panel>

          <Panel title="Task notes and evidence">
            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="text-xs font-black uppercase tracking-wide text-slate-400">
                Assignment notes
              </p>

              <p className="mt-2 text-sm leading-6 text-[#122B4E]">
                {getAssignmentMainNote(assignment, unit)}
              </p>
            </div>

            <div className="mt-4">
              <EvidenceGallery evidences={evidences} />
            </div>
          </Panel>
        </section>
      </div>
    </BaseModal>
  );
}

function UploadEvidenceModal({
  open,
  assignment,
  onClose,
}: {
  open: boolean;
  assignment: InstallerAssignment | null;
  onClose: () => void;
}) {
  const [uploadState, setUploadState] = useState<UploadState>({
    files: [],
    notes: "",
  });

  const uploadMutation = useUploadInstallerEvidenceMutation();

  useEffect(() => {
    if (!open) return;

    setUploadState({
      files: [],
      notes: "",
    });
  }, [open, assignment?.id]);

  if (!open || !assignment) return null;

  const unit = getAssignmentUnit(assignment);
  const assignmentId = assignment.id;

  async function handleUpload() {
    if (uploadState.files.length === 0) return;

    await uploadMutation.mutateAsync({
      assignmentId,
      files: uploadState.files,
      notes: uploadState.notes,
    });

    setUploadState({
      files: [],
      notes: "",
    });

    onClose();
  }

  return (
    <BaseModal
      maxWidth="max-w-4xl"
      onClose={onClose}
      icon={<UploadCloud className="h-6 w-6" />}
      eyebrow="Upload Evidence"
      title={unit?.billboard?.title || "Installation evidence"}
      description="Upload clear photos after finishing the physical billboard installation."
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={uploadMutation.isPending}
            className="h-12 rounded-[1rem] border border-slate-200 bg-white px-6 text-sm font-black text-[#122B4E] shadow-sm transition hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleUpload}
            disabled={
              uploadMutation.isPending || uploadState.files.length === 0
            }
            className="flex h-12 items-center justify-center gap-2 rounded-[1rem] bg-[#122B4E] px-6 text-sm font-black text-white shadow-md shadow-[#122B4E]/18 transition hover:-translate-y-0.5 hover:bg-[#0d213d] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {uploadMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <UploadCloud className="h-4 w-4" />
            )}
            Upload evidence
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <section className="rounded-[1.35rem] border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="text-base font-black text-[#071527]">
            {unit?.billboard?.title || "Installation task"}
          </h3>

          <p className="mt-1 text-xs font-bold text-slate-500">
            Task ID: {assignment.id}
          </p>

          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <InfoTile label="Location" value={formatLocation(unit)} />
            <InfoTile
              label="Status"
              value={formatEnumLabel(assignment.status || "ASSIGNED")}
            />
            <InfoTile
              label="Existing evidence"
              value={String(getAssignmentEvidences(assignment).length)}
            />
          </div>
        </section>

        <section className="rounded-[1.35rem] border border-slate-200 bg-white p-4 shadow-sm">
          <label className="mb-2 block text-sm font-black text-[#122B4E]">
            Evidence images
          </label>

          <input
            type="file"
            multiple
            accept="image/*"
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []);

              setUploadState((current) => ({
                ...current,
                files,
              }));
            }}
            className="block w-full rounded-[1rem] border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-[#071527] file:mr-4 file:rounded-xl file:border-0 file:bg-[#122B4E] file:px-4 file:py-2 file:text-sm file:font-black file:text-white"
          />

          <p className="mt-2 text-xs font-semibold text-slate-500">
            Selected files: {uploadState.files.length}
          </p>

          {uploadState.files.length > 0 && (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {uploadState.files.map((file, index) => (
                <div
                  key={`${file.name}-${index}`}
                  className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3"
                >
                  <p className="line-clamp-1 text-sm font-black text-[#122B4E]">
                    {file.name}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-slate-500">
                    {formatFileSize(file.size)}
                  </p>
                </div>
              ))}
            </div>
          )}

          <div className="mt-5">
            <label className="mb-2 block text-sm font-black text-[#122B4E]">
              Notes
            </label>

            <textarea
              value={uploadState.notes}
              onChange={(event) =>
                setUploadState((current) => ({
                  ...current,
                  notes: event.target.value,
                }))
              }
              rows={4}
              placeholder="Installed and photographed onsite..."
              className="w-full resize-none rounded-[1rem] border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-[#071527] outline-none transition focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10"
            />
          </div>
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

function CreativePreview({ unit }: { unit?: PartnerInstallationUnit | null }) {
  const creativeImage = getCreativeImageUrl(unit);
  const creativeFile = getCreativeFileUrl(unit);

  if (!creativeImage && !creativeFile) {
    return <EmptyMini label="No creative image uploaded" />;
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

      {unit?.customerNotes && (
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

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-[1.35rem] border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="font-black text-[#071527]">{title}</h3>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function CreativeLinks({ unit }: { unit?: PartnerInstallationUnit | null }) {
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

function getAssignmentUnit(
  assignment: InstallerAssignment,
): PartnerInstallationUnit | null {
  return assignment.installationUnit ?? assignment.unit ?? null;
}

function getAssignmentEvidences(
  assignment: InstallerAssignment,
): InstallationEvidence[] {
  return dedupeByUrl([
    ...(assignment.evidence ?? []),
    ...(assignment.evidences ?? []),
  ]);
}

function getCreativeImageUrl(unit?: PartnerInstallationUnit | null) {
  const record = unit as AnyRecord | null;

  return (
    unit?.creativeImageUrl ||
    record?.customerCreativeImageUrl ||
    record?.creativeUrl ||
    record?.creative?.creativeImageUrl ||
    record?.creative?.imageUrl ||
    null
  );
}

function getCreativeFileUrl(unit?: PartnerInstallationUnit | null) {
  const record = unit as AnyRecord | null;

  return (
    unit?.creativeFileUrl ||
    record?.customerCreativeFileUrl ||
    record?.creativeFile ||
    record?.creative?.creativeFileUrl ||
    record?.creative?.fileUrl ||
    null
  );
}

function hasCreative(unit?: PartnerInstallationUnit | null) {
  return Boolean(getCreativeImageUrl(unit) || getCreativeFileUrl(unit));
}

function canStartAssignment(assignment: InstallerAssignment) {
  return normalizeStatus(assignment.status) === "ASSIGNED";
}

function canUploadEvidence(assignment: InstallerAssignment) {
  return ["IN_PROGRESS", "REVISION_REQUIRED", "REVISION_REQUESTED"].includes(
    normalizeStatus(assignment.status),
  );
}

function getAssignmentMainNote(
  assignment: InstallerAssignment,
  unit?: PartnerInstallationUnit | null,
) {
  return (
    assignment.notes ||
    assignment.companyNotes ||
    assignment.revisionNotes ||
    unit?.companyNotes ||
    "No notes"
  );
}

function formatLocation(unit?: PartnerInstallationUnit | null) {
  const billboard = unit?.billboard;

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

function formatFileSize(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";

  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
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
