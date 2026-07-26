"use client";

import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import {
  AlertCircle,
  Building2,
  CalendarCheck,
  CalendarX2,
  CheckCircle2,
  FileText,
  ImageIcon,
  Layers3,
  Loader2,
  PencilLine,
  RadioTower,
  Send,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";

import { SelectField } from "@/components/ui/SelectField";
import type { Billboard } from "@/types/billboard";
import type { CustomerBookingCreativeUpload } from "@/types/booking";
import { useCustomerAuthStore } from "@/stores/customer-auth.store";
import { useBillboardBookingCartStore } from "@/stores/billboard-booking-cart.store";
import { usePublicBillboardAvailabilityQuery } from "@/features/availability/public-availability.hooks";
import { useCreateCustomerBookingMultipartMutation } from "@/features/bookings/customer-bookings.hooks";
import { SelaDateRangePicker } from "@/components/ui/SelaDateRangePicker";
import { getBillboardCoverImage } from "@/lib/billboard";
import { formatBillboardType } from "@/lib/billboard-display";

type PublicBookingRequestModalProps = {
  open: boolean;
  onClose: () => void;
  billboard?: Billboard | null;
  billboards?: Billboard[];
  availableFrom?: string;
  availableTo?: string;
  onSuccess?: () => void;
  onRemoveBillboard?: (billboardId: string) => void;
};

type BookingFormValues = {
  startDate: string;
  endDate: string;
  customerCompany: string;
  customerNotes: string;
  customerCompanyScope: "LOCAL" | "REGIONAL" | "INTERNATIONAL";
  customerSector: "PRIVATE" | "PUBLIC" | "NGO";
};

type PricingBillboard = Billboard & {
  localPrice?: number | string | null;
  internationalPrice?: number | string | null;

  localFlexPrice?: number | string | null;
  internationalFlexPrice?: number | string | null;

  localStandardAddedValue?: number | string | null;
  internationalStandardAddedValue?: number | string | null;
};

type BillboardCreativeState = {
  creativeImage?: File | null;
  creativeFile?: File | null;
};

type CreativeUploadMode = "ONE_FOR_ALL" | "DISTRIBUTE" | "MANUAL";

const companyScopeOptions = [
  {
    label: "Local",
    value: "LOCAL",
    description: "A local company or campaign",
  },
  {
    label: "Regional",
    value: "REGIONAL",
    description: "Campaign across multiple cities or areas",
  },
  {
    label: "International",
    value: "INTERNATIONAL",
    description: "International brand or campaign",
  },
];

const customerSectorOptions = [
  {
    label: "Private",
    value: "PRIVATE",
    description: "Private company or business",
  },
  {
    label: "Public",
    value: "PUBLIC",
    description: "Government or public sector",
  },
  {
    label: "NGO",
    value: "NGO",
    description: "Non-profit organization",
  },
];

function toIsoStart(value: string) {
  return new Date(`${value}T00:00:00`).toISOString();
}

function toIsoEnd(value: string) {
  return new Date(`${value}T23:59:59`).toISOString();
}

function getTodayInputValue() {
  const today = new Date();
  const year = today.getFullYear();
  const month = `${today.getMonth() + 1}`.padStart(2, "0");
  const day = `${today.getDate()}`.padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function normalizeInputDate(value?: string) {
  if (!value) return "";

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function requiresCommercialRegistry(
  scope: BookingFormValues["customerCompanyScope"],
) {
  return scope === "LOCAL" || scope === "INTERNATIONAL";
}

export function PublicBookingRequestModal({
  open,
  onClose,
  billboard,
  billboards,
  availableFrom,
  availableTo,
  onSuccess,
  onRemoveBillboard,
}: PublicBookingRequestModalProps) {
  const router = useRouter();

  const isAuthenticated = useCustomerAuthStore(
    (state) => state.isAuthenticated,
  );

  const selectedBundle = useBillboardBookingCartStore(
    (state) => state.selectedBundle,
  );

  const createBookingMutation = useCreateCustomerBookingMultipartMutation();

  const [creativeUploadMode, setCreativeUploadMode] =
    useState<CreativeUploadMode>("MANUAL");

  const [creativesByBillboardId, setCreativesByBillboardId] = useState<
    Record<string, BillboardCreativeState>
  >({});

  const [commercialRegistry, setCommercialRegistry] = useState<File | null>(
    null,
  );

  const [submitError, setSubmitError] = useState("");

  const selectedBillboards = useMemo(() => {
    const source = billboards?.length
      ? billboards
      : billboard
        ? [billboard]
        : [];
    const seen = new Set<string>();

    return source.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
  }, [billboard, billboards]);

  const singleBillboard =
    selectedBillboards.length === 1 ? selectedBillboards[0] : null;

  const {
    control,
    register,
    handleSubmit,
    watch,
    reset,
    setValue,
    formState: { errors },
  } = useForm<BookingFormValues>({
    defaultValues: {
      startDate: "",
      endDate: "",
      customerCompany: "",
      customerNotes: "",
      customerCompanyScope: "LOCAL",
      customerSector: "PRIVATE",
    },
  });

  const startDate = watch("startDate");
  const endDate = watch("endDate");
  const customerCompanyScope = watch("customerCompanyScope");

  const commercialRegistryRequired =
    requiresCommercialRegistry(customerCompanyScope);

  const priceScopeLabel =
    customerCompanyScope === "INTERNATIONAL"
      ? "International pricing"
      : "Local pricing";

  const pricedSelectedBillboards = useMemo(() => {
    return selectedBillboards.map((item) =>
      applyCustomerScopePrice(item, customerCompanyScope),
    );
  }, [selectedBillboards, customerCompanyScope]);

  const requestTotal = useMemo(() => {
    return pricedSelectedBillboards.reduce((total, item) => {
      return total + calculateBillboardTotal(item);
    }, 0);
  }, [pricedSelectedBillboards]);

  const requestCurrency =
    pricedSelectedBillboards[0]?.currency ||
    selectedBillboards[0]?.currency ||
    "USD";

  const missingCreativeBillboards = useMemo(() => {
    return selectedBillboards.filter((item) => {
      const creative = creativesByBillboardId[item.id];

      return !creative?.creativeImage && !creative?.creativeFile;
    });
  }, [creativesByBillboardId, selectedBillboards]);

  const hasAllCreatives = missingCreativeBillboards.length === 0;

  const hasRequiredCommercialRegistry =
    !commercialRegistryRequired || Boolean(commercialRegistry);

  useEffect(() => {
    if (!open) return;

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
  }, [open]);

  useEffect(() => {
    if (!open) {
      reset();
      setCreativesByBillboardId({});
      setCommercialRegistry(null);
      setSubmitError("");
      setCreativeUploadMode("MANUAL");
      return;
    }

    reset({
      startDate: normalizeInputDate(availableFrom),
      endDate: normalizeInputDate(availableTo),
      customerCompany: "",
      customerNotes: "",
      customerCompanyScope: "LOCAL",
      customerSector: "PRIVATE",
    });

    setCreativesByBillboardId({});
    setCommercialRegistry(null);
    setSubmitError("");
    setCreativeUploadMode("MANUAL");
  }, [availableFrom, availableTo, open, reset]);

  useEffect(() => {
    if (!open) return;

    const selectedIds = new Set(selectedBillboards.map((item) => item.id));

    setCreativesByBillboardId((current) => {
      const next: Record<string, BillboardCreativeState> = {};

      Object.entries(current).forEach(([billboardId, creative]) => {
        if (selectedIds.has(billboardId)) {
          next[billboardId] = creative;
        }
      });

      return next;
    });
  }, [open, selectedBillboards]);

  const availabilityStartDate = useMemo(() => {
    if (!startDate) return "";
    return toIsoStart(startDate);
  }, [startDate]);

  const availabilityEndDate = useMemo(() => {
    if (!endDate) return "";
    return toIsoEnd(endDate);
  }, [endDate]);

  const hasDates =
    Boolean(availabilityStartDate) && Boolean(availabilityEndDate);

  const canCheckSingleAvailability =
    Boolean(singleBillboard?.id) && hasDates && selectedBillboards.length === 1;

  const availabilityQuery = usePublicBillboardAvailabilityQuery(
    {
      billboardId: singleBillboard?.id ?? "",
      startDate: availabilityStartDate,
      endDate: availabilityEndDate,
    },
    canCheckSingleAvailability,
  );

  if (!open || selectedBillboards.length === 0) return null;

  const singleAvailability =
    selectedBillboards.length === 1
      ? (availabilityQuery.data?.available ?? false)
      : true;

  const canSubmit =
    isAuthenticated &&
    selectedBillboards.length > 0 &&
    hasDates &&
    hasAllCreatives &&
    hasRequiredCommercialRegistry &&
    !createBookingMutation.isPending &&
    !availabilityQuery.isLoading &&
    singleAvailability;

  function updateBillboardCreative(
    billboardId: string,
    field: keyof BillboardCreativeState,
    file: File | null,
  ) {
    setSubmitError("");

    setCreativesByBillboardId((current) => ({
      ...current,
      [billboardId]: {
        ...current[billboardId],
        [field]: file,
      },
    }));
  }

  function removeBillboardCreative(
    billboardId: string,
    field: keyof BillboardCreativeState,
  ) {
    updateBillboardCreative(billboardId, field, null);
  }

  function applyOneCreativeImageToAll(file: File | null) {
    if (!file) return;

    setSubmitError("");

    setCreativesByBillboardId((current) => {
      const next: Record<string, BillboardCreativeState> = { ...current };

      selectedBillboards.forEach((item) => {
        next[item.id] = {
          ...next[item.id],
          creativeImage: file,
        };
      });

      return next;
    });
  }

  function distributeCreativeImages(files: File[]) {
    const cleanFiles = files.filter(Boolean);

    if (cleanFiles.length === 0) return;

    setSubmitError("");

    setCreativesByBillboardId((current) => {
      const next: Record<string, BillboardCreativeState> = { ...current };

      selectedBillboards.forEach((item, index) => {
        const file = getDistributedCreativeFile(
          cleanFiles,
          index,
          selectedBillboards.length,
        );

        next[item.id] = {
          ...next[item.id],
          creativeImage: file,
        };
      });

      return next;
    });
  }

  function clearAllCreativeUploads() {
    setSubmitError("");
    setCreativesByBillboardId({});
  }

  function handleCommercialRegistryChange(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0] ?? null;

    setSubmitError("");
    setCommercialRegistry(file);
  }

  async function onSubmit(values: BookingFormValues) {
    if (!isAuthenticated) {
      router.push("/customer/login?redirect=/billboards");
      return;
    }

    if (
      !values.startDate ||
      !values.endDate ||
      selectedBillboards.length === 0
    ) {
      return;
    }

    if (missingCreativeBillboards.length > 0) {
      setSubmitError(
        "Please upload a creative image or file for every selected billboard.",
      );
      return;
    }

    if (commercialRegistryRequired && !commercialRegistry) {
      setSubmitError("Please upload the commercial registry file.");
      return;
    }

    const startDateIso = toIsoStart(values.startDate);
    const endDateIso = toIsoEnd(values.endDate);

    const items =
      selectedBundle?.type === "OFFER"
        ? [
            {
              itemType: "OFFER" as const,
              offerId: selectedBundle.id,
              startDate: startDateIso,
              endDate: endDateIso,
            },
          ]
        : selectedBillboards.map((item) => ({
            itemType: "BILLBOARD" as const,
            billboardId: item.id,
            startDate: startDateIso,
            endDate: endDateIso,
          }));

    const creatives: CustomerBookingCreativeUpload[] = selectedBillboards.map(
      (item) => ({
        billboardId: item.id,
        creativeImage: creativesByBillboardId[item.id]?.creativeImage ?? null,
        creativeFile: creativesByBillboardId[item.id]?.creativeFile ?? null,
      }),
    );

    try {
      await createBookingMutation.mutateAsync({
        metadata: {
          customerCompany: values.customerCompany,
          customerNotes: values.customerNotes,
          customerCompanyScope: values.customerCompanyScope,
          customerSector: values.customerSector,
          items,
        },
        creatives,
        commercialRegistry,
      });

      reset();
      setCreativesByBillboardId({});
      setCommercialRegistry(null);
      setSubmitError("");
      setCreativeUploadMode("MANUAL");

      onSuccess?.();
      onClose();

      router.push("/customer/bookings");
    } catch {
      setSubmitError(
        "Could not submit the booking request. Please review the required files and try again.",
      );
    }
  }

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto px-4 py-6">
      <button
        type="button"
        aria-label="Close booking modal"
        onClick={onClose}
        className="fixed inset-0 bg-[#071527]/60 backdrop-blur-md"
      />

      <div className="relative z-10 flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-[2rem] border border-white/80 bg-[#F7F8FA] shadow-2xl shadow-[#071527]/25">
        <div className="shrink-0 border-b border-slate-200 bg-white px-5 py-4 sm:px-6">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[10px] font-black uppercase tracking-[0.22em] text-[#F5A623]">
                  Booking Request
                </p>

                <span className="rounded-full bg-[#F5A623]/15 px-3 py-1 text-[10px] font-black text-[#122B4E]">
                  Upload creative now
                </span>

                <span className="rounded-full bg-[#122B4E]/5 px-3 py-1 text-[10px] font-black text-[#122B4E]">
                  {priceScopeLabel}
                </span>
              </div>

              <h2 className="mt-2 text-2xl font-black tracking-tight text-[#071527]">
                {selectedBundle
                  ? selectedBundle.title
                  : `${selectedBillboards.length} selected billboard${
                      selectedBillboards.length === 1 ? "" : "s"
                    }`}
              </h2>

              <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
                Complete the dates, customer details, and creatives before
                submitting the booking request.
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
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="sela-scrollbar min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
            {!isAuthenticated && (
              <div className="mb-4 rounded-[1.25rem] border border-[#F5A623]/30 bg-[#FFF3D8] px-4 py-3">
                <p className="text-sm font-black text-[#122B4E]">
                  Please sign in before sending a booking request.
                </p>

                <button
                  type="button"
                  onClick={() =>
                    router.push("/customer/login?redirect=/billboards")
                  }
                  className="mt-3 inline-flex h-10 items-center justify-center rounded-[0.85rem] bg-[#122B4E] px-4 text-sm font-black text-white transition hover:bg-[#0d213d]"
                >
                  Sign in first
                </button>
              </div>
            )}

            {submitError && (
              <div className="mb-4 rounded-[1.25rem] border border-red-200 bg-red-50 px-4 py-3 text-red-600">
                <div className="flex items-start gap-3">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />

                  <p className="text-sm font-black leading-6">{submitError}</p>
                </div>
              </div>
            )}

            <div className="space-y-5">
              <section className="rounded-[1.5rem] border border-slate-200 bg-white p-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-black text-[#071527]">
                      Selected billboards
                    </h3>

                    <p className="mt-0.5 text-sm font-semibold text-slate-500">
                      {selectedBillboards.length} actual billboard
                      {selectedBillboards.length === 1 ? "" : "s"} ·{" "}
                      {priceScopeLabel}
                    </p>
                  </div>

                  <span className="rounded-full bg-[#122B4E]/5 px-3 py-1 text-xs font-black text-[#122B4E]">
                    Cart
                  </span>
                </div>

                <div className="grid max-h-[420px] gap-2 overflow-y-auto pr-1">
                  {pricedSelectedBillboards.map((item) => (
                    <SelectedBillboardRow
                      key={item.id}
                      billboard={item}
                      customerCompanyScope={customerCompanyScope}
                      canRemove={
                        selectedBillboards.length > 1 && !selectedBundle
                      }
                      onRemove={() => onRemoveBillboard?.(item.id)}
                    />
                  ))}
                </div>

                {selectedBundle && (
                  <div className="mt-3 rounded-[1rem] border border-[#F5A623]/25 bg-[#FFF8EB] px-4 py-3">
                    <p className="text-xs font-bold leading-5 text-[#122B4E]">
                      This is a full{" "}
                      {selectedBundle.type === "OFFER"
                        ? "offer"
                        : "road package"}
                      . It will be submitted as one bundle item, but creatives
                      are required for all actual billboards inside it.
                    </p>
                  </div>
                )}
              </section>

              <section className="rounded-[1.5rem] border border-slate-200 bg-white p-4">
                <h3 className="text-base font-black text-[#071527]">
                  Campaign dates
                </h3>

                <div className="relative z-30 mt-3">
                  <SelaDateRangePicker
                    startDate={startDate}
                    endDate={endDate}
                    minDate={getTodayInputValue()}
                    disabled={
                      !isAuthenticated || createBookingMutation.isPending
                    }
                    onChange={(range) => {
                      setValue("startDate", range.startDate, {
                        shouldValidate: true,
                        shouldDirty: true,
                      });

                      setValue("endDate", range.endDate, {
                        shouldValidate: true,
                        shouldDirty: true,
                      });
                    }}
                  />

                  <input
                    type="hidden"
                    {...register("startDate", {
                      required: "Start date is required",
                    })}
                  />

                  <input
                    type="hidden"
                    {...register("endDate", {
                      required: "End date is required",
                    })}
                  />

                  {errors.startDate && (
                    <p className="mt-2 text-xs font-medium text-red-500">
                      {errors.startDate.message}
                    </p>
                  )}

                  {errors.endDate && (
                    <p className="mt-2 text-xs font-medium text-red-500">
                      {errors.endDate.message}
                    </p>
                  )}
                </div>

                <AvailabilityMessage
                  selectedCount={selectedBillboards.length}
                  hasDates={hasDates}
                  isLoading={availabilityQuery.isLoading}
                  isAvailable={singleAvailability}
                />
              </section>

              <section className="rounded-[1.5rem] border border-slate-200 bg-white p-4">
                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
                  <div>
                    <h3 className="text-base font-black text-[#071527]">
                      Advertising creatives
                    </h3>

                    <p className="mt-0.5 text-sm font-semibold text-slate-500">
                      Choose one upload method, then review or edit each
                      billboard below.
                    </p>
                  </div>

                  <span
                    className={`w-fit rounded-full px-3 py-1 text-xs font-black ${
                      hasAllCreatives
                        ? "bg-emerald-50 text-emerald-600"
                        : "bg-[#FFF3D8] text-[#122B4E]"
                    }`}
                  >
                    {selectedBillboards.length -
                      missingCreativeBillboards.length}
                    /{selectedBillboards.length} ready
                  </span>
                </div>

                <CreativeUploadModePanel
                  mode={creativeUploadMode}
                  selectedCount={selectedBillboards.length}
                  readyCount={
                    selectedBillboards.length - missingCreativeBillboards.length
                  }
                  disabled={!isAuthenticated || createBookingMutation.isPending}
                  onModeChange={setCreativeUploadMode}
                  onApplyOne={applyOneCreativeImageToAll}
                  onDistribute={distributeCreativeImages}
                  onClearAll={clearAllCreativeUploads}
                />

                <div className="mt-4 grid gap-3">
                  {selectedBillboards.map((item) => (
                    <CreativeUploadCard
                      key={item.id}
                      billboard={item}
                      creative={creativesByBillboardId[item.id]}
                      disabled={
                        !isAuthenticated || createBookingMutation.isPending
                      }
                      manualMode={creativeUploadMode === "MANUAL"}
                      onChange={updateBillboardCreative}
                      onRemove={removeBillboardCreative}
                    />
                  ))}
                </div>

                {!hasAllCreatives && (
                  <div className="mt-3 rounded-[1rem] border border-[#F5A623]/25 bg-[#FFF8EB] px-4 py-3">
                    <p className="text-xs font-bold leading-5 text-[#122B4E]">
                      Missing creative for {missingCreativeBillboards.length}{" "}
                      billboard
                      {missingCreativeBillboards.length === 1 ? "" : "s"}.
                    </p>
                  </div>
                )}
              </section>

              <section className="rounded-[1.5rem] border border-slate-200 bg-white p-4">
                <h3 className="text-base font-black text-[#071527]">
                  Customer details
                </h3>

                <div className="mt-4 grid gap-4">
                  <label className="block">
                    <span className="mb-2 block text-sm font-black text-[#122B4E]">
                      Company
                    </span>

                    <div className="flex h-12 items-center gap-3 rounded-[1rem] border border-slate-200 bg-white px-3 transition focus-within:border-[#F5A623] focus-within:ring-4 focus-within:ring-[#F5A623]/10">
                      <Building2 className="h-4.5 w-4.5 text-[#7B8EA8]" />

                      <input
                        {...register("customerCompany", {
                          required: "Company name is required",
                        })}
                        disabled={
                          !isAuthenticated || createBookingMutation.isPending
                        }
                        placeholder="Company name"
                        className="w-full bg-transparent text-sm font-semibold outline-none placeholder:text-slate-400 disabled:cursor-not-allowed disabled:opacity-60"
                      />
                    </div>

                    {errors.customerCompany && (
                      <p className="mt-2 text-xs font-medium text-red-500">
                        {errors.customerCompany.message}
                      </p>
                    )}
                  </label>

                  <Controller
                    control={control}
                    name="customerCompanyScope"
                    rules={{ required: "Company scope is required" }}
                    render={({ field }) => (
                      <SelectField
                        label="Company scope"
                        value={field.value}
                        onChange={(value) => {
                          field.onChange(value);
                          setSubmitError("");
                        }}
                        error={errors.customerCompanyScope?.message}
                        options={companyScopeOptions}
                      />
                    )}
                  />

                  <Controller
                    control={control}
                    name="customerSector"
                    rules={{ required: "Customer sector is required" }}
                    render={({ field }) => (
                      <SelectField
                        label="Customer sector"
                        value={field.value}
                        onChange={field.onChange}
                        error={errors.customerSector?.message}
                        options={customerSectorOptions}
                      />
                    )}
                  />
                </div>

                <CommercialRegistryUpload
                  file={commercialRegistry}
                  required={commercialRegistryRequired}
                  disabled={!isAuthenticated || createBookingMutation.isPending}
                  onChange={handleCommercialRegistryChange}
                  onRemove={() => {
                    setCommercialRegistry(null);
                    setSubmitError("");
                  }}
                />

                <label className="mt-4 block">
                  <span className="mb-2 block text-sm font-black text-[#122B4E]">
                    Notes
                  </span>

                  <textarea
                    {...register("customerNotes")}
                    disabled={
                      !isAuthenticated || createBookingMutation.isPending
                    }
                    rows={4}
                    placeholder="Optional campaign notes..."
                    className="w-full resize-none rounded-[1rem] border border-slate-200 bg-white px-3 py-3 text-sm font-semibold outline-none transition focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10 disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </label>
              </section>

              <section className="rounded-[1.5rem] border border-[#F5A623]/25 bg-[#FFF8EB] p-4">
                <h3 className="text-base font-black text-[#071527]">
                  Request summary
                </h3>

                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <SummaryRow
                    label="Actual billboards"
                    value={String(selectedBillboards.length)}
                  />

                  <SummaryRow
                    label="Booking item"
                    value={
                      selectedBundle
                        ? selectedBundle.type === "OFFER"
                          ? "Offer"
                          : "Road package"
                        : "Billboards"
                    }
                  />

                  <SummaryRow label="Pricing" value={priceScopeLabel} />

                  <SummaryRow
                    label="Estimated total"
                    value={formatMoneyAmount(requestTotal, requestCurrency)}
                  />

                  <SummaryRow
                    label="Date range"
                    value={
                      startDate && endDate
                        ? `${startDate} → ${endDate}`
                        : "Not selected"
                    }
                  />

                  <SummaryRow
                    label="Creatives"
                    value={
                      hasAllCreatives
                        ? "All uploaded"
                        : `${missingCreativeBillboards.length} missing`
                    }
                  />

                  <SummaryRow
                    label="Commercial registry"
                    value={
                      commercialRegistryRequired
                        ? commercialRegistry
                          ? "Uploaded"
                          : "Required"
                        : commercialRegistry
                          ? "Uploaded"
                          : "Not required"
                    }
                  />

                  <SummaryRow
                    label="Companies"
                    value={String(countCompanies(selectedBillboards))}
                  />
                </div>
              </section>
            </div>
          </div>

          <div className="shrink-0 border-t border-slate-200 bg-white px-5 py-4 sm:px-6">
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs font-semibold text-slate-500">
                {canSubmit
                  ? "Everything is ready. You can submit your request."
                  : "Complete dates, required fields, and creative uploads to submit."}
              </p>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={createBookingMutation.isPending}
                  className="h-12 rounded-2xl bg-slate-100 px-5 text-sm font-black text-[#122B4E] transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={!canSubmit}
                  className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-6 text-sm font-black text-white shadow-md shadow-[#122B4E]/18 transition hover:-translate-y-0.5 hover:bg-[#0d213d] disabled:cursor-not-allowed disabled:opacity-55"
                >
                  {createBookingMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  Submit booking
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

function SelectedBillboardRow({
  billboard,
  customerCompanyScope,
  canRemove,
  onRemove,
}: {
  billboard: Billboard;
  customerCompanyScope: BookingFormValues["customerCompanyScope"];
  canRemove: boolean;
  onRemove: () => void;
}) {
  const image = getBillboardCoverImage(billboard);
  const scopeLabel =
    customerCompanyScope === "INTERNATIONAL" ? "International" : "Local";

  return (
    <div className="flex items-center gap-3 rounded-[1.1rem] border border-slate-200 bg-white p-2.5 shadow-sm">
      <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[0.9rem] bg-[#122B4E] text-white">
        {image ? (
          <img
            src={image}
            alt={billboard.title}
            className="h-full w-full object-cover"
          />
        ) : (
          <RadioTower className="h-6 w-6" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="truncate text-sm font-black text-[#071527]">
          {billboard.title}
        </h3>

        <p className="mt-0.5 truncate text-xs font-semibold text-slate-500">
          {formatBillboardType(billboard)} ·{" "}
          {formatMoneyAmount(
            calculateBillboardTotal(billboard),
            billboard.currency,
          )}
        </p>

        <p className="mt-0.5 truncate text-[10px] font-black uppercase tracking-[0.14em] text-[#F5A623]">
          {scopeLabel} price
        </p>
      </div>

      {canRemove ? (
        <button
          type="button"
          onClick={onRemove}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-500 transition hover:bg-red-100"
          aria-label="Remove billboard"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      ) : (
        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
      )}
    </div>
  );
}

function CreativeUploadModePanel({
  mode,
  selectedCount,
  readyCount,
  disabled,
  onModeChange,
  onApplyOne,
  onDistribute,
  onClearAll,
}: {
  mode: CreativeUploadMode;
  selectedCount: number;
  readyCount: number;
  disabled: boolean;
  onModeChange: (mode: CreativeUploadMode) => void;
  onApplyOne: (file: File | null) => void;
  onDistribute: (files: File[]) => void;
  onClearAll: () => void;
}) {
  return (
    <div className="mt-4 rounded-[1.25rem] border border-[#F5A623]/30 bg-[#FFF8EB] p-4">
      <div className="grid gap-2 lg:grid-cols-3">
        <ModeButton
          active={mode === "ONE_FOR_ALL"}
          icon={<ImageIcon className="h-4 w-4" />}
          title="One image for all"
          text="Apply one creative image to every billboard."
          onClick={() => onModeChange("ONE_FOR_ALL")}
        />

        <ModeButton
          active={mode === "DISTRIBUTE"}
          icon={<Layers3 className="h-4 w-4" />}
          title="Distribute images"
          text="Upload multiple images and distribute them evenly."
          onClick={() => onModeChange("DISTRIBUTE")}
        />

        <ModeButton
          active={mode === "MANUAL"}
          icon={<PencilLine className="h-4 w-4" />}
          title="Manual per billboard"
          text="Upload a custom creative for each billboard."
          onClick={() => onModeChange("MANUAL")}
        />
      </div>

      <div className="mt-4 rounded-2xl bg-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-black text-[#071527]">
              {mode === "ONE_FOR_ALL" && "One image for all billboards"}
              {mode === "DISTRIBUTE" && "Distribute images automatically"}
              {mode === "MANUAL" && "Manual upload for every billboard"}
            </p>

            <p className="mt-1 text-xs font-semibold leading-5 text-[#60728D]">
              {mode === "ONE_FOR_ALL" &&
                "Choose one image and it will be assigned to all selected billboards."}
              {mode === "DISTRIBUTE" &&
                "Example: 20 billboards + 4 images means each image goes to 5 billboards."}
              {mode === "MANUAL" &&
                "Use the upload controls under each billboard card below."}
            </p>

            <p className="mt-2 text-[11px] font-black uppercase tracking-[0.14em] text-[#F5A623]">
              {readyCount}/{selectedCount} billboards ready
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            {mode === "ONE_FOR_ALL" && (
              <label
                className={`flex h-11 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-4 text-xs font-black text-white transition hover:bg-[#0d213d] ${
                  disabled ? "pointer-events-none opacity-60" : ""
                }`}
              >
                <ImageIcon className="h-4 w-4" />
                Choose image
                <input
                  type="file"
                  accept="image/*"
                  disabled={disabled}
                  className="hidden"
                  onClick={(event) => {
                    event.currentTarget.value = "";
                  }}
                  onChange={(event) => {
                    onApplyOne(event.target.files?.[0] ?? null);
                  }}
                />
              </label>
            )}

            {mode === "DISTRIBUTE" && (
              <label
                className={`flex h-11 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-4 text-xs font-black text-white transition hover:bg-[#0d213d] ${
                  disabled ? "pointer-events-none opacity-60" : ""
                }`}
              >
                <UploadCloud className="h-4 w-4" />
                Choose images
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={disabled}
                  className="hidden"
                  onClick={(event) => {
                    event.currentTarget.value = "";
                  }}
                  onChange={(event) => {
                    onDistribute(Array.from(event.target.files ?? []));
                  }}
                />
              </label>
            )}

            <button
              type="button"
              onClick={onClearAll}
              disabled={disabled}
              className="flex h-11 items-center justify-center gap-2 rounded-2xl border border-red-100 bg-red-50 px-4 text-xs font-black text-red-500 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Trash2 className="h-4 w-4" />
              Clear all
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ModeButton({
  active,
  icon,
  title,
  text,
  onClick,
}: {
  active: boolean;
  icon: React.ReactNode;
  title: string;
  text: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-2xl border p-4 text-left transition ${
        active
          ? "border-[#F5A623] bg-white shadow-sm"
          : "border-[#F5A623]/20 bg-white/55 hover:border-[#F5A623]/60 hover:bg-white"
      }`}
    >
      <div className="flex items-start gap-3">
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
            active
              ? "bg-[#F5A623] text-[#071527]"
              : "bg-[#122B4E]/8 text-[#122B4E]"
          }`}
        >
          {icon}
        </span>

        <span className="min-w-0">
          <span className="block text-sm font-black text-[#071527]">
            {title}
          </span>

          <span className="mt-1 block text-xs font-semibold leading-5 text-[#60728D]">
            {text}
          </span>
        </span>
      </div>
    </button>
  );
}

function CreativeUploadCard({
  billboard,
  creative,
  disabled,
  manualMode,
  onChange,
  onRemove,
}: {
  billboard: Billboard;
  creative?: BillboardCreativeState;
  disabled: boolean;
  manualMode: boolean;
  onChange: (
    billboardId: string,
    field: keyof BillboardCreativeState,
    file: File | null,
  ) => void;
  onRemove: (billboardId: string, field: keyof BillboardCreativeState) => void;
}) {
  const image = getBillboardCoverImage(billboard);
  const creativeImage = creative?.creativeImage ?? null;
  const creativeFile = creative?.creativeFile ?? null;
  const isReady = Boolean(creativeImage || creativeFile);

  return (
    <div
      className={`rounded-[1.25rem] border p-3 ${
        isReady
          ? "border-emerald-200 bg-emerald-50/35"
          : "border-slate-200 bg-[#F8FAFC]"
      }`}
    >
      <div className="flex items-start gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-[0.9rem] bg-[#122B4E] text-white">
          {image ? (
            <img
              src={image}
              alt={billboard.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <RadioTower className="h-5 w-5" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h4 className="truncate text-sm font-black text-[#071527]">
                {billboard.title}
              </h4>

              <p className="mt-0.5 truncate text-xs font-semibold text-slate-500">
                {formatBillboardType(billboard)}
              </p>
            </div>

            <span
              className={`shrink-0 rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-[0.12em] ${
                isReady
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-[#FFF3D8] text-[#122B4E]"
              }`}
            >
              {isReady ? "Ready" : "Required"}
            </span>
          </div>

          <div className="mt-3 grid gap-2">
            <UploadButton
              icon={<ImageIcon className="h-4 w-4" />}
              title={
                manualMode ? "Upload image for this billboard" : "Change image"
              }
              description="PNG, JPG, WebP"
              accept="image/*"
              disabled={disabled}
              onFile={(file) => onChange(billboard.id, "creativeImage", file)}
            />

            <UploadButton
              icon={<FileText className="h-4 w-4" />}
              title={
                manualMode ? "Upload file for this billboard" : "Change file"
              }
              description="Image or PDF"
              accept="image/*,application/pdf"
              disabled={disabled}
              onFile={(file) => onChange(billboard.id, "creativeFile", file)}
            />
          </div>

          {(creativeImage || creativeFile) && (
            <div className="mt-3 grid gap-2">
              {creativeImage && (
                <UploadedFilePill
                  label="Image"
                  file={creativeImage}
                  onRemove={() => onRemove(billboard.id, "creativeImage")}
                />
              )}

              {creativeFile && (
                <UploadedFilePill
                  label="File"
                  file={creativeFile}
                  onRemove={() => onRemove(billboard.id, "creativeFile")}
                />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function UploadButton({
  icon,
  title,
  description,
  accept,
  disabled,
  onFile,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  accept: string;
  disabled: boolean;
  onFile: (file: File | null) => void;
}) {
  return (
    <label
      className={`flex cursor-pointer items-center gap-3 rounded-[1rem] border border-dashed border-slate-300 bg-white px-3 py-3 transition hover:border-[#F5A623] hover:bg-[#FFF8EB] ${
        disabled ? "pointer-events-none opacity-60" : ""
      }`}
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#122B4E]/8 text-[#122B4E]">
        {icon}
      </span>

      <span className="min-w-0">
        <span className="block text-xs font-black text-[#122B4E]">{title}</span>

        <span className="mt-0.5 block text-[11px] font-semibold text-slate-500">
          {description}
        </span>
      </span>

      <input
        type="file"
        accept={accept}
        disabled={disabled}
        className="hidden"
        onClick={(event) => {
          event.currentTarget.value = "";
        }}
        onChange={(event) => {
          onFile(event.target.files?.[0] ?? null);
        }}
      />
    </label>
  );
}

function UploadedFilePill({
  label,
  file,
  onRemove,
}: {
  label: string;
  file: File;
  onRemove: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-[0.9rem] border border-slate-200 bg-white px-3 py-2">
      <div className="min-w-0">
        <p className="truncate text-xs font-black text-[#122B4E]">
          {label}: {file.name}
        </p>

        <p className="mt-0.5 text-[11px] font-semibold text-slate-500">
          {formatFileSize(file.size)}
        </p>
      </div>

      <button
        type="button"
        onClick={onRemove}
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-500 transition hover:bg-red-100"
        aria-label="Remove file"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function CommercialRegistryUpload({
  file,
  required,
  disabled,
  onChange,
  onRemove,
}: {
  file: File | null;
  required: boolean;
  disabled: boolean;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onRemove: () => void;
}) {
  return (
    <div className="mt-4 rounded-[1rem] border border-slate-200 bg-[#F8FAFC] p-4">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
        <div>
          <p className="text-sm font-black text-[#122B4E]">
            Commercial registry{" "}
            {required ? (
              <span className="text-red-500">*</span>
            ) : (
              <span className="text-slate-400">(optional)</span>
            )}
          </p>

          <p className="mt-1 text-xs font-semibold leading-5 text-slate-500">
            Upload business proof as image or PDF.
          </p>
        </div>

        <label
          className={`inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#122B4E] px-4 text-xs font-black text-white transition hover:bg-[#0d213d] ${
            disabled ? "pointer-events-none opacity-60" : ""
          }`}
        >
          <UploadCloud className="h-4 w-4" />
          Upload
          <input
            type="file"
            accept="image/*,application/pdf"
            disabled={disabled}
            className="hidden"
            onClick={(event) => {
              event.currentTarget.value = "";
            }}
            onChange={onChange}
          />
        </label>
      </div>

      {file && (
        <div className="mt-3">
          <UploadedFilePill
            label="Commercial registry"
            file={file}
            onRemove={onRemove}
          />
        </div>
      )}
    </div>
  );
}

function AvailabilityMessage({
  selectedCount,
  hasDates,
  isLoading,
  isAvailable,
}: {
  selectedCount: number;
  hasDates: boolean;
  isLoading: boolean;
  isAvailable: boolean;
}) {
  if (!hasDates) return null;

  if (selectedCount > 1) {
    return (
      <div className="mt-4 rounded-[1rem] border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-700">
        <div className="flex items-center gap-3">
          <CalendarCheck className="h-5 w-5" />

          <div>
            <p className="text-sm font-black">Request dates selected</p>

            <p className="mt-0.5 text-xs font-semibold">
              Selected billboards came from the availability-filtered listing.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`mt-4 rounded-[1rem] border px-4 py-3 ${
        isLoading
          ? "border-[#F5A623]/25 bg-[#FFF3D8]"
          : isAvailable
            ? "border-emerald-200 bg-emerald-50"
            : "border-red-200 bg-red-50"
      }`}
    >
      {isLoading ? (
        <div className="flex items-center gap-3 text-[#122B4E]">
          <Loader2 className="h-5 w-5 animate-spin text-[#F5A623]" />

          <p className="text-sm font-black">Checking availability...</p>
        </div>
      ) : isAvailable ? (
        <div className="flex items-center gap-3 text-emerald-700">
          <CalendarCheck className="h-5 w-5" />

          <div>
            <p className="text-sm font-black">Dates are available</p>

            <p className="mt-0.5 text-xs font-semibold">You can submit now.</p>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3 text-red-600">
          <CalendarX2 className="h-5 w-5" />

          <div>
            <p className="text-sm font-black">Dates are not available</p>

            <p className="mt-0.5 text-xs font-semibold">
              Please choose another range.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[1rem] bg-white px-4 py-3">
      <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#7B8EA8]">
        {label}
      </p>

      <p className="mt-1 text-sm font-black text-[#122B4E]">{value}</p>
    </div>
  );
}

function countCompanies(billboards: Billboard[]) {
  const companyIds = billboards
    .map((billboard) => billboard.companyId || billboard.company?.id)
    .filter(Boolean);

  return new Set(companyIds).size || 1;
}

function applyCustomerScopePrice(
  billboard: Billboard,
  customerCompanyScope: BookingFormValues["customerCompanyScope"],
): Billboard {
  const item = billboard as PricingBillboard;
  const isInternational = customerCompanyScope === "INTERNATIONAL";

  if (item.type === "PRINTED") {
    const selectedSubtype =
      item.printedSubtype === "STANDARD" || item.printedSubtype === "Reflected"
        ? "STANDARD"
        : "FLEX";

    const localFlexPrice = toNumber(item.localFlexPrice ?? item.localPrice);
    const internationalFlexPrice = toNumber(
      item.internationalFlexPrice ?? item.internationalPrice,
    );

    const localStandardPrice =
      localFlexPrice + toNumber(item.localStandardAddedValue);

    const internationalStandardPrice =
      internationalFlexPrice + toNumber(item.internationalStandardAddedValue);

    const selectedPrice =
      selectedSubtype === "STANDARD"
        ? isInternational
          ? internationalStandardPrice
          : localStandardPrice
        : isInternational
          ? internationalFlexPrice
          : localFlexPrice;

    return {
      ...item,
      price: selectedPrice,
      localPrice: selectedPrice,
    };
  }

  const localPrice = toNumber(item.localPrice ?? item.price);
  const internationalPrice = toNumber(item.internationalPrice ?? item.price);

  const selectedPrice = isInternational ? internationalPrice : localPrice;

  return {
    ...item,
    price: selectedPrice,
    localPrice: selectedPrice,
  };
}

function calculateBillboardTotal(billboard: Billboard) {
  const item = billboard as PricingBillboard;

  const basePrice = toNumber(item.price ?? item.localPrice);

  const lightingPrice =
    item.hasLighting && item.lightingPrice ? toNumber(item.lightingPrice) : 0;

  const taxRatePercent = toNumber(item.taxRatePercent);
  const taxAmount = basePrice * (taxRatePercent / 100);

  return basePrice + lightingPrice + taxAmount;
}

function getDistributedCreativeFile(
  files: File[],
  index: number,
  total: number,
) {
  if (files.length === 0) return null;

  const safeTotal = Math.max(total, 1);
  const fileIndex = Math.min(
    Math.floor((index * files.length) / safeTotal),
    files.length - 1,
  );

  return files[fileIndex] ?? files[0];
}

function toNumber(value: unknown) {
  const numeric = Number(value ?? 0);

  return Number.isFinite(numeric) ? numeric : 0;
}

function formatMoneyAmount(value: number, currency?: string | null) {
  const formatted = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(Number.isFinite(value) ? value : 0);

  return `${formatted} ${currency || ""}`.trim();
}

function formatFileSize(size: number) {
  if (!Number.isFinite(size) || size <= 0) return "0 KB";

  if (size < 1024 * 1024) {
    return `${Math.ceil(size / 1024)} KB`;
  }

  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}
