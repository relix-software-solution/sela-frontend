"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  FileImage,
  FileText,
  FileUp,
  Loader2,
  RadioTower,
  StickyNote,
  Trash2,
  Upload,
  X,
} from "lucide-react";

import { PublicNavbar } from "@/components/public/PublicNavbar";
import { PublicFooter } from "@/components/public/PublicFooter";
import type { CustomerInstallationUnit } from "@/types/booking";
import { getBillboardCoverImage } from "@/lib/billboard";
import {
  useCustomerBookingInstallationUnitsQuery,
  useUploadCustomerInstallationUnitCreativeMutation,
} from "@/features/installation-units/customer-installation-units.hooks";

type UnitUploadState = {
  creativeImage?: File | null;
  creativeFile?: File | null;
  customerNotes?: string;
};

export default function CustomerBookingCreativesPage() {
  const router = useRouter();
  const params = useParams();

  const bookingId = Array.isArray(params.bookingId)
    ? params.bookingId[0] || ""
    : String(params.bookingId || "");

  const unitsQuery = useCustomerBookingInstallationUnitsQuery(bookingId);
  const uploadMutation =
    useUploadCustomerInstallationUnitCreativeMutation(bookingId);

  const [selectedUnit, setSelectedUnit] =
    useState<CustomerInstallationUnit | null>(null);
  const [uploadingUnitId, setUploadingUnitId] = useState<string | null>(null);

  const [uploadsByUnitId, setUploadsByUnitId] = useState<
    Record<string, UnitUploadState>
  >({});

  const units = useMemo(() => unitsQuery.data ?? [], [unitsQuery.data]);

  const uploadedCount = units.filter(
    (unit) => unit.creativeImageUrl || unit.creativeFileUrl,
  ).length;

  const progressPercent =
    units.length > 0 ? Math.round((uploadedCount / units.length) * 100) : 0;

  function updateUnitUpload(
    installationUnitId: string,
    value: Partial<UnitUploadState>,
  ) {
    setUploadsByUnitId((current) => ({
      ...current,
      [installationUnitId]: {
        ...current[installationUnitId],
        ...value,
      },
    }));
  }

  async function handleUpload(unit: CustomerInstallationUnit) {
    const state = uploadsByUnitId[unit.id];

    if (!state?.creativeImage && !state?.creativeFile) {
      return;
    }

    setUploadingUnitId(unit.id);

    try {
      await uploadMutation.mutateAsync({
        installationUnitId: unit.id,
        creativeImage: state.creativeImage,
        creativeFile: state.creativeFile,
        customerNotes: state.customerNotes,
      });

      setUploadsByUnitId((current) => ({
        ...current,
        [unit.id]: {
          creativeImage: null,
          creativeFile: null,
          customerNotes: "",
        },
      }));

      setSelectedUnit(null);
    } finally {
      setUploadingUnitId(null);
    }
  }

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#F3F7FC]">
      <PageBackground />

      <PublicNavbar />

      <section className="relative z-10 px-3 pb-8 pt-24 sm:px-4 sm:pt-32 lg:pb-12">
        <div className="mx-auto max-w-7xl">
          <button
            type="button"
            onClick={() => router.push("/customer/bookings")}
            className="mb-4 inline-flex h-11 items-center gap-2 rounded-2xl border border-white/70 bg-white/90 px-4 text-sm font-black text-[#122B4E] shadow-lg shadow-[#071527]/6 backdrop-blur-2xl transition hover:-translate-y-0.5 hover:border-[#F5A623]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to bookings
          </button>

          <div className="overflow-hidden rounded-[1.6rem] border border-white/70 bg-white/90 shadow-2xl shadow-[#071527]/8 backdrop-blur-2xl sm:rounded-[2rem]">
            <header className="border-b border-slate-100 bg-white px-4 py-5 sm:px-6 lg:px-8">
              <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-end">
                <div className="min-w-0">
                  <p className="text-[11px] font-black uppercase tracking-[0.28em] text-[#F5A623]">
                    Booking creatives
                  </p>

                  <h1 className="mt-2 text-2xl font-black tracking-tight text-[#071527] sm:text-4xl">
                    Upload creative files
                  </h1>

                  <p className="mt-2 max-w-3xl text-sm font-semibold leading-6 text-slate-500">
                    Manage each billboard creative separately. Open a unit,
                    preview files, add notes, then upload.
                  </p>
                </div>

                <ProgressCard
                  uploadedCount={uploadedCount}
                  totalCount={units.length}
                  progressPercent={progressPercent}
                />
              </div>
            </header>

            {unitsQuery.isLoading && (
              <StateBlock>
                <div className="flex items-center gap-3 rounded-3xl bg-white px-5 py-4 shadow-sm">
                  <Loader2 className="h-5 w-5 animate-spin text-[#F5A623]" />

                  <p className="text-sm font-bold text-[#122B4E]">
                    Loading installation units...
                  </p>
                </div>
              </StateBlock>
            )}

            {unitsQuery.isError && (
              <StateBlock>
                <div className="text-center">
                  <h2 className="text-xl font-black text-[#071527]">
                    Could not load installation units
                  </h2>

                  <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                    Make sure you are logged in with a customer account.
                  </p>
                </div>
              </StateBlock>
            )}

            {!unitsQuery.isLoading &&
              !unitsQuery.isError &&
              units.length === 0 && (
                <StateBlock>
                  <div className="text-center">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-[#F5A623]/15 text-[#122B4E]">
                      <RadioTower className="h-8 w-8" />
                    </div>

                    <h2 className="mt-4 text-xl font-black text-[#071527]">
                      No installation units yet
                    </h2>

                    <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                      Installation units may be created after partner approval,
                      or the backend has not generated them yet.
                    </p>
                  </div>
                </StateBlock>
              )}

            {!unitsQuery.isLoading &&
              !unitsQuery.isError &&
              units.length > 0 && (
                <div className="bg-[#F7F9FC] p-3 sm:p-5 lg:p-6">
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                    {units.map((unit, index) => (
                      <InstallationUnitGridCard
                        key={unit.id}
                        unit={unit}
                        index={index + 1}
                        total={units.length}
                        state={uploadsByUnitId[unit.id] ?? {}}
                        onOpen={() => setSelectedUnit(unit)}
                      />
                    ))}
                  </div>
                </div>
              )}
          </div>
        </div>
      </section>

      <CreativeManagerDialog
        unit={selectedUnit}
        state={selectedUnit ? (uploadsByUnitId[selectedUnit.id] ?? {}) : {}}
        isUploading={
          Boolean(selectedUnit) && uploadingUnitId === selectedUnit?.id
        }
        onClose={() => setSelectedUnit(null)}
        onChange={(value) => {
          if (!selectedUnit) return;
          updateUnitUpload(selectedUnit.id, value);
        }}
        onUpload={() => {
          if (!selectedUnit) return;
          handleUpload(selectedUnit);
        }}
      />

      <PublicFooter />
    </main>
  );
}

function InstallationUnitGridCard({
  unit,
  index,
  total,
  state,
  onOpen,
}: {
  unit: CustomerInstallationUnit;
  index: number;
  total: number;
  state: UnitUploadState;
  onOpen: () => void;
}) {
  const billboard = unit.billboard;
  const billboardImage = billboard ? getBillboardCoverImage(billboard) : null;

  const hasUploadedImage = Boolean(unit.creativeImageUrl);
  const hasUploadedFile = Boolean(unit.creativeFileUrl);
  const hasUploadedCreative = hasUploadedImage || hasUploadedFile;
  const hasPendingChanges = Boolean(state.creativeImage || state.creativeFile);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[1.35rem] border border-slate-200/80 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-[#F5A623]/50 hover:shadow-lg">
      <div className="relative aspect-[16/10] overflow-hidden bg-[#122B4E]">
        {billboardImage ? (
          <img
            src={billboardImage}
            alt={billboard?.title || "Billboard"}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-white">
            <RadioTower className="h-10 w-10" />
          </div>
        )}

        <div className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-black text-[#122B4E] shadow-sm">
          {index} / {total}
        </div>

        <div className="absolute right-3 top-3">
          {hasUploadedCreative ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-700 shadow-sm">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Uploaded
            </span>
          ) : (
            <span className="inline-flex rounded-full bg-white/95 px-3 py-1 text-xs font-black text-[#122B4E] shadow-sm">
              Pending
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="min-h-[92px]">
          <h2 className="line-clamp-1 text-lg font-black text-[#071527]">
            {billboard?.title || "Billboard"}
          </h2>

          <p className="mt-1 line-clamp-1 text-sm font-semibold text-slate-500">
            {[billboard?.city, billboard?.province, billboard?.country]
              .filter(Boolean)
              .join(", ") || "Unknown location"}
          </p>

          <p className="mt-3 text-[11px] font-black uppercase tracking-[0.16em] text-[#F5A623]">
            Unit #{unit.id.slice(0, 8)}
          </p>
        </div>

        <div className="my-4 grid grid-cols-2 gap-2">
          <MiniStatus
            label="Image"
            active={hasUploadedImage}
            pending={Boolean(state.creativeImage)}
          />

          <MiniStatus
            label="File"
            active={hasUploadedFile}
            pending={Boolean(state.creativeFile)}
          />
        </div>

        {hasPendingChanges && (
          <div className="mt-3 rounded-2xl border border-[#F5A623]/30 bg-[#FFF8EA] px-3 py-2 text-xs font-black text-[#122B4E]">
            Unsaved selected files
          </div>
        )}

        <button
          type="button"
          onClick={onOpen}
          className="mt-auto flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-4 text-sm font-black text-white shadow-md shadow-[#122B4E]/15 transition hover:-translate-y-0.5 hover:bg-[#0d213d]"
        >
          <FileUp className="h-4 w-4" />
          Manage creative
        </button>
      </div>
    </article>
  );
}

function CreativeManagerDialog({
  unit,
  state,
  isUploading,
  onClose,
  onChange,
  onUpload,
}: {
  unit: CustomerInstallationUnit | null;
  state: UnitUploadState;
  isUploading: boolean;
  onClose: () => void;
  onChange: (value: Partial<UnitUploadState>) => void;
  onUpload: () => void;
}) {
  if (!unit) return null;

  const billboard = unit.billboard;
  const billboardImage = billboard ? getBillboardCoverImage(billboard) : null;
  const hasSelectedFile = Boolean(state.creativeImage || state.creativeFile);
  const hasUploadedCreative =
    Boolean(unit.creativeImageUrl) || Boolean(unit.creativeFileUrl);

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto px-3 py-4 sm:px-5">
      <button
        type="button"
        aria-label="Close dialog"
        onClick={onClose}
        className="fixed inset-0 bg-[#071527]/62 backdrop-blur-sm"
      />

      <div className="relative z-10 flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-[1.5rem] border border-slate-200 bg-white shadow-2xl shadow-[#071527]/25 sm:rounded-[2rem]">
        <header className="shrink-0 border-b border-slate-200 bg-white px-4 py-4 sm:px-6">
          <div className="flex items-start justify-between gap-4">
            <div className="grid min-w-0 grid-cols-[56px_minmax(0,1fr)] gap-3">
              <div className="h-14 w-14 overflow-hidden rounded-2xl bg-[#122B4E]">
                {billboardImage ? (
                  <img
                    src={billboardImage}
                    alt={billboard?.title || "Billboard"}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-white">
                    <RadioTower className="h-6 w-6" />
                  </div>
                )}
              </div>

              <div className="min-w-0">
                <p className="text-[11px] font-black uppercase tracking-[0.24em] text-[#F5A623]">
                  Manage creative
                </p>

                <h2 className="mt-1 truncate text-2xl font-black tracking-tight text-[#071527]">
                  {billboard?.title || "Billboard"}
                </h2>

                <p className="mt-1 line-clamp-1 text-sm font-semibold text-slate-500">
                  {[billboard?.city, billboard?.province, billboard?.country]
                    .filter(Boolean)
                    .join(", ") || "Unknown location"}{" "}
                  · Unit #{unit.id.slice(0, 8)}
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

        <div className="sela-scrollbar min-h-0 flex-1 overflow-y-auto bg-[#F6F8FB] p-3 sm:p-5">
          <div className="grid gap-4 lg:grid-cols-2">
            <FilePanel
              title="Creative image"
              subtitle="Main visual preview"
              icon={<FileImage className="h-4 w-4" />}
              id={`creative-image-${unit.id}`}
              accept="image/*"
              selectedFile={state.creativeImage ?? null}
              uploadedUrl={unit.creativeImageUrl}
              uploadedLabel="Current uploaded image"
              buttonLabel="Choose image"
              emptyLabel="PNG, JPG, JPEG, WEBP"
              variant="navy"
              onChange={(file) => onChange({ creativeImage: file })}
              onClear={() => onChange({ creativeImage: null })}
            />

            <FilePanel
              title="Design file"
              subtitle="PDF or source file"
              icon={<FileUp className="h-4 w-4" />}
              id={`creative-file-${unit.id}`}
              accept=".pdf,.ai,.psd,.eps,.svg,.png,.jpg,.jpeg,.webp"
              selectedFile={state.creativeFile ?? null}
              uploadedUrl={unit.creativeFileUrl}
              uploadedLabel="Current uploaded file"
              buttonLabel="Choose file"
              emptyLabel="PDF, SVG, PNG, JPG, AI, PSD"
              variant="orange"
              onChange={(file) => onChange({ creativeFile: file })}
              onClear={() => onChange({ creativeFile: null })}
            />
          </div>

          <section className="mt-4 rounded-[1.15rem] border border-slate-200 bg-white p-4">
            <SectionTitle
              icon={<StickyNote className="h-4 w-4" />}
              title="Notes for this billboard"
              subtitle="Optional instructions for this exact unit"
            />

            <textarea
              rows={4}
              value={state.customerNotes ?? ""}
              onChange={(event) =>
                onChange({
                  customerNotes: event.target.value,
                })
              }
              placeholder="Example: Use this creative only for this exact billboard..."
              className="mt-3 w-full resize-none rounded-[1rem] border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-sm font-semibold text-[#071527] outline-none transition focus:border-[#F5A623] focus:bg-white focus:ring-4 focus:ring-[#F5A623]/10"
            />
          </section>
        </div>

        <footer className="shrink-0 border-t border-slate-200 bg-white px-4 py-4 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-sm font-black text-[#071527]">
                {hasSelectedFile
                  ? "Ready to upload selected files"
                  : hasUploadedCreative
                    ? "Creative already uploaded"
                    : "Select an image or design file to upload"}
              </p>

              <p className="mt-1 text-xs font-semibold leading-5 text-slate-500">
                You can upload one file or both files. Existing uploads can be
                replaced by selecting a new file.
              </p>
            </div>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={onClose}
                disabled={isUploading}
                className="h-12 rounded-2xl border border-slate-200 bg-white px-6 text-sm font-black text-[#122B4E] shadow-sm transition hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-60"
              >
                Close
              </button>

              <button
                type="button"
                onClick={onUpload}
                disabled={!hasSelectedFile || isUploading}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-6 text-sm font-black text-white shadow-md shadow-[#122B4E]/15 transition hover:-translate-y-0.5 hover:bg-[#0d213d] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isUploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                {isUploading ? "Uploading..." : "Upload files"}
              </button>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}

function FilePanel({
  title,
  subtitle,
  icon,
  id,
  accept,
  selectedFile,
  uploadedUrl,
  uploadedLabel,
  buttonLabel,
  emptyLabel,
  variant,
  onChange,
  onClear,
}: {
  title: string;
  subtitle: string;
  icon: ReactNode;
  id: string;
  accept: string;
  selectedFile: File | null;
  uploadedUrl?: string | null;
  uploadedLabel: string;
  buttonLabel: string;
  emptyLabel: string;
  variant: "navy" | "orange";
  onChange: (file: File | null) => void;
  onClear: () => void;
}) {
  const selectedPreviewUrl = useFilePreviewUrl(selectedFile);
  const selectedIsImage = selectedFile ? isImageFile(selectedFile) : false;
  const uploadedIsImage = isImageUrl(uploadedUrl);

  const buttonClass =
    variant === "orange"
      ? "bg-[#F5A623] text-[#071527] hover:bg-[#F7B642]"
      : "bg-[#122B4E] text-white hover:bg-[#0d213d]";

  return (
    <section className="flex min-h-[420px] flex-col overflow-hidden rounded-[1.15rem] border border-slate-200 bg-white">
      <div className="flex shrink-0 items-center gap-3 border-b border-slate-100 p-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#122B4E]/8 text-[#122B4E]">
          {icon}
        </div>

        <div className="min-w-0">
          <h3 className="text-sm font-black text-[#071527]">{title}</h3>

          <p className="mt-0.5 text-xs font-semibold text-slate-500">
            {subtitle}
          </p>
        </div>
      </div>

      <input
        id={id}
        type="file"
        accept={accept}
        onChange={(event) => onChange(event.target.files?.[0] ?? null)}
        className="sr-only"
      />

      <div className="flex min-h-0 flex-1 items-center justify-center bg-[#F8FAFC] p-4">
        {selectedFile && selectedPreviewUrl && selectedIsImage ? (
          <ImagePreview src={selectedPreviewUrl} alt={selectedFile.name} />
        ) : uploadedUrl && uploadedIsImage ? (
          <ImagePreview src={uploadedUrl} alt={uploadedLabel} />
        ) : selectedFile ? (
          <FileInfoCard file={selectedFile} />
        ) : uploadedUrl ? (
          <UploadedFileLink url={uploadedUrl} label={uploadedLabel} />
        ) : (
          <EmptyFileState label={emptyLabel} />
        )}
      </div>

      <div className="shrink-0 border-t border-slate-200 bg-white p-4">
        {selectedFile ? (
          <div className="mb-3 flex items-start justify-between gap-3 rounded-xl bg-[#F8FAFC] p-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-black text-[#071527]">
                {selectedFile.name}
              </p>

              <p className="mt-1 text-xs font-semibold text-slate-500">
                {formatFileSize(selectedFile.size)} · Selected now
              </p>
            </div>

            <button
              type="button"
              onClick={onClear}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-500 transition hover:bg-red-100"
              aria-label="Remove selected file"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ) : uploadedUrl ? (
          <div className="mb-3 flex items-center justify-between gap-3 rounded-xl bg-[#F8FAFC] p-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-black text-[#071527]">
                {uploadedLabel}
              </p>

              <p className="mt-1 text-xs font-semibold text-emerald-600">
                Uploaded
              </p>
            </div>

            <a
              href={uploadedUrl}
              target="_blank"
              rel="noreferrer"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#122B4E]/8 text-[#122B4E] transition hover:bg-[#F5A623]"
              aria-label="Open uploaded file"
            >
              <Eye className="h-4 w-4" />
            </a>
          </div>
        ) : null}

        <label
          htmlFor={id}
          className={`inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 text-sm font-black shadow-sm transition hover:-translate-y-0.5 sm:w-fit ${buttonClass}`}
        >
          <FileUp className="h-4 w-4" />
          {buttonLabel}
        </label>
      </div>
    </section>
  );
}

function MiniStatus({
  label,
  active,
  pending,
}: {
  label: string;
  active: boolean;
  pending: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border px-3 py-2 ${
        pending
          ? "border-[#F5A623]/40 bg-[#FFF8EA]"
          : active
            ? "border-emerald-100 bg-emerald-50"
            : "border-slate-200 bg-[#F8FAFC]"
      }`}
    >
      <p className="text-[10px] font-black uppercase tracking-wide text-slate-400">
        {label}
      </p>

      <p
        className={`mt-1 text-xs font-black ${
          pending
            ? "text-[#122B4E]"
            : active
              ? "text-emerald-700"
              : "text-slate-500"
        }`}
      >
        {pending ? "Selected" : active ? "Uploaded" : "Missing"}
      </p>
    </div>
  );
}

function ProgressCard({
  uploadedCount,
  totalCount,
  progressPercent,
}: {
  uploadedCount: number;
  totalCount: number;
  progressPercent: number;
}) {
  return (
    <div className="rounded-2xl border border-[#122B4E]/10 bg-[#122B4E] p-4 text-white shadow-lg shadow-[#122B4E]/14">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.22em] text-[#F5A623]">
            Progress
          </p>

          <p className="mt-1 text-2xl font-black">
            {uploadedCount} / {totalCount}
          </p>
        </div>

        <p className="text-sm font-black text-white/80">{progressPercent}%</p>
      </div>

      <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/14">
        <div
          className="h-full rounded-full bg-[#F5A623] transition-all duration-500"
          style={{ width: `${progressPercent}%` }}
        />
      </div>
    </div>
  );
}

function SectionTitle({
  icon,
  title,
  subtitle,
}: {
  icon: ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#122B4E]/8 text-[#122B4E]">
        {icon}
      </div>

      <div className="min-w-0">
        <h3 className="text-sm font-black text-[#071527]">{title}</h3>

        <p className="mt-0.5 text-xs font-semibold text-slate-500">
          {subtitle}
        </p>
      </div>
    </div>
  );
}

function ImagePreview({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="flex h-[260px] w-full items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <img src={src} alt={alt} className="h-full w-full object-contain" />
    </div>
  );
}

function EmptyFileState({ label }: { label: string }) {
  return (
    <div className="text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#122B4E]/8 text-[#122B4E]">
        <FileText className="h-7 w-7" />
      </div>

      <p className="mt-3 text-sm font-black text-[#071527]">No file selected</p>

      <p className="mt-1 text-xs font-semibold text-slate-500">{label}</p>
    </div>
  );
}

function FileInfoCard({ file }: { file: File }) {
  return (
    <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-4 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#122B4E]/8 text-[#122B4E]">
        <FileText className="h-7 w-7" />
      </div>

      <p className="mt-3 truncate text-sm font-black text-[#071527]">
        {file.name}
      </p>

      <p className="mt-1 text-xs font-semibold text-slate-500">
        {formatFileSize(file.size)}
      </p>
    </div>
  );
}

function UploadedFileLink({ url, label }: { url: string; label: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-4 text-center transition hover:border-[#F5A623]"
    >
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
        <CheckCircle2 className="h-7 w-7" />
      </div>

      <p className="mt-3 text-sm font-black text-[#071527]">{label}</p>

      <p className="mt-1 text-xs font-semibold text-emerald-600">
        Click to open
      </p>
    </a>
  );
}

function useFilePreviewUrl(file?: File | null) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!file || !isImageFile(file)) {
      setUrl(null);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [file]);

  return url;
}

function isImageFile(file: File) {
  return file.type.startsWith("image/");
}

function isImageUrl(url?: string | null) {
  if (!url) return false;

  const cleanUrl = url.split("?")[0]?.toLowerCase() || "";

  return (
    cleanUrl.endsWith(".jpg") ||
    cleanUrl.endsWith(".jpeg") ||
    cleanUrl.endsWith(".png") ||
    cleanUrl.endsWith(".webp") ||
    cleanUrl.endsWith(".gif")
  );
}

function formatFileSize(size: number) {
  if (size < 1024) return `${size} B`;

  const kb = size / 1024;

  if (kb < 1024) return `${kb.toFixed(1)} KB`;

  return `${(kb / 1024).toFixed(1)} MB`;
}

function StateBlock({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[360px] items-center justify-center px-6">
      {children}
    </div>
  );
}

function PageBackground() {
  return (
    <div className="pointer-events-none absolute inset-0 -z-0 overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#F7F9FD_0%,#EEF3FA_46%,#F8FAFD_100%)]" />
      <div className="absolute -left-32 -top-16 h-[560px] w-[560px] rounded-full bg-[#F5A623]/24 blur-[90px]" />
      <div className="absolute right-[-180px] top-[-80px] h-[680px] w-[680px] rounded-full bg-[#2D4F7F]/24 blur-[110px]" />
      <div className="absolute bottom-[-260px] left-[28%] h-[700px] w-[700px] rounded-full bg-[#122B4E]/18 blur-[120px]" />

      <div
        className="absolute inset-0 opacity-[0.28]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(18,43,78,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(18,43,78,0.045) 1px, transparent 1px)",
          backgroundSize: "46px 46px",
        }}
      />
    </div>
  );
}
