"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import {
  Controller,
  useForm,
  type UseFormRegisterReturn,
} from "react-hook-form";
import {
  AlertCircle,
  CheckCircle2,
  ImagePlus,
  Loader2,
  MapPin,
  PackagePlus,
  RadioTower,
  RotateCcw,
  Route,
  Ruler,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";

import { SelectField } from "@/components/ui/SelectField";
import type { CreateRoadPackagePayload } from "@/types/road-package";
import type { RouteBillboardPoint, RoutePoint } from "./RoadPackageRoutePicker";
import {
  BILLBOARD_TYPE_OPTIONS,
  DIRECTION_OPTIONS,
  PRICING_UNIT_OPTIONS,
} from "@/constants/billboard-options";
import {
  useCreatePartnerRoadPackageMutation,
  useSubmitPartnerRoadPackageMutation,
} from "@/features/road-packages/partner-road-packages.hooks";
import { useUploadPartnerBillboardMediaMutation } from "@/features/billboards/partner-billboards.hooks";
import { cn } from "@/lib/utils";

const RoadPackageRoutePicker = dynamic(
  () =>
    import("./RoadPackageRoutePicker").then(
      (mod) => mod.RoadPackageRoutePicker,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-[430px] items-center justify-center rounded-[1.75rem] bg-[#071527] text-sm font-black text-white">
        Loading route picker...
      </div>
    ),
  },
);

type RoadPackageFormValues = {
  title: string;
  description: string;

  billboardsCount: string;
  distanceBetweenBoards: string;

  direction: string;

  country: string;
  province: string;
  city: string;

  type: string;

  width: string;
  height: string;

  hasLighting: boolean;
  lightingPrice: string;

  localPrice: string;
  internationalPrice: string;

  localFlexPrice: string;
  internationalFlexPrice: string;
  localStandardAddedValue: string;
  internationalStandardAddedValue: string;

  pricingUnit: string;
  currency: string;
  taxRatePercent: string;

  submitForApproval: boolean;
};

type PartnerRoadPackageFormModalProps = {
  open: boolean;
  onClose: () => void;
};

type CreatedBillboardCandidate = {
  id?: string;
  billboardId?: string;
  billboard_id?: string;
  billboard?: {
    id?: string;
  };
};

type CreatedPackageCandidate = {
  id?: string;
  billboards?: CreatedBillboardCandidate[];
  generatedBillboards?: CreatedBillboardCandidate[];
  createdBillboards?: CreatedBillboardCandidate[];
  packageBillboards?: CreatedBillboardCandidate[];
  roadPackageBillboards?: CreatedBillboardCandidate[];
  items?: CreatedBillboardCandidate[];
  data?: {
    billboards?: CreatedBillboardCandidate[];
    generatedBillboards?: CreatedBillboardCandidate[];
    createdBillboards?: CreatedBillboardCandidate[];
    packageBillboards?: CreatedBillboardCandidate[];
    roadPackageBillboards?: CreatedBillboardCandidate[];
    items?: CreatedBillboardCandidate[];
  };
};

export function PartnerRoadPackageFormModal({
  open,
  onClose,
}: PartnerRoadPackageFormModalProps) {
  const createMutation = useCreatePartnerRoadPackageMutation();
  const submitMutation = useSubmitPartnerRoadPackageMutation();
  const uploadMediaMutation = useUploadPartnerBillboardMediaMutation();

  const [startPoint, setStartPoint] = useState<RoutePoint | null>(null);
  const [endPoint, setEndPoint] = useState<RoutePoint | null>(null);
  const [billboardPoints, setBillboardPoints] = useState<RouteBillboardPoint[]>(
    [],
  );
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [formError, setFormError] = useState("");
  const [uploadProgressText, setUploadProgressText] = useState("");

  const isPending =
    createMutation.isPending ||
    submitMutation.isPending ||
    uploadMediaMutation.isPending;

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<RoadPackageFormValues>({
    defaultValues: getDefaultValues(),
  });

  const selectedType = watch("type");
  const hasLighting = watch("hasLighting");
  const pricingUnit = watch("pricingUnit");
  const billboardsCountValue = watch("billboardsCount");

  const isDigitalType = selectedType === "DIGITAL";
  const isPrintedType = selectedType === "PRINTED";

  const previewBillboardsCount = useMemo(() => {
    const value = Number(billboardsCountValue);

    return Number.isFinite(value) && value > 0 ? value : 0;
  }, [billboardsCountValue]);

  const pricingUnitOptions = useMemo(() => {
    if (selectedType === "AD_CAR") {
      return PRICING_UNIT_OPTIONS.filter((option) => option.value === "HOUR");
    }

    return PRICING_UNIT_OPTIONS.filter((option) => option.value !== "HOUR");
  }, [selectedType]);

  const taxRatePercent = Number(watch("taxRatePercent") || 0);
  const currency = watch("currency") || "USD";

  const localPrice = Number(watch("localPrice") || 0);
  const internationalPrice = Number(watch("internationalPrice") || 0);

  const localFlexPrice = Number(watch("localFlexPrice") || 0);
  const internationalFlexPrice = Number(watch("internationalFlexPrice") || 0);
  const localStandardAddedValue = Number(watch("localStandardAddedValue") || 0);
  const internationalStandardAddedValue = Number(
    watch("internationalStandardAddedValue") || 0,
  );

  const localBasePerBillboard = isPrintedType
    ? localFlexPrice + localStandardAddedValue
    : localPrice;

  const internationalBasePerBillboard = isPrintedType
    ? internationalFlexPrice + internationalStandardAddedValue
    : internationalPrice;

  const localTaxAmount = Math.max(
    (localBasePerBillboard * taxRatePercent) / 100,
    0,
  );

  const internationalTaxAmount = Math.max(
    (internationalBasePerBillboard * taxRatePercent) / 100,
    0,
  );

  const localTotalPerBillboard = localBasePerBillboard + localTaxAmount;

  const internationalTotalPerBillboard =
    internationalBasePerBillboard + internationalTaxAmount;

  const packageLocalTotal = localTotalPerBillboard * previewBillboardsCount;

  const packageInternationalTotal =
    internationalTotalPerBillboard * previewBillboardsCount;

  useEffect(() => {
    if (!open) return;

    setStartPoint(null);
    setEndPoint(null);
    setBillboardPoints([]);
    setSelectedImages([]);
    setFormError("");
    setUploadProgressText("");

    reset(getDefaultValues());
  }, [open, reset]);

  useEffect(() => {
    if (selectedType === "PRINTED") {
      if (!getValues("localFlexPrice")) {
        setValue("localFlexPrice", "100");
      }

      if (!getValues("internationalFlexPrice")) {
        setValue("internationalFlexPrice", "180");
      }

      if (!getValues("localStandardAddedValue")) {
        setValue("localStandardAddedValue", "40");
      }

      if (!getValues("internationalStandardAddedValue")) {
        setValue("internationalStandardAddedValue", "70");
      }

      setValue("localPrice", "");
      setValue("internationalPrice", "");
    } else {
      if (!getValues("localPrice")) {
        setValue("localPrice", "500");
      }

      if (!getValues("internationalPrice")) {
        setValue("internationalPrice", "750");
      }

      setValue("localFlexPrice", "");
      setValue("internationalFlexPrice", "");
      setValue("localStandardAddedValue", "");
      setValue("internationalStandardAddedValue", "");
    }

    if (selectedType === "DIGITAL") {
      setValue("hasLighting", false);
      setValue("lightingPrice", "0");
    }

    if (selectedType === "AD_CAR" && pricingUnit !== "HOUR") {
      setValue("pricingUnit", "HOUR");
    }

    if (selectedType !== "AD_CAR" && pricingUnit === "HOUR") {
      setValue("pricingUnit", "MONTH");
    }
  }, [getValues, pricingUnit, selectedType, setValue]);

  if (!open) return null;

  function handleSafeClose() {
    if (isPending) return;

    onClose();
  }

  function handleImagesChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);

    if (files.length === 0) return;

    setFormError("");

    setSelectedImages((current) => {
      const merged = [...current, ...files];

      return merged.filter((file, index, array) => {
        return (
          index ===
          array.findIndex(
            (item) =>
              item.name === file.name &&
              item.size === file.size &&
              item.lastModified === file.lastModified,
          )
        );
      });
    });

    event.target.value = "";
  }

  function removeSelectedImage(index: number) {
    setSelectedImages((current) =>
      current.filter((_, itemIndex) => itemIndex !== index),
    );
  }

  function handleRouteReset() {
    setStartPoint(null);
    setEndPoint(null);
    setBillboardPoints([]);
  }

  async function uploadImagesToGeneratedBillboards(createdPackage: unknown) {
    if (selectedImages.length === 0) return;

    const billboardIds = extractGeneratedBillboardIds(createdPackage);

    if (billboardIds.length === 0) {
      throw new Error(
        "Road package created, but generated billboard IDs were not returned from the API. Please return generated billboards in the create road package response so images can be uploaded.",
      );
    }

    let uploadedCount = 0;
    const totalUploads = billboardIds.length * selectedImages.length;

    for (const billboardId of billboardIds) {
      for (const [index, file] of selectedImages.entries()) {
        setUploadProgressText(
          `Uploading images ${uploadedCount + 1}/${totalUploads}...`,
        );

        await uploadMediaMutation.mutateAsync({
          billboardId,
          payload: {
            file,
            isMain: index === 0,
            sortOrder: index,
          },
        });

        uploadedCount += 1;
      }
    }

    setUploadProgressText("");
  }

  async function onSubmit(values: RoadPackageFormValues) {
    setFormError("");
    setUploadProgressText("");

    if (!startPoint || !endPoint) {
      setFormError("Please choose route start and end points from the map.");
      return;
    }

    if (billboardPoints.length === 0) {
      setFormError("Please generate billboard points before creating package.");
      return;
    }

    try {
      const safeHasLighting =
        values.type === "DIGITAL" ? false : values.hasLighting;

      const pricingDefaults =
        values.type === "PRINTED"
          ? {
              localFlexPrice: Number(values.localFlexPrice || 0),
              internationalFlexPrice: Number(
                values.internationalFlexPrice || 0,
              ),
              localStandardAddedValue: Number(
                values.localStandardAddedValue || 0,
              ),
              internationalStandardAddedValue: Number(
                values.internationalStandardAddedValue || 0,
              ),
            }
          : {
              localPrice: Number(values.localPrice || 0),
              internationalPrice: Number(values.internationalPrice || 0),
            };

      const billboardDefaults = {
        country: values.country,
        province: values.province,
        city: values.city,

        type: values.type as CreateRoadPackagePayload["billboardDefaults"]["type"],

        width: Number(values.width),
        height: Number(values.height),

        hasLighting: safeHasLighting,
        lightingPrice:
          safeHasLighting && values.lightingPrice
            ? Number(values.lightingPrice)
            : 0,

        ...pricingDefaults,

        pricingUnit:
          values.pricingUnit as CreateRoadPackagePayload["billboardDefaults"]["pricingUnit"],

        currency: values.currency,
        taxRatePercent: Number(values.taxRatePercent || 0),
      };

      const payload: CreateRoadPackagePayload = {
        title: values.title,
        description: values.description,

        startLatitude: startPoint.latitude,
        startLongitude: startPoint.longitude,
        endLatitude: endPoint.latitude,
        endLongitude: endPoint.longitude,

        billboardsCount: Number(values.billboardsCount),
        distanceBetweenBoards: Number(values.distanceBetweenBoards),

        direction: values.direction as CreateRoadPackagePayload["direction"],
        status: "DRAFT",

        billboardPoints: billboardPoints.map((point) => ({
          latitude: point.latitude,
          longitude: point.longitude,
          order: point.order,
        })),

        billboardDefaults,
      };

      const createdPackage = await createMutation.mutateAsync(payload);

      await uploadImagesToGeneratedBillboards(createdPackage);

      if (values.submitForApproval) {
        await submitMutation.mutateAsync(createdPackage.id);
      }

      reset(getDefaultValues());
      setStartPoint(null);
      setEndPoint(null);
      setBillboardPoints([]);
      setSelectedImages([]);
      setUploadProgressText("");
      onClose();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Something went wrong while creating the road package.";

      setFormError(message);
      setUploadProgressText("");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
      <button
        type="button"
        aria-label="Close road package modal"
        onClick={handleSafeClose}
        disabled={isPending}
        className="absolute inset-0 bg-[#071527]/55 backdrop-blur-md disabled:cursor-not-allowed"
      />

      <div className="relative z-10 flex h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-[2rem] border border-white/70 bg-[#F7F8FA]/95 shadow-2xl shadow-[#071527]/25 backdrop-blur-2xl">
        <div className="shrink-0 border-b border-white/70 bg-white/75 px-6 py-5 backdrop-blur-xl">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#122B4E] text-white shadow-lg shadow-[#122B4E]/20">
                <PackagePlus className="h-6 w-6" />
              </div>

              <div className="min-w-0">
                <p className="text-xs font-black uppercase tracking-[0.24em] text-[#F5A623]">
                  Road Billboard Package
                </p>

                <h2 className="mt-1 text-2xl font-black tracking-tight text-[#071527] sm:text-3xl">
                  Create road package
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSafeClose}
              disabled={isPending}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-[#122B4E] shadow-sm transition hover:bg-red-50 hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-60"
              aria-label="Close modal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <form
          id="road-package-form"
          onSubmit={handleSubmit(onSubmit)}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
            <div className="mx-auto max-w-4xl space-y-6">
              {formError && (
                <div className="flex items-start gap-3 rounded-[1.25rem] border border-red-100 bg-red-50 px-4 py-3 text-red-600">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />

                  <div>
                    <p className="text-sm font-black">Action needed</p>
                    <p className="mt-1 text-sm font-semibold leading-6">
                      {formError}
                    </p>
                  </div>
                </div>
              )}

              {uploadProgressText && (
                <div className="flex items-center gap-3 rounded-[1.25rem] border border-[#F5A623]/20 bg-[#F5A623]/10 px-4 py-3 text-[#122B4E]">
                  <Loader2 className="h-5 w-5 animate-spin text-[#F5A623]" />
                  <p className="text-sm font-black">{uploadProgressText}</p>
                </div>
              )}

              <section className="rounded-[1.75rem] border border-white/70 bg-white/80 p-5 shadow-sm">
                <SectionHeader
                  icon={<Sparkles className="h-5 w-5" />}
                  title="Package information"
                  description="Basic information for this road package."
                />

                <div className="mt-5 space-y-4">
                  <InputField
                    label="Package title"
                    placeholder="Airport Road Package"
                    error={errors.title?.message}
                    inputProps={register("title", {
                      required: "Package title is required",
                    })}
                  />

                  <label className="block">
                    <span className="mb-2 block text-sm font-bold text-[#122B4E]">
                      Description
                    </span>

                    <textarea
                      {...register("description")}
                      rows={4}
                      placeholder="Billboards along the airport road..."
                      className="w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-medium outline-none transition focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10"
                    />
                  </label>
                </div>
              </section>

              <section className="rounded-[1.75rem] border border-white/70 bg-white/80 p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <SectionHeader
                    icon={<Route className="h-5 w-5" />}
                    title="Route"
                    description="Search the area, then choose start and end points from the map."
                  />

                  <button
                    type="button"
                    onClick={handleRouteReset}
                    disabled={
                      isPending ||
                      (!startPoint && !endPoint && billboardPoints.length === 0)
                    }
                    className="flex h-10 shrink-0 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 text-xs font-black text-[#122B4E] transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Reset
                  </button>
                </div>

                <div className="mt-5">
                  <RoadPackageRoutePicker
                    startPoint={startPoint}
                    endPoint={endPoint}
                    billboardsCount={previewBillboardsCount}
                    billboardPoints={billboardPoints}
                    onStartPointChange={setStartPoint}
                    onEndPointChange={setEndPoint}
                    onBillboardPointsChange={setBillboardPoints}
                    onRouteReset={handleRouteReset}
                  />
                </div>

                <div className="mt-5 space-y-4">
                  <InputField
                    label="Billboards count"
                    type="number"
                    min="1"
                    error={errors.billboardsCount?.message}
                    inputProps={register("billboardsCount", {
                      required: "Billboards count is required",
                      min: {
                        value: 1,
                        message: "Count must be at least 1",
                      },
                    })}
                  />

                  <Controller
                    control={control}
                    name="direction"
                    render={({ field }) => (
                      <SelectField
                        label="Direction"
                        value={field.value}
                        onChange={field.onChange}
                        options={DIRECTION_OPTIONS}
                      />
                    )}
                  />
                </div>
              </section>

              <section className="rounded-[1.75rem] border border-white/70 bg-white/80 p-5 shadow-sm">
                <SectionHeader
                  icon={<MapPin className="h-5 w-5" />}
                  title="Location"
                  description="These values will be copied to all generated billboards."
                />

                <div className="mt-5 space-y-4">
                  <InputField
                    label="Country"
                    error={errors.country?.message}
                    inputProps={register("country", {
                      required: "Country is required",
                    })}
                  />

                  <InputField
                    label="Governorate"
                    error={errors.province?.message}
                    inputProps={register("province", {
                      required: "Governorate is required",
                    })}
                  />

                  <InputField
                    label="Region"
                    error={errors.city?.message}
                    inputProps={register("city", {
                      required: "Region is required",
                    })}
                  />
                </div>
              </section>

              <section className="rounded-[1.75rem] border border-white/70 bg-white/80 p-5 shadow-sm">
                <SectionHeader
                  icon={<RadioTower className="h-5 w-5" />}
                  title="Billboard defaults"
                  description="Specifications applied to every generated billboard."
                />

                <div className="mt-5 space-y-4">
                  <Controller
                    control={control}
                    name="type"
                    render={({ field }) => (
                      <SelectField
                        label="Billboard type"
                        value={field.value}
                        onChange={field.onChange}
                        options={BILLBOARD_TYPE_OPTIONS}
                      />
                    )}
                  />

                  <InputField
                    label="Width"
                    type="number"
                    min="0"
                    step="any"
                    error={errors.width?.message}
                    inputProps={register("width", {
                      required: "Width is required",
                      validate: (value) =>
                        Number(value) > 0 || "Width must be greater than 0",
                    })}
                  />

                  <InputField
                    label="Height"
                    type="number"
                    min="0"
                    step="any"
                    error={errors.height?.message}
                    inputProps={register("height", {
                      required: "Height is required",
                      validate: (value) =>
                        Number(value) > 0 || "Height must be greater than 0",
                    })}
                  />

                  <label
                    className={cn(
                      "flex min-h-[58px] items-center gap-3 rounded-2xl border p-4 transition",
                      isDigitalType
                        ? "cursor-not-allowed border-slate-200 bg-slate-100 opacity-70"
                        : "border-slate-200 bg-white",
                    )}
                  >
                    <input
                      {...register("hasLighting")}
                      type="checkbox"
                      disabled={isDigitalType}
                      className="h-5 w-5 accent-[#F5A623] disabled:cursor-not-allowed"
                    />

                    <span>
                      <span
                        className={cn(
                          "block text-sm font-black",
                          isDigitalType ? "text-slate-400" : "text-[#122B4E]",
                        )}
                      >
                        Has lighting
                      </span>

                      <span className="mt-0.5 block text-xs font-semibold text-slate-400">
                        {isDigitalType
                          ? "Digital billboards do not use the lighting option."
                          : "Add lighting cost to generated billboards."}
                      </span>
                    </span>
                  </label>

                  <InputField
                    label="Lighting price"
                    type="number"
                    min="0"
                    step="any"
                    disabled={!hasLighting || isDigitalType}
                    error={errors.lightingPrice?.message}
                    inputProps={register("lightingPrice", {
                      validate: (value) => {
                        if (!hasLighting || isDigitalType) return true;

                        const numeric = Number(value);

                        if (!Number.isFinite(numeric) || numeric < 0) {
                          return "Enter a valid lighting price";
                        }

                        return true;
                      },
                    })}
                  />
                </div>
              </section>

              <section className="rounded-[1.75rem] border border-white/70 bg-white/80 p-5 shadow-sm">
                <SectionHeader
                  icon={<Ruler className="h-5 w-5" />}
                  title="Pricing"
                  description={
                    isPrintedType
                      ? "Printed packages use Flex and Standard pricing."
                      : "Set local and international pricing."
                  }
                />

                {isPrintedType ? (
                  <div className="mt-5 space-y-4">
                    <Controller
                      control={control}
                      name="pricingUnit"
                      render={({ field }) => (
                        <SelectField
                          label="Pricing unit"
                          value={field.value}
                          onChange={field.onChange}
                          options={pricingUnitOptions}
                        />
                      )}
                    />

                    <Controller
                      control={control}
                      name="currency"
                      render={({ field }) => (
                        <SelectField
                          label="Currency"
                          value={field.value}
                          onChange={field.onChange}
                          options={currencyOptions}
                        />
                      )}
                    />
                    <InputField
                      label="Local flex price"
                      type="number"
                      min="0"
                      step="any"
                      error={errors.localFlexPrice?.message}
                      inputProps={register("localFlexPrice", {
                        required: "Local flex price is required",
                        validate: validateNonNegativeNumber(
                          "Enter a valid local flex price",
                        ),
                      })}
                    />

                    <InputField
                      label="International flex price"
                      type="number"
                      min="0"
                      step="any"
                      error={errors.internationalFlexPrice?.message}
                      inputProps={register("internationalFlexPrice", {
                        required: "International flex price is required",
                        validate: validateNonNegativeNumber(
                          "Enter a valid international flex price",
                        ),
                      })}
                    />

                    <InputField
                      label="Local reflected added value"
                      type="number"
                      min="0"
                      step="any"
                      error={errors.localStandardAddedValue?.message}
                      inputProps={register("localStandardAddedValue", {
                        required: "Local reflected added value is required",
                        validate: validateNonNegativeNumber(
                          "Enter a valid local reflected added value",
                        ),
                      })}
                    />

                    <InputField
                      label="International reflected value"
                      type="number"
                      min="0"
                      step="any"
                      error={errors.internationalStandardAddedValue?.message}
                      inputProps={register("internationalStandardAddedValue", {
                        required:
                          "International reflected added value is required",
                        validate: validateNonNegativeNumber(
                          "Enter a valid international reflected added value",
                        ),
                      })}
                    />

                    <InputField
                      label="Tax rate %"
                      type="number"
                      min="0"
                      step="any"
                      error={errors.taxRatePercent?.message}
                      inputProps={register("taxRatePercent", {
                        validate: validateOptionalNonNegativeNumber(
                          "Enter a valid tax percentage",
                        ),
                      })}
                    />

                    <PricingSummary>
                      <SummaryRow
                        label="Local Flex / billboard"
                        value={`${formatNumber(localFlexPrice)} ${currency}`}
                      />
                      <SummaryRow
                        label="Local Standard / billboard"
                        value={`${formatNumber(
                          localFlexPrice + localStandardAddedValue,
                        )} ${currency}`}
                      />
                      <SummaryRow
                        label="International Flex / billboard"
                        value={`${formatNumber(
                          internationalFlexPrice,
                        )} ${currency}`}
                      />
                      <SummaryRow
                        label="International Reflected / billboard"
                        value={`${formatNumber(
                          internationalFlexPrice +
                            internationalStandardAddedValue,
                        )} ${currency}`}
                      />
                      <SummaryDivider />
                      <SummaryRow
                        label="Local package total"
                        value={`${formatNumber(packageLocalTotal)} ${currency}`}
                      />
                      <SummaryRow
                        label="International package total"
                        value={`${formatNumber(
                          packageInternationalTotal,
                        )} ${currency}`}
                      />
                    </PricingSummary>
                  </div>
                ) : (
                  <div className="mt-5 space-y-4">
                    <Controller
                      control={control}
                      name="pricingUnit"
                      render={({ field }) => (
                        <SelectField
                          label="Pricing unit"
                          value={field.value}
                          onChange={field.onChange}
                          options={pricingUnitOptions}
                        />
                      )}
                    />

                    <Controller
                      control={control}
                      name="currency"
                      render={({ field }) => (
                        <SelectField
                          label="Currency"
                          value={field.value}
                          onChange={field.onChange}
                          options={currencyOptions}
                        />
                      )}
                    />
                    <InputField
                      label="Local price per billboard"
                      type="number"
                      min="0"
                      step="any"
                      error={errors.localPrice?.message}
                      inputProps={register("localPrice", {
                        required: "Local price is required",
                        validate: validatePositiveNumber(
                          "Enter a valid local price",
                        ),
                      })}
                    />

                    <InputField
                      label="International price per billboard"
                      type="number"
                      min="0"
                      step="any"
                      error={errors.internationalPrice?.message}
                      inputProps={register("internationalPrice", {
                        required: "International price is required",
                        validate: validatePositiveNumber(
                          "Enter a valid international price",
                        ),
                      })}
                    />

                    <InputField
                      label="Tax rate %"
                      type="number"
                      min="0"
                      step="any"
                      error={errors.taxRatePercent?.message}
                      inputProps={register("taxRatePercent", {
                        validate: validateOptionalNonNegativeNumber(
                          "Enter a valid tax percentage",
                        ),
                      })}
                    />

                    <PricingSummary>
                      <SummaryRow
                        label="Local / billboard"
                        value={`${formatNumber(
                          localTotalPerBillboard,
                        )} ${currency}`}
                      />
                      <SummaryRow
                        label="International / billboard"
                        value={`${formatNumber(
                          internationalTotalPerBillboard,
                        )} ${currency}`}
                      />
                      <SummaryDivider />
                      <SummaryRow
                        label="Local package total"
                        value={`${formatNumber(packageLocalTotal)} ${currency}`}
                      />
                      <SummaryRow
                        label="International package total"
                        value={`${formatNumber(
                          packageInternationalTotal,
                        )} ${currency}`}
                      />
                    </PricingSummary>
                  </div>
                )}
              </section>

              <section className="rounded-[1.75rem] border border-white/70 bg-white/80 p-5 shadow-sm">
                <SectionHeader
                  icon={<ImagePlus className="h-5 w-5" />}
                  title="Package images"
                  description="Selected images will be uploaded to every generated billboard."
                />

                <label className="mt-5 flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-[1.5rem] border border-dashed border-[#F5A623]/60 bg-[#F5A623]/10 p-5 text-center transition hover:bg-[#F5A623]/15">
                  <ImagePlus className="h-9 w-9 text-[#122B4E]" />

                  <p className="mt-3 text-sm font-black text-[#071527]">
                    Choose images
                  </p>

                  <p className="mt-1 text-xs font-semibold leading-5 text-slate-500">
                    JPG, PNG, WEBP. First image will be the main image.
                  </p>

                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImagesChange}
                    className="hidden"
                  />
                </label>

                {selectedImages.length > 0 ? (
                  <div className="mt-4 space-y-2">
                    <div className="flex items-center gap-2 rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-emerald-700">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <p className="text-xs font-black">
                        {selectedImages.length} image
                        {selectedImages.length === 1 ? "" : "s"} selected
                      </p>
                    </div>

                    {selectedImages.map((file, index) => (
                      <div
                        key={`${file.name}-${file.size}-${file.lastModified}`}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white p-3 shadow-sm"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-black text-[#071527]">
                            {file.name}
                          </p>

                          <p className="mt-1 text-xs font-bold text-slate-400">
                            {(file.size / 1024 / 1024).toFixed(2)} MB
                            {index === 0 ? " · Main image" : ""}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeSelectedImage(index)}
                          disabled={isPending}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-500 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                          aria-label="Remove image"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : null}
              </section>

              <section className="rounded-[1.75rem] border border-white/70 bg-white/80 p-5 shadow-sm">
                <label className="flex items-start gap-3 rounded-2xl border border-[#F5A623]/30 bg-[#F5A623]/10 p-4">
                  <input
                    {...register("submitForApproval")}
                    type="checkbox"
                    className="mt-0.5 h-5 w-5 accent-[#F5A623]"
                  />

                  <span>
                    <span className="block text-sm font-black text-[#122B4E]">
                      Submit package for approval immediately
                    </span>

                    <span className="mt-1 block text-xs font-semibold leading-5 text-slate-500">
                      Leave unchecked if you want to keep it as draft.
                    </span>
                  </span>
                </label>
              </section>
            </div>
          </div>

          <div className="shrink-0 border-t border-white/70 bg-white/80 px-6 py-4 backdrop-blur-xl">
            <div className="mx-auto flex max-w-4xl flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
              <button
                type="button"
                onClick={handleSafeClose}
                disabled={isPending}
                className="rounded-2xl bg-white px-5 py-3.5 text-sm font-black text-[#122B4E] shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isPending || !startPoint || !endPoint}
                className="flex items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-6 py-3.5 text-sm font-black text-white shadow-xl shadow-[#122B4E]/20 transition hover:-translate-y-0.5 hover:bg-[#0d213d] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}

                {!startPoint || !endPoint
                  ? "Choose route points first"
                  : selectedImages.length > 0
                    ? "Add package and upload images"
                    : "Add road package"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

function getDefaultValues(): RoadPackageFormValues {
  return {
    title: "",
    description: "",

    billboardsCount: "10",
    distanceBetweenBoards: "500",

    direction: "GOING",

    country: "Syria",
    province: "Damascus",
    city: "Damascus",

    type: "PRINTED",

    width: "4",
    height: "3",

    hasLighting: false,
    lightingPrice: "0",

    localPrice: "",
    internationalPrice: "",

    localFlexPrice: "100",
    internationalFlexPrice: "180",
    localStandardAddedValue: "40",
    internationalStandardAddedValue: "70",

    pricingUnit: "MONTH",
    currency: "USD",
    taxRatePercent: "0",

    submitForApproval: false,
  };
}

function extractGeneratedBillboardIds(createdPackage: unknown) {
  const packageData = createdPackage as CreatedPackageCandidate;

  const candidates =
    packageData.billboards ??
    packageData.generatedBillboards ??
    packageData.createdBillboards ??
    packageData.packageBillboards ??
    packageData.roadPackageBillboards ??
    packageData.items ??
    packageData.data?.billboards ??
    packageData.data?.generatedBillboards ??
    packageData.data?.createdBillboards ??
    packageData.data?.packageBillboards ??
    packageData.data?.roadPackageBillboards ??
    packageData.data?.items ??
    [];

  const ids = candidates
    .map(
      (item) =>
        item.id ?? item.billboardId ?? item.billboard_id ?? item.billboard?.id,
    )
    .filter((id): id is string => Boolean(id));

  return Array.from(new Set(ids));
}

const currencyOptions = [
  {
    label: "USD",
    value: "USD",
    description: "US Dollar",
  },
  {
    label: "SYP",
    value: "SYP",
    description: "Syrian Pound",
  },
];

function validateNonNegativeNumber(message: string) {
  return (value: string) => {
    const numeric = Number(value);

    if (!Number.isFinite(numeric) || numeric < 0) {
      return message;
    }

    return true;
  };
}

function validateOptionalNonNegativeNumber(message: string) {
  return (value: string) => {
    if (!value) return true;

    const numeric = Number(value);

    if (!Number.isFinite(numeric) || numeric < 0) {
      return message;
    }

    return true;
  };
}

function validatePositiveNumber(message: string) {
  return (value: string) => {
    const numeric = Number(value);

    if (!Number.isFinite(numeric) || numeric <= 0) {
      return message;
    }

    return true;
  };
}

function SectionHeader({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#122B4E] text-white">
        {icon}
      </div>

      <div className="min-w-0">
        <h3 className="font-black text-[#071527]">{title}</h3>
        <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p>
      </div>
    </div>
  );
}

function InputField({
  label,
  error,
  type = "text",
  step,
  min,
  placeholder,
  disabled = false,
  inputProps,
}: {
  label: string;
  error?: string;
  type?: string;
  step?: string;
  min?: string;
  placeholder?: string;
  disabled?: boolean;
  inputProps: UseFormRegisterReturn;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-bold text-[#122B4E]">
        {label}
      </span>

      <input
        {...inputProps}
        type={type}
        step={step}
        min={min}
        placeholder={placeholder}
        disabled={disabled}
        className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-medium outline-none transition focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
      />

      {error && (
        <p className="mt-2 text-xs font-medium text-red-500">{error}</p>
      )}
    </label>
  );
}

function PricingSummary({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
      <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#7B8EA8]">
        Package pricing summary
      </p>

      <div className="mt-3 space-y-2 text-sm font-black text-[#122B4E]">
        {children}
      </div>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-slate-500">{label}</span>
      <span className="text-right text-[#071527]">{value}</span>
    </div>
  );
}

function SummaryDivider() {
  return <div className="my-3 h-px bg-slate-100" />;
}

function formatNumber(value: number) {
  if (!Number.isFinite(value)) return "0";

  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(value);
}
