"use client";

import {
  Check,
  Edit3,
  ImagePlus,
  Loader2,
  PackageOpen,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";

import type {
  CreateExhibitionBoothSetupOptionPayload,
  ExhibitionBoothSetupOption,
  ExhibitionSetupPricingMode,
} from "@/types/exhibition";
import {
  useCreatePartnerExhibitionBoothSetupOptionMutation,
  useDeletePartnerExhibitionBoothSetupOptionMutation,
  usePartnerExhibitionBoothSetupOptionsQuery,
  useUpdatePartnerExhibitionBoothSetupOptionMutation,
  useUploadPartnerExhibitionBoothSetupOptionImageMutation,
} from "@/features/exhibitions/partner-exhibitions.hooks";

type SetupOptionFormState = {
  title: string;
  description: string;
  pricingMode: ExhibitionSetupPricingMode;
  localPrice: string;
  internationalPrice: string;
  isDefault: boolean;
  isActive: boolean;
  sortOrder: string;
  image: File | null;
};

const emptyForm: SetupOptionFormState = {
  title: "",
  description: "",
  pricingMode: "FIXED",
  localPrice: "0",
  internationalPrice: "0",
  isDefault: false,
  isActive: true,
  sortOrder: "0",
  image: null,
};

export function BoothSetupOptionsManager({
  exhibitionId,
  boothId,
  boothCode,
  currency,
  onChanged,
}: {
  exhibitionId: string;
  boothId?: string;
  boothCode: string;
  currency?: string | null;
  onChanged?: () => void | Promise<void>;
}) {
  const optionsQuery = usePartnerExhibitionBoothSetupOptionsQuery({
    exhibitionId,
    boothId,
  });

  const createMutation = useCreatePartnerExhibitionBoothSetupOptionMutation();
  const updateMutation = useUpdatePartnerExhibitionBoothSetupOptionMutation();
  const deleteMutation = useDeletePartnerExhibitionBoothSetupOptionMutation();
  const uploadImageMutation =
    useUploadPartnerExhibitionBoothSetupOptionImageMutation();

  const [portalReady, setPortalReady] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingOption, setEditingOption] =
    useState<ExhibitionBoothSetupOption | null>(null);
  const [deleteTarget, setDeleteTarget] =
    useState<ExhibitionBoothSetupOption | null>(null);
  const [form, setForm] = useState<SetupOptionFormState>(emptyForm);

  const options = useMemo(
    () =>
      [...(optionsQuery.data ?? [])].sort((first, second) => {
        if (first.isDefault !== second.isDefault) {
          return first.isDefault ? -1 : 1;
        }

        return (first.sortOrder ?? 0) - (second.sortOrder ?? 0);
      }),
    [optionsQuery.data],
  );

  const isSaving =
    createMutation.isPending ||
    updateMutation.isPending ||
    uploadImageMutation.isPending;

  const anyDialogOpen = editorOpen || Boolean(deleteTarget);

  useEffect(() => {
    setPortalReady(true);
  }, []);

  useEffect(() => {
    if (!anyDialogOpen) return;

    const originalOverflow = document.body.style.overflow;
    const originalPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = "hidden";

    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.paddingRight = originalPaddingRight;
    };
  }, [anyDialogOpen]);

  useEffect(() => {
    if (!anyDialogOpen) return;

    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;

      if (editorOpen && !isSaving) {
        resetEditor();
        return;
      }

      if (deleteTarget && !deleteMutation.isPending) {
        setDeleteTarget(null);
      }
    }

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [
    anyDialogOpen,
    deleteMutation.isPending,
    deleteTarget,
    editorOpen,
    isSaving,
  ]);

  function resetEditor() {
    setEditorOpen(false);
    setEditingOption(null);
    setForm(emptyForm);
  }

  function openCreate() {
    setEditingOption(null);
    setForm({
      ...emptyForm,
      sortOrder: String(options.length),
      isDefault: options.length === 0,
    });
    setEditorOpen(true);
  }

  function openEdit(option: ExhibitionBoothSetupOption) {
    setEditingOption(option);
    setForm({
      title: option.title,
      description: option.description || "",
      pricingMode: option.pricingMode,
      localPrice:
        option.localPrice === null || option.localPrice === undefined
          ? "0"
          : String(option.localPrice),
      internationalPrice:
        option.internationalPrice === null ||
        option.internationalPrice === undefined
          ? "0"
          : String(option.internationalPrice),
      isDefault: option.isDefault,
      isActive: option.isActive,
      sortOrder: String(option.sortOrder ?? 0),
      image: null,
    });
    setEditorOpen(true);
  }

  function closeEditor() {
    if (isSaving) return;
    resetEditor();
  }

  async function handleSave() {
    if (!boothId) {
      toast.error("Save the booth before adding setup options");
      return;
    }

    const title = form.title.trim();

    if (!title) {
      toast.error("Setup option title is required");
      return;
    }

    const localPrice = Number(form.localPrice);
    const internationalPrice = Number(form.internationalPrice);
    const sortOrder = Number(form.sortOrder || 0);

    if (
      form.pricingMode === "FIXED" &&
      (!Number.isFinite(localPrice) ||
        localPrice < 0 ||
        !Number.isFinite(internationalPrice) ||
        internationalPrice < 0)
    ) {
      toast.error("Local and international prices must be valid");
      return;
    }

    if (!Number.isInteger(sortOrder) || sortOrder < 0) {
      toast.error("Sort order must be a non-negative integer");
      return;
    }

    const payload: CreateExhibitionBoothSetupOptionPayload = {
      title,
      description: form.description.trim() || undefined,
      pricingMode: form.pricingMode,
      ...(form.pricingMode === "FIXED"
        ? {
            localPrice,
            internationalPrice,
          }
        : {}),
      isDefault: form.isDefault,
      isActive: form.isActive,
      sortOrder,
    };

    try {
      const savedOption = editingOption
        ? await updateMutation.mutateAsync({
            exhibitionId,
            boothId,
            setupOptionId: editingOption.id,
            payload,
          })
        : await createMutation.mutateAsync({
            exhibitionId,
            boothId,
            payload,
          });

      if (form.image) {
        await uploadImageMutation.mutateAsync({
          exhibitionId,
          boothId,
          setupOptionId: savedOption.id,
          image: form.image,
        });
      }

      await optionsQuery.refetch();
      await onChanged?.();

      // Do not call closeEditor here because mutation state can still be
      // pending during this render. Reset directly after successful completion.
      resetEditor();
    } catch {
      // Mutation hooks already display the backend error.
    }
  }

  async function handleDelete() {
    if (!boothId || !deleteTarget) return;

    try {
      await deleteMutation.mutateAsync({
        exhibitionId,
        boothId,
        setupOptionId: deleteTarget.id,
      });

      setDeleteTarget(null);
      await optionsQuery.refetch();
      await onChanged?.();
    } catch {
      // Mutation hook already displays the backend error.
    }
  }

  if (!boothId) {
    return (
      <section className="rounded-3xl border border-amber-200 bg-amber-50 p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-700">
            <PackageOpen className="h-5 w-5" />
          </div>

          <div className="min-w-0">
            <h3 className="text-sm font-black text-amber-900">
              Booth setup options
            </h3>
            <p className="mt-1 text-xs font-semibold leading-5 text-amber-800/75">
              Save booth {boothCode} first. Setup options need the saved booth
              ID before they can be created.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F5A623]/15 text-[#9A6200]">
              <PackageOpen className="h-5 w-5" />
            </div>

            <div className="min-w-0">
              <h3 className="text-base font-black text-[#071527]">
                Setup options
              </h3>
              <p className="mt-1 text-xs font-semibold leading-5 text-slate-500">
                Add fixed-price packages or contact-based packages that require
                a custom quote after booking.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => void optionsQuery.refetch()}
              disabled={optionsQuery.isFetching}
              className="flex h-11 min-w-0 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 text-xs font-black text-[#122B4E] transition hover:border-[#F5A623] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {optionsQuery.isFetching ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4 shrink-0" />
              )}
              <span className="truncate">Refresh</span>
            </button>

            <button
              type="button"
              onClick={openCreate}
              className="flex h-11 min-w-0 items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-3 text-xs font-black text-white transition hover:bg-[#0d213d]"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span className="truncate">Add option</span>
            </button>
          </div>
        </div>

        {optionsQuery.isLoading && (
          <div className="mt-4 flex min-h-36 items-center justify-center rounded-2xl border border-slate-100 bg-[#F8FAFC]">
            <Loader2 className="h-5 w-5 animate-spin text-[#F5A623]" />
          </div>
        )}

        {optionsQuery.isError && (
          <div className="mt-4 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-600">
            Could not load setup options.
          </div>
        )}

        {!optionsQuery.isLoading &&
          !optionsQuery.isError &&
          options.length === 0 && (
            <div className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-[#F8FAFC] p-5 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F5A623]/12 text-[#F5A623]">
                <PackageOpen className="h-7 w-7" />
              </div>

              <p className="mt-3 text-sm font-black text-[#122B4E]">
                No setup options yet
              </p>
              <p className="mx-auto mt-1 max-w-xs text-xs font-semibold leading-5 text-slate-500">
                Until an option is added, the legacy booth setup price remains
                the fallback.
              </p>
            </div>
          )}

        {options.length > 0 && (
          <div className="mt-4 space-y-3">
            {options.map((option) => (
              <article
                key={option.id}
                className={`overflow-hidden rounded-2xl border ${
                  option.isActive
                    ? "border-slate-200 bg-white"
                    : "border-slate-200 bg-slate-50 opacity-75"
                }`}
              >
                <div className="flex min-h-32 items-center justify-center bg-[#F4F7FB]">
                  {option.imageUrl ? (
                    <img
                      src={option.imageUrl}
                      alt={option.title}
                      className="h-40 w-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-slate-400">
                      <ImagePlus className="h-7 w-7" />
                      <span className="text-[10px] font-black uppercase tracking-[0.14em]">
                        No image
                      </span>
                    </div>
                  )}
                </div>

                <div className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h4 className="break-words text-sm font-black text-[#071527]">
                        {option.title}
                      </h4>

                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {option.isDefault && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#F5A623]/15 px-2 py-1 text-[10px] font-black uppercase tracking-wide text-[#9A6200]">
                            <Star className="h-3 w-3" />
                            Default
                          </span>
                        )}

                        <span
                          className={`rounded-full px-2 py-1 text-[10px] font-black uppercase tracking-wide ${
                            option.isActive
                              ? "bg-emerald-500/10 text-emerald-700"
                              : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          {option.isActive ? "Active" : "Inactive"}
                        </span>

                        <span className="rounded-full bg-[#122B4E]/8 px-2 py-1 text-[10px] font-black uppercase tracking-wide text-[#122B4E]">
                          {option.pricingMode === "CONTACT"
                            ? "Custom quote"
                            : "Fixed price"}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(option)}
                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F4F7FB] text-[#122B4E] transition hover:bg-[#FFF8EA]"
                        aria-label={`Edit ${option.title}`}
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeleteTarget(option)}
                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-50 text-red-500 transition hover:bg-red-100"
                        aria-label={`Delete ${option.title}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {option.description && (
                    <p className="mt-3 text-xs font-semibold leading-5 text-slate-500">
                      {option.description}
                    </p>
                  )}

                  {option.pricingMode === "CONTACT" ? (
                    <div className="mt-3 rounded-2xl border border-amber-100 bg-amber-50 px-3 py-2.5">
                      <p className="text-xs font-black text-amber-700">
                        Contact for price
                      </p>
                      <p className="mt-1 text-[11px] font-semibold leading-4 text-amber-700/75">
                        The partner sends a custom quote after the customer
                        books this package.
                      </p>
                    </div>
                  ) : (
                    <div className="mt-3 grid gap-2">
                      <PriceRow
                        label="Local"
                        value={formatMoney(option.localPrice, currency)}
                      />
                      <PriceRow
                        label="International"
                        value={formatMoney(option.internationalPrice, currency)}
                      />
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {portalReady &&
        editorOpen &&
        createPortal(
          <SetupOptionEditorDialog
            boothCode={boothCode}
            editingOption={editingOption}
            form={form}
            isSaving={isSaving}
            onFormChange={setForm}
            onClose={closeEditor}
            onSave={() => void handleSave()}
          />,
          document.body,
        )}

      {portalReady &&
        deleteTarget &&
        createPortal(
          <DeleteSetupOptionDialog
            option={deleteTarget}
            loading={deleteMutation.isPending}
            onClose={() => {
              if (deleteMutation.isPending) return;
              setDeleteTarget(null);
            }}
            onDelete={() => void handleDelete()}
          />,
          document.body,
        )}
    </>
  );
}

function SetupOptionEditorDialog({
  boothCode,
  editingOption,
  form,
  isSaving,
  onFormChange,
  onClose,
  onSave,
}: {
  boothCode: string;
  editingOption: ExhibitionBoothSetupOption | null;
  form: SetupOptionFormState;
  isSaving: boolean;
  onFormChange: (
    value:
      | SetupOptionFormState
      | ((current: SetupOptionFormState) => SetupOptionFormState),
  ) => void;
  onClose: () => void;
  onSave: () => void;
}) {
  return (
    <div className="fixed inset-0 z-[100000] overflow-y-auto">
      <button
        type="button"
        onClick={onClose}
        disabled={isSaving}
        className="fixed inset-0 bg-[#071527]/65 backdrop-blur-md disabled:cursor-not-allowed"
        aria-label="Close setup option editor"
      />

      <div className="relative flex min-h-full items-center justify-center p-4 sm:p-6">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="setup-option-dialog-title"
          className="relative z-10 flex max-h-[calc(100dvh-2rem)] w-full max-w-2xl flex-col overflow-hidden rounded-[2rem] border border-white/80 bg-white shadow-2xl shadow-[#071527]/35 sm:max-h-[calc(100dvh-3rem)]"
        >
          <header className="relative shrink-0 border-b border-slate-200 bg-white px-5 py-5 sm:px-6">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F4F7FB] text-[#122B4E] transition hover:bg-red-50 hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-60"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>

            <p className="pr-14 text-xs font-black uppercase tracking-[0.22em] text-[#F5A623]">
              Booth {boothCode}
            </p>

            <h3
              id="setup-option-dialog-title"
              className="mt-2 pr-14 text-2xl font-black tracking-tight text-[#071527]"
            >
              {editingOption ? "Edit setup option" : "New setup option"}
            </h3>

            <p className="mt-2 max-w-xl pr-10 text-sm font-semibold leading-6 text-slate-500">
              Configure the package details, pricing method, visibility, image,
              and customer default selection.
            </p>
          </header>

          <div className="sela-scrollbar min-h-0 flex-1 overflow-y-auto bg-[#F7F8FA] p-4 sm:p-6">
            <div className="space-y-5 rounded-[1.5rem] border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <Field
                label="Title"
                value={form.title}
                onChange={(value) =>
                  onFormChange((current) => ({
                    ...current,
                    title: value,
                  }))
                }
              />

              <label className="block">
                <span className="mb-2 block text-sm font-black text-[#122B4E]">
                  Description
                </span>
                <textarea
                  value={form.description}
                  onChange={(event) =>
                    onFormChange((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  rows={4}
                  placeholder="Describe what is included in this setup package."
                  className="w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-[#071527] outline-none transition placeholder:text-slate-400 focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-black text-[#122B4E]">
                  Pricing mode
                </span>
                <select
                  value={form.pricingMode}
                  onChange={(event) =>
                    onFormChange((current) => ({
                      ...current,
                      pricingMode: event.target
                        .value as ExhibitionSetupPricingMode,
                    }))
                  }
                  className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-[#071527] outline-none transition focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10"
                >
                  <option value="FIXED">Fixed price</option>
                  <option value="CONTACT">Contact for price</option>
                </select>

                <p className="mt-2 text-xs font-semibold leading-5 text-slate-500">
                  Fixed packages have direct prices. Contact packages require a
                  custom quote after booking.
                </p>
              </label>

              {form.pricingMode === "FIXED" && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field
                    label="Local price"
                    type="number"
                    value={form.localPrice}
                    onChange={(value) =>
                      onFormChange((current) => ({
                        ...current,
                        localPrice: value,
                      }))
                    }
                  />

                  <Field
                    label="International price"
                    type="number"
                    value={form.internationalPrice}
                    onChange={(value) =>
                      onFormChange((current) => ({
                        ...current,
                        internationalPrice: value,
                      }))
                    }
                  />
                </div>
              )}

              <Field
                label="Sort order"
                type="number"
                value={form.sortOrder}
                onChange={(value) =>
                  onFormChange((current) => ({
                    ...current,
                    sortOrder: value,
                  }))
                }
              />

              <label className="block">
                <span className="mb-2 block text-sm font-black text-[#122B4E]">
                  Option image
                </span>

                <div className="rounded-2xl border border-dashed border-slate-300 bg-[#F8FAFC] p-4">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) =>
                      onFormChange((current) => ({
                        ...current,
                        image: event.target.files?.[0] ?? null,
                      }))
                    }
                    className="block w-full text-xs font-semibold text-slate-500 file:mr-3 file:cursor-pointer file:rounded-xl file:border-0 file:bg-[#122B4E] file:px-3 file:py-2.5 file:text-xs file:font-black file:text-white"
                  />

                  <div className="mt-3 flex items-start gap-3 rounded-xl bg-white px-3 py-2.5">
                    <ImagePlus className="mt-0.5 h-4 w-4 shrink-0 text-[#F5A623]" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-black text-[#122B4E]">
                        {form.image?.name ||
                          (editingOption?.imageUrl
                            ? "Keep current image"
                            : "No image selected")}
                      </p>
                      <p className="mt-1 text-[11px] font-semibold leading-4 text-slate-500">
                        JPG, PNG or WEBP. Selecting a new file replaces the
                        existing option image.
                      </p>
                    </div>
                  </div>
                </div>
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <ToggleField
                  label="Active"
                  description="Visible to customers"
                  checked={form.isActive}
                  onChange={(checked) =>
                    onFormChange((current) => ({
                      ...current,
                      isActive: checked,
                      ...(checked ? {} : { isDefault: false }),
                    }))
                  }
                />

                <ToggleField
                  label="Default"
                  description="Selected first for customers"
                  checked={form.isDefault}
                  disabled={!form.isActive}
                  onChange={(checked) =>
                    onFormChange((current) => ({
                      ...current,
                      isDefault: checked,
                    }))
                  }
                />
              </div>
            </div>
          </div>

          <footer className="shrink-0 border-t border-slate-200 bg-white px-4 py-4 sm:px-6">
            <div className="grid grid-cols-2 gap-3 sm:flex sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                disabled={isSaving}
                className="h-12 rounded-2xl bg-slate-100 px-5 text-sm font-black text-[#122B4E] transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={onSave}
                disabled={isSaving}
                className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-6 text-sm font-black text-white shadow-lg shadow-[#122B4E]/20 transition hover:bg-[#0d213d] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSaving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Check className="h-4 w-4" />
                )}
                {editingOption ? "Save option" : "Create option"}
              </button>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}

function DeleteSetupOptionDialog({
  option,
  loading,
  onClose,
  onDelete,
}: {
  option: ExhibitionBoothSetupOption;
  loading: boolean;
  onClose: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="fixed inset-0 z-[100010] overflow-y-auto">
      <button
        type="button"
        onClick={onClose}
        disabled={loading}
        className="fixed inset-0 bg-[#071527]/65 backdrop-blur-md disabled:cursor-not-allowed"
        aria-label="Close deletion confirmation"
      />

      <div className="relative flex min-h-full items-center justify-center p-4 sm:p-6">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-setup-option-title"
          className="relative z-10 w-full max-w-md rounded-[2rem] border border-white/80 bg-white p-5 shadow-2xl shadow-[#071527]/35 sm:p-6"
        >
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-60"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-500">
            <Trash2 className="h-5 w-5" />
          </div>

          <h3
            id="delete-setup-option-title"
            className="mt-5 pr-12 text-xl font-black text-[#071527]"
          >
            Delete setup option?
          </h3>

          <p className="mt-2 text-sm font-semibold leading-6 text-slate-500">
            “{option.title}” will be removed from future customer choices.
            Existing booking snapshots remain unchanged.
          </p>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="h-12 rounded-2xl bg-slate-100 px-5 text-sm font-black text-[#122B4E] transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={onDelete}
              disabled={loading}
              className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-red-500 px-5 text-sm font-black text-white shadow-lg shadow-red-500/20 transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Delete option
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function PriceRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-[#F4F7FB] px-3 py-2.5">
      <span className="text-[11px] font-black uppercase tracking-wide text-slate-500">
        {label}
      </span>
      <span className="text-xs font-black text-[#122B4E]">{value}</span>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-black text-[#122B4E]">
        {label}
      </span>

      <input
        type={type}
        value={value}
        min={type === "number" ? 0 : undefined}
        onChange={(event) => onChange(event.target.value)}
        className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-[#071527] outline-none transition placeholder:text-slate-400 focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10"
      />
    </label>
  );
}

function ToggleField({
  label,
  description,
  checked,
  disabled = false,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label
      className={`flex items-center justify-between gap-3 rounded-2xl border border-slate-200 p-4 transition ${
        disabled
          ? "cursor-not-allowed bg-slate-50 opacity-50"
          : "cursor-pointer bg-white hover:border-[#F5A623]/60"
      }`}
    >
      <span className="min-w-0">
        <span className="block text-sm font-black text-[#071527]">{label}</span>
        <span className="mt-1 block text-xs font-semibold text-slate-500">
          {description}
        </span>
      </span>

      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        className="h-5 w-5 shrink-0 rounded border-slate-300 accent-[#122B4E]"
      />
    </label>
  );
}

function formatMoney(
  value: string | number | null | undefined,
  currency?: string | null,
) {
  const parsed = Number(value ?? 0);
  const safeValue = Number.isFinite(parsed) ? parsed : 0;

  return `${new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(safeValue)} ${currency || "USD"}`;
}
