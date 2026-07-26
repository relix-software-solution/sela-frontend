"use client";

import {
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type ReactNode,
} from "react";
import {
  AlertCircle,
  CheckCircle2,
  ImagePlus,
  Loader2,
  MapPin,
  RadioTower,
  Sparkles,
  Star,
  Trash2,
  X,
} from "lucide-react";
import {
  Controller,
  useForm,
  type UseFormRegister,
  type UseFormRegisterReturn,
} from "react-hook-form";

import { SelectField } from "@/components/ui/SelectField";
import { cn } from "@/lib/utils";
import {
  BILLBOARD_TYPE_OPTIONS,
  DIRECTION_OPTIONS,
  getPricingUnitOptionsForType,
  isAdCarBillboard,
  isPrintedBillboard,
} from "@/constants/billboard-options";
import type { Billboard, CreateBillboardPayload } from "@/types/billboard";
import {
  useCreatePartnerBillboardMutation,
  useDeletePartnerBillboardMediaMutation,
  usePartnerBillboardMediaQuery,
  useSubmitPartnerBillboardMutation,
  useUpdatePartnerBillboardMediaMutation,
  useUpdatePartnerBillboardMutation,
  useUploadPartnerBillboardMediaMutation,
} from "../partner-billboards.hooks";

type BillboardFormValues = {
  title: string;
  country: string;
  province: string;
  city: string;
  latitude: string;
  longitude: string;

  type: string;
  direction: string;
  printedSubtype: string;

  width: string;
  height: string;
  description: string;

  hasLighting: boolean;
  lightingPrice: string;

  localPrice: string;
  internationalPrice: string;

  localFlexPrice: string;
  internationalFlexPrice: string;
  localStandardAddedValue: string;
  internationalStandardAddedValue: string;

  displayDurationSeconds: string;

  pricingUnit: string;
  currency: string;
  taxRatePercent: string;

  submitForApproval: boolean;
};

type PartnerBillboardFormModalProps = {
  open: boolean;
  onClose: () => void;
  billboard?: Billboard | null;
  initialCoordinates?: {
    latitude: number;
    longitude: number;
  } | null;
};

type BillboardWithSnakeCaseFields = Billboard & {
  printed_subtype?: string | null;
  local_flex_price?: number | null;
  international_flex_price?: number | null;
  local_standard_added_value?: number | null;
  international_standard_added_value?: number | null;
};

const currencyOptions = [
  {
    label: "US Dollar",
    value: "USD",
    description: "USD pricing",
  },
  {
    label: "Syrian Pound",
    value: "SYP",
    description: "SYP pricing",
  },
];

const printedSubtypeOptions = [
  {
    label: "Flex",
    value: "FLEX",
    description: "Printed flex billboard",
  },
  {
    label: "Reflected",
    value: "STANDARD",
    description: "Printed reflected billboard",
  },
];

export function PartnerBillboardFormModal({
  open,
  onClose,
  billboard,
  initialCoordinates,
}: PartnerBillboardFormModalProps) {
  const isEdit = Boolean(billboard);

  const createMutation = useCreatePartnerBillboardMutation();
  const updateMutation = useUpdatePartnerBillboardMutation();
  const uploadMediaMutation = useUploadPartnerBillboardMediaMutation();
  const submitMutation = useSubmitPartnerBillboardMutation();

  const mediaQuery = usePartnerBillboardMediaQuery(billboard?.id ?? "");
  const updateMediaMutation = useUpdatePartnerBillboardMediaMutation();
  const deleteMediaMutation = useDeletePartnerBillboardMediaMutation();

  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [formError, setFormError] = useState("");
  const [uploadProgressText, setUploadProgressText] = useState("");

  const existingImages = isEdit
    ? (mediaQuery.data ?? billboard?.media ?? [])
    : [];

  const isPending =
    createMutation.isPending ||
    updateMutation.isPending ||
    uploadMediaMutation.isPending ||
    submitMutation.isPending ||
    updateMediaMutation.isPending ||
    deleteMediaMutation.isPending;

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<BillboardFormValues>({
    defaultValues: getDefaultValues({
      billboard: null,
      initialCoordinates,
    }),
  });

  const selectedType = watch("type");
  const selectedPricingUnit = watch("pricingUnit");
  const hasLighting = watch("hasLighting");

  const isPrintedType = isPrintedBillboard(selectedType);
  const isAdCar = isAdCarBillboard(selectedType);
  const isDigitalType = selectedType === "DIGITAL";

  const pricingUnitOptions = useMemo(() => {
    return getPricingUnitOptionsForType(selectedType);
  }, [selectedType]);

  const currency = watch("currency") || "USD";
  const taxRatePercent = Number(watch("taxRatePercent") || 0);

  const localPrice = Number(watch("localPrice") || 0);
  const internationalPrice = Number(watch("internationalPrice") || 0);

  const localFlexPrice = Number(watch("localFlexPrice") || 0);
  const internationalFlexPrice = Number(watch("internationalFlexPrice") || 0);
  const localReflectedPrice = Number(watch("localStandardAddedValue") || 0);
  const internationalReflectedPrice = Number(
    watch("internationalStandardAddedValue") || 0,
  );

  const localBaseAmount = isPrintedType ? localReflectedPrice : localPrice;

  const internationalBaseAmount = isPrintedType
    ? internationalReflectedPrice
    : internationalPrice;

  const localFlexTotal =
    localFlexPrice + Math.max((localFlexPrice * taxRatePercent) / 100, 0);

  const internationalFlexTotal =
    internationalFlexPrice +
    Math.max((internationalFlexPrice * taxRatePercent) / 100, 0);

  const localReflectedTotal =
    localReflectedPrice +
    Math.max((localReflectedPrice * taxRatePercent) / 100, 0);

  const internationalReflectedTotal =
    internationalReflectedPrice +
    Math.max((internationalReflectedPrice * taxRatePercent) / 100, 0);

  const localTaxAmount = Math.max((localBaseAmount * taxRatePercent) / 100, 0);
  const internationalTaxAmount = Math.max(
    (internationalBaseAmount * taxRatePercent) / 100,
    0,
  );

  const localTotal = localBaseAmount + localTaxAmount;
  const internationalTotal = internationalBaseAmount + internationalTaxAmount;

  useEffect(() => {
    if (!selectedType) return;

    if (isPrintedType) {
      setValue("localPrice", "");
      setValue("internationalPrice", "");
      setValue("displayDurationSeconds", "");
    } else {
      if (!getValues("localPrice")) {
        setValue("localPrice", "1200");
      }

      if (!getValues("internationalPrice")) {
        setValue("internationalPrice", "1800");
      }

      setValue("printedSubtype", "FLEX");
      setValue("localFlexPrice", "");
      setValue("internationalFlexPrice", "");
      setValue("localStandardAddedValue", "");
      setValue("internationalStandardAddedValue", "");
    }

    if (isDigitalType) {
      setValue("hasLighting", false);
      setValue("lightingPrice", "");

      if (!getValues("displayDurationSeconds")) {
        setValue("displayDurationSeconds", "10");
      }
    } else {
      setValue("displayDurationSeconds", "");
    }

    const allowedPricingUnits = pricingUnitOptions.map(
      (option) => option.value,
    );

    if (
      allowedPricingUnits.length > 0 &&
      !allowedPricingUnits.includes(selectedPricingUnit)
    ) {
      setValue("pricingUnit", allowedPricingUnits[0]);
    }
  }, [
    getValues,
    isDigitalType,
    isPrintedType,
    pricingUnitOptions,
    selectedPricingUnit,
    selectedType,
    setValue,
  ]);

  useEffect(() => {
    if (!open) return;

    setSelectedImages([]);
    setFormError("");
    setUploadProgressText("");

    reset(
      getDefaultValues({
        billboard: billboard ?? null,
        initialCoordinates,
      }),
    );
  }, [billboard, initialCoordinates, open, reset]);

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

  async function uploadSelectedImages(billboardId: string) {
    if (selectedImages.length === 0) return;

    for (const [index, file] of selectedImages.entries()) {
      setUploadProgressText(
        `Uploading image ${index + 1}/${selectedImages.length}...`,
      );

      await uploadMediaMutation.mutateAsync({
        billboardId,
        payload: {
          file,
          isMain: existingImages.length === 0 && index === 0,
          sortOrder: existingImages.length + index,
        },
      });
    }

    setUploadProgressText("");
  }

  async function handleDeleteExistingImage(mediaId: string) {
    if (!billboard) return;

    const confirmed = window.confirm("Delete this image?");

    if (!confirmed) return;

    setFormError("");

    try {
      await deleteMediaMutation.mutateAsync({
        billboardId: billboard.id,
        mediaId,
      });
    } catch (error) {
      setFormError(getErrorMessage(error, "Failed to delete image."));
    }
  }

  async function handleSetExistingImageAsMain(mediaId: string) {
    if (!billboard) return;

    setFormError("");

    try {
      await updateMediaMutation.mutateAsync({
        billboardId: billboard.id,
        mediaId,
        payload: {
          isMain: true,
          sortOrder: 0,
        },
      });
    } catch (error) {
      setFormError(getErrorMessage(error, "Failed to update main image."));
    }
  }

  async function onSubmit(values: BillboardFormValues) {
    setFormError("");
    setUploadProgressText("");

    try {
      const wantsSubmitForApproval = values.submitForApproval;

      const allowedPricingUnits = getPricingUnitOptionsForType(values.type).map(
        (option) => option.value,
      );

      const safePricingUnit = allowedPricingUnits.includes(values.pricingUnit)
        ? values.pricingUnit
        : allowedPricingUnits[0] || "MONTH";

      const safeHasLighting =
        values.type === "DIGITAL" ? false : values.hasLighting;

      const commonPayload = {
        title: values.title,
        country: values.country,
        province: values.province,
        city: values.city,
        latitude: Number(values.latitude),
        longitude: Number(values.longitude),

        type: values.type as CreateBillboardPayload["type"],
        direction: (values.direction ||
          "UNKNOWN") as CreateBillboardPayload["direction"],

        width: values.width ? Number(values.width) : undefined,
        height: values.height ? Number(values.height) : undefined,

        description: values.description,
        hasLighting: safeHasLighting,
        lightingPrice:
          safeHasLighting && values.lightingPrice
            ? Number(values.lightingPrice)
            : null,

        pricingUnit: safePricingUnit as CreateBillboardPayload["pricingUnit"],
        currency: values.currency,
        taxRatePercent: values.taxRatePercent
          ? Number(values.taxRatePercent)
          : 0,
      };

      const pricingPayload = isPrintedBillboard(values.type)
        ? (() => {
            const localFlex = Number(values.localFlexPrice || 0);
            const internationalFlex = Number(
              values.internationalFlexPrice || 0,
            );

            const localReflected = Number(values.localStandardAddedValue || 0);
            const internationalReflected = Number(
              values.internationalStandardAddedValue || 0,
            );

            return {
              // مهم حتى القائمة ما تعرض —
              price: localFlex,
              localPrice: localFlex,
              internationalPrice: internationalFlex,

              // أسعار الـ Flex
              localFlexPrice: localFlex,
              internationalFlexPrice: internationalFlex,

              // الـ backend عندك اسمه AddedValue
              // لذلك نحول السعر النهائي إلى فرق بين Reflected و Flex
              localStandardAddedValue: Math.max(localReflected - localFlex, 0),
              internationalStandardAddedValue: Math.max(
                internationalReflected - internationalFlex,
                0,
              ),
            };
          })()
        : {
            price: Number(values.localPrice || 0),
            localPrice: Number(values.localPrice || 0),
            internationalPrice: Number(values.internationalPrice || 0),
          };

      const digitalOnlyPayload =
        values.type === "DIGITAL" && values.displayDurationSeconds
          ? {
              displayDurationSeconds: Number(values.displayDurationSeconds),
            }
          : {};

      const basePayload = {
        ...commonPayload,
        ...pricingPayload,
        ...digitalOnlyPayload,
      } as CreateBillboardPayload;

      if (isEdit && billboard) {
        await updateMutation.mutateAsync({
          billboardId: billboard.id,
          payload: basePayload,
        });

        await uploadSelectedImages(billboard.id);

        setSelectedImages([]);
        setUploadProgressText("");
        onClose();
        return;
      }

      const createPayload = {
        ...basePayload,
        submitForApproval:
          selectedImages.length === 0 ? wantsSubmitForApproval : false,
      } as CreateBillboardPayload;

      const createdBillboard = await createMutation.mutateAsync(createPayload);

      await uploadSelectedImages(createdBillboard.id);

      if (wantsSubmitForApproval) {
        await submitMutation.mutateAsync(createdBillboard.id);
      }

      setSelectedImages([]);
      setUploadProgressText("");
      onClose();
    } catch (error) {
      setUploadProgressText("");
      setFormError(
        getErrorMessage(error, "Something went wrong while saving billboard."),
      );
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
      <button
        type="button"
        aria-label="Close modal"
        onClick={handleSafeClose}
        disabled={isPending}
        className="absolute inset-0 bg-[#071527]/55 backdrop-blur-md disabled:cursor-not-allowed"
      />

      <div className="relative z-10 flex h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-[2rem] border border-white/70 bg-[#F7F8FA]/95 shadow-2xl shadow-[#071527]/25 backdrop-blur-2xl">
        <div className="shrink-0 border-b border-white/70 bg-white/75 px-6 py-5 backdrop-blur-xl">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#122B4E] text-white shadow-lg shadow-[#122B4E]/20">
                <RadioTower className="h-6 w-6" />
              </div>

              <div className="min-w-0">
                <p className="text-xs font-black uppercase tracking-[0.24em] text-[#F5A623]">
                  {isEdit ? "Edit Billboard" : "New Billboard"}
                </p>

                <h2 className="mt-1 text-2xl font-black tracking-tight text-[#071527] sm:text-3xl">
                  {isEdit
                    ? "Update billboard listing"
                    : "Create billboard listing"}
                </h2>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                  Manage location, specifications, pricing, and images in one
                  organized workflow.
                </p>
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
          id="partner-billboard-form"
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
                  title="Basic information"
                  description="Public title and description for this billboard."
                />

                <div className="mt-5 space-y-4">
                  <InputField
                    label="Title"
                    placeholder="Main highway LED screen"
                    error={errors.title?.message}
                    inputProps={register("title", {
                      required: "Title is required",
                    })}
                  />

                  <label className="block">
                    <span className="mb-2 block text-sm font-bold text-[#122B4E]">
                      Description
                    </span>

                    <textarea
                      {...register("description")}
                      rows={4}
                      className="w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-medium outline-none transition focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10"
                      placeholder="High-visibility location"
                    />
                  </label>
                </div>
              </section>

              <section className="rounded-[1.75rem] border border-white/70 bg-white/80 p-5 shadow-sm">
                <SectionHeader
                  icon={<MapPin className="h-5 w-5" />}
                  title="Location"
                  description="Coordinates can be filled automatically when creating from the map."
                />

                <div className="mt-5 grid gap-4 md:grid-cols-3">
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

                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <InputField
                    label="Latitude"
                    type="number"
                    step="any"
                    error={errors.latitude?.message}
                    inputProps={register("latitude", {
                      required: "Latitude is required",
                      validate: validateCoordinate("Enter a valid latitude"),
                    })}
                  />

                  <InputField
                    label="Longitude"
                    type="number"
                    step="any"
                    error={errors.longitude?.message}
                    inputProps={register("longitude", {
                      required: "Longitude is required",
                      validate: validateCoordinate("Enter a valid longitude"),
                    })}
                  />
                </div>
              </section>

              <section className="rounded-[1.75rem] border border-white/70 bg-white/80 p-5 shadow-sm">
                <SectionHeader
                  icon={<RadioTower className="h-5 w-5" />}
                  title="Billboard specifications"
                  description="Type, direction, size, lighting, and digital duration."
                />

                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  <Controller
                    control={control}
                    name="type"
                    render={({ field }) => (
                      <SelectField
                        label="Ad type"
                        value={field.value}
                        onChange={field.onChange}
                        options={BILLBOARD_TYPE_OPTIONS}
                      />
                    )}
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

                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <InputField
                    label="Width"
                    type="number"
                    min="0"
                    step="any"
                    placeholder="12"
                    error={errors.width?.message}
                    inputProps={register("width", {
                      required: "Width is required",
                      validate: validatePositiveNumber(
                        "Width must be greater than 0",
                      ),
                    })}
                  />

                  <InputField
                    label="Height"
                    type="number"
                    min="0"
                    step="any"
                    placeholder="6"
                    error={errors.height?.message}
                    inputProps={register("height", {
                      required: "Height is required",
                      validate: validatePositiveNumber(
                        "Height must be greater than 0",
                      ),
                    })}
                  />
                </div>

                {isDigitalType && (
                  <div className="mt-4">
                    <InputField
                      label="Display duration seconds"
                      type="number"
                      min="1"
                      step="1"
                      placeholder="10"
                      error={errors.displayDurationSeconds?.message}
                      inputProps={register("displayDurationSeconds", {
                        required:
                          "Display duration is required for digital billboards",
                        validate: validatePositiveNumber(
                          "Display duration must be greater than 0",
                        ),
                      })}
                    />
                  </div>
                )}

                <div className="mt-4 grid gap-4 md:grid-cols-2">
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
                          : "Add lighting cost to this billboard."}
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
                  icon={<Sparkles className="h-5 w-5" />}
                  title="Pricing"
                  description={
                    isPrintedType
                      ? "Printed billboards support Flex and Reflected pricing."
                      : "Set prices for local and international customers."
                  }
                />

                {isPrintedType ? (
                  <div className="mt-5 space-y-4">
                    <CommonPricingFields
                      control={control}
                      pricingUnitOptions={pricingUnitOptions}
                      register={register}
                      taxError={errors.taxRatePercent?.message}
                    />
                    <div className="grid gap-4 md:grid-cols-2">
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
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      <InputField
                        label="Local reflected price"
                        type="number"
                        min="0"
                        step="any"
                        error={errors.localStandardAddedValue?.message}
                        inputProps={register("localStandardAddedValue", {
                          required: "Local reflected price is required",
                          validate: (value) => {
                            const reflected = Number(value);
                            const flex = Number(
                              getValues("localFlexPrice") || 0,
                            );

                            if (!Number.isFinite(reflected) || reflected < 0) {
                              return "Enter a valid local reflected price";
                            }

                            if (reflected < flex) {
                              return "Reflected price must be greater than or equal to flex price";
                            }

                            return true;
                          },
                        })}
                      />

                      <InputField
                        label="International reflected price"
                        type="number"
                        min="0"
                        step="any"
                        error={errors.internationalStandardAddedValue?.message}
                        inputProps={register(
                          "internationalStandardAddedValue",
                          {
                            required:
                              "International reflected price is required",
                            validate: (value) => {
                              const reflected = Number(value);
                              const flex = Number(
                                getValues("internationalFlexPrice") || 0,
                              );

                              if (
                                !Number.isFinite(reflected) ||
                                reflected < 0
                              ) {
                                return "Enter a valid international reflected price";
                              }

                              if (reflected < flex) {
                                return "Reflected price must be greater than or equal to flex price";
                              }

                              return true;
                            },
                          },
                        )}
                      />
                    </div>

                    <PricingSummary>
                      <SummaryRow
                        label="Local Flex"
                        value={`${formatNumber(localFlexTotal)} ${currency}`}
                      />

                      <SummaryRow
                        label="Local Reflected"
                        value={`${formatNumber(localReflectedTotal)} ${currency}`}
                        strong
                      />

                      <SummaryDivider />

                      <SummaryRow
                        label="International Flex"
                        value={`${formatNumber(internationalFlexTotal)} ${currency}`}
                      />

                      <SummaryRow
                        label="International Reflected"
                        value={`${formatNumber(internationalReflectedTotal)} ${currency}`}
                        strong
                      />
                    </PricingSummary>
                  </div>
                ) : (
                  <div className="mt-5 space-y-4">
                    <CommonPricingFields
                      control={control}
                      pricingUnitOptions={pricingUnitOptions}
                      register={register}
                      taxError={errors.taxRatePercent?.message}
                    />
                    <div className="grid gap-4 md:grid-cols-2">
                      <InputField
                        label="Local price"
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
                        label="International price"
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
                    </div>

                    <PricingSummary>
                      <SummaryRow
                        label="Local total"
                        value={`${formatNumber(localTotal)} ${currency}`}
                        strong
                      />
                      <SummaryRow
                        label="International total"
                        value={`${formatNumber(internationalTotal)} ${currency}`}
                        strong
                      />
                    </PricingSummary>
                  </div>
                )}

                {isAdCar && (
                  <div className="mt-4 rounded-2xl border border-[#F5A623]/30 bg-[#F5A623]/10 p-4">
                    <p className="text-sm font-black text-[#122B4E]">
                      Hourly pricing enabled
                    </p>

                    <p className="mt-1 text-sm leading-6 text-slate-600">
                      Pricing by hour is available for Ad Car billboards.
                    </p>
                  </div>
                )}

                {!isEdit && (
                  <label className="mt-4 flex items-start gap-3 rounded-2xl border border-[#F5A623]/30 bg-[#F5A623]/10 p-4">
                    <input
                      {...register("submitForApproval")}
                      type="checkbox"
                      className="mt-0.5 h-5 w-5 accent-[#F5A623]"
                    />

                    <span>
                      <span className="block text-sm font-black text-[#122B4E]">
                        Submit for approval immediately
                      </span>

                      <span className="mt-1 block text-xs font-semibold leading-5 text-slate-500">
                        Leave unchecked if you want to keep it as draft.
                      </span>
                    </span>
                  </label>
                )}
              </section>

              <section className="rounded-[1.75rem] border border-white/70 bg-white/80 p-5 shadow-sm">
                <SectionHeader
                  icon={<ImagePlus className="h-5 w-5" />}
                  title="Billboard images"
                  description="Upload billboard images. The first selected image becomes the main image when there are no existing images."
                />

                <label className="mt-5 flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-[1.5rem] border border-dashed border-[#F5A623]/60 bg-[#F5A623]/10 p-5 text-center transition hover:bg-[#F5A623]/15">
                  <ImagePlus className="h-9 w-9 text-[#122B4E]" />

                  <p className="mt-3 text-sm font-black text-[#071527]">
                    Choose images
                  </p>

                  <p className="mt-1 text-xs font-semibold leading-5 text-slate-500">
                    PNG, JPG, WEBP. Multiple images supported.
                  </p>

                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImagesChange}
                    className="hidden"
                  />
                </label>

                {isEdit && (
                  <div className="mt-5">
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <h4 className="text-sm font-black text-[#071527]">
                        Uploaded images
                      </h4>

                      {mediaQuery.isLoading && (
                        <Loader2 className="h-4 w-4 animate-spin text-[#F5A623]" />
                      )}
                    </div>

                    {mediaQuery.isLoading ? (
                      <div className="flex min-h-28 items-center justify-center rounded-2xl bg-white/70">
                        <Loader2 className="h-5 w-5 animate-spin text-[#F5A623]" />
                      </div>
                    ) : existingImages.length > 0 ? (
                      <div className="grid gap-3 md:grid-cols-2">
                        {existingImages.map((image) => (
                          <div
                            key={image.id}
                            className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm"
                          >
                            <div className="relative h-40 overflow-hidden bg-slate-100">
                              <img
                                src={image.url}
                                alt=""
                                className="h-full w-full object-cover"
                              />

                              {image.isMain && (
                                <span className="absolute left-3 top-3 rounded-full bg-[#F5A623] px-3 py-1 text-[11px] font-black text-[#071527] shadow-lg">
                                  Main
                                </span>
                              )}
                            </div>

                            <div className="grid grid-cols-2 gap-2 p-3">
                              <button
                                type="button"
                                onClick={() =>
                                  handleSetExistingImageAsMain(image.id)
                                }
                                disabled={
                                  image.isMain ||
                                  updateMediaMutation.isPending ||
                                  isPending
                                }
                                className="flex items-center justify-center gap-1.5 rounded-xl bg-[#F5A623]/15 px-3 py-2 text-xs font-black text-[#122B4E] transition hover:bg-[#F5A623]/25 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {updateMediaMutation.isPending ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Star className="h-3.5 w-3.5" />
                                )}
                                Main
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  handleDeleteExistingImage(image.id)
                                }
                                disabled={
                                  deleteMediaMutation.isPending || isPending
                                }
                                className="flex items-center justify-center gap-1.5 rounded-xl bg-red-50 px-3 py-2 text-xs font-black text-red-500 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {deleteMediaMutation.isPending ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="h-3.5 w-3.5" />
                                )}
                                Delete
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <EmptyImagesMessage
                        title="No uploaded images yet"
                        description="Choose new images and save changes to upload them."
                      />
                    )}
                  </div>
                )}

                {selectedImages.length > 0 ? (
                  <div className="mt-5">
                    <div className="mb-3 flex items-center gap-2 rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-emerald-700">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <p className="text-xs font-black">
                        {selectedImages.length} new image
                        {selectedImages.length === 1 ? "" : "s"} selected
                      </p>
                    </div>

                    <div className="space-y-3">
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
                              {index === 0 && existingImages.length === 0
                                ? " · Main image"
                                : ""}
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
                  </div>
                ) : !isEdit ? (
                  <EmptyImagesMessage
                    title="No images selected"
                    description="You can create the billboard without images, or upload images now."
                  />
                ) : (
                  <EmptyImagesMessage
                    title="No new images selected"
                    description="Existing images can be managed above."
                  />
                )}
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
                disabled={isPending}
                className="flex items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-6 py-3.5 text-sm font-black text-white shadow-xl shadow-[#122B4E]/20 transition hover:-translate-y-0.5 hover:bg-[#0d213d] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}

                {isEdit
                  ? selectedImages.length > 0
                    ? "Save changes & upload images"
                    : "Save changes"
                  : selectedImages.length > 0
                    ? "Create billboard & upload images"
                    : "Create billboard"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

function getDefaultValues({
  billboard,
  initialCoordinates,
}: {
  billboard: Billboard | null;
  initialCoordinates?: {
    latitude: number;
    longitude: number;
  } | null;
}): BillboardFormValues {
  if (!billboard) {
    return {
      title: "",
      country: "Syria",
      province: "Damascus",
      city: "Damascus",
      latitude: String(initialCoordinates?.latitude ?? "33.5138"),
      longitude: String(initialCoordinates?.longitude ?? "36.2765"),

      printedSubtype: "FLEX",

      type: "DIGITAL",
      direction: "UNKNOWN",

      width: "",
      height: "",
      description: "",

      hasLighting: false,
      lightingPrice: "",

      localPrice: "1200",
      internationalPrice: "1800",

      localFlexPrice: "",
      internationalFlexPrice: "",
      localStandardAddedValue: "",
      internationalStandardAddedValue: "",

      displayDurationSeconds: "10",

      pricingUnit: "MONTH",
      currency: "USD",
      taxRatePercent: "0",

      submitForApproval: false,
    };
  }

  const source = billboard as BillboardWithSnakeCaseFields;
  const billboardType = billboard.type ?? "DIGITAL";
  const billboardIsDigital = billboardType === "DIGITAL";
  const billboardIsPrinted = isPrintedBillboard(billboardType);

  const unitOptions = getPricingUnitOptionsForType(billboardType);
  const allowedUnits = unitOptions.map((option) => option.value);
  const currentPricingUnit = billboard.pricingUnit ?? "MONTH";

  const savedLocalFlex = Number(
    source.localFlexPrice ?? source.local_flex_price ?? 0,
  );

  const savedInternationalFlex = Number(
    source.internationalFlexPrice ?? source.international_flex_price ?? 0,
  );

  const savedLocalAdded = Number(
    source.localStandardAddedValue ?? source.local_standard_added_value ?? 0,
  );

  const savedInternationalAdded = Number(
    source.internationalStandardAddedValue ??
      source.international_standard_added_value ??
      0,
  );

  const savedLocalReflected = savedLocalFlex + savedLocalAdded;
  const savedInternationalReflected =
    savedInternationalFlex + savedInternationalAdded;

  return {
    title: billboard.title ?? "",
    country: billboard.country ?? "Syria",
    province: billboard.province ?? "Damascus",
    city: billboard.city ?? "Damascus",
    latitude: toInputValue(billboard.latitude, "33.5138"),
    longitude: toInputValue(billboard.longitude, "36.2765"),

    printedSubtype: billboardIsPrinted
      ? toInputValue(source.printedSubtype ?? source.printed_subtype, "FLEX")
      : "FLEX",

    type: billboardType,
    direction: billboard.direction ?? "UNKNOWN",

    width: toInputValue(billboard.width),
    height: toInputValue(billboard.height),
    description: billboard.description ?? "",

    hasLighting: billboardIsDigital ? false : Boolean(billboard.hasLighting),
    lightingPrice:
      !billboardIsDigital &&
      billboard.lightingPrice !== null &&
      billboard.lightingPrice !== undefined
        ? String(billboard.lightingPrice)
        : "",

    localPrice:
      !billboardIsPrinted &&
      billboard.localPrice !== null &&
      billboard.localPrice !== undefined
        ? String(billboard.localPrice)
        : !billboardIsPrinted &&
            billboard.price !== null &&
            billboard.price !== undefined
          ? String(billboard.price)
          : "",

    internationalPrice:
      !billboardIsPrinted &&
      billboard.internationalPrice !== null &&
      billboard.internationalPrice !== undefined
        ? String(billboard.internationalPrice)
        : "",

    localFlexPrice: billboardIsPrinted
      ? savedLocalFlex > 0
        ? String(savedLocalFlex)
        : ""
      : "",

    internationalFlexPrice: billboardIsPrinted
      ? savedInternationalFlex > 0
        ? String(savedInternationalFlex)
        : ""
      : "",

    localStandardAddedValue: billboardIsPrinted
      ? savedLocalReflected > 0
        ? String(savedLocalReflected)
        : ""
      : "",

    internationalStandardAddedValue: billboardIsPrinted
      ? savedInternationalReflected > 0
        ? String(savedInternationalReflected)
        : ""
      : "",

    displayDurationSeconds:
      billboardIsDigital &&
      billboard.displayDurationSeconds !== null &&
      billboard.displayDurationSeconds !== undefined
        ? String(billboard.displayDurationSeconds)
        : billboardIsDigital
          ? "10"
          : "",

    pricingUnit: allowedUnits.includes(currentPricingUnit)
      ? currentPricingUnit
      : allowedUnits[0] || "MONTH",

    currency: billboard.currency ?? "USD",

    taxRatePercent:
      billboard.taxRatePercent !== null &&
      billboard.taxRatePercent !== undefined
        ? String(billboard.taxRatePercent)
        : "0",

    submitForApproval: false,
  };
}

function CommonPricingFields({
  control,
  pricingUnitOptions,
  register,
  taxError,
}: {
  control: any;
  pricingUnitOptions: Array<{
    label: string;
    value: string;
    description?: string;
  }>;
  register: UseFormRegister<BillboardFormValues>;
  taxError?: string;
}) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Controller
        control={control}
        name="pricingUnit"
        render={({ field }) => (
          <SelectField
            label="Unit"
            value={field.value}
            onChange={field.onChange}
            options={pricingUnitOptions}
          />
        )}
      />

      <Controller
        name="currency"
        control={control}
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
        label="Tax %"
        type="number"
        min="0"
        step="any"
        error={taxError}
        inputProps={register("taxRatePercent", {
          validate: validateOptionalNonNegativeNumber(
            "Enter a valid tax percentage",
          ),
        })}
      />
    </div>
  );
}

function SectionHeader({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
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

function PricingSummary({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
      <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#7B8EA8]">
        Pricing summary
      </p>

      <div className="mt-3 space-y-2 text-sm font-black text-[#122B4E]">
        {children}
      </div>
    </div>
  );
}

function SummaryRow({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className="flex justify-between gap-3">
      <span className={strong ? "text-[#071527]" : "text-slate-500"}>
        {label}
      </span>
      <span className="text-right text-[#071527]">{value}</span>
    </div>
  );
}

function SummaryDivider() {
  return <div className="my-3 h-px bg-slate-100" />;
}

function EmptyImagesMessage({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="mt-5 rounded-2xl bg-white/70 p-4">
      <p className="text-sm font-bold text-[#122B4E]">{title}</p>
      <p className="mt-1 text-xs leading-5 text-slate-500">{description}</p>
    </div>
  );
}

function validateCoordinate(message: string) {
  return (value: string) => {
    const numeric = Number(value);

    if (!Number.isFinite(numeric)) {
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

function toInputValue(value: unknown, fallback = "") {
  if (value === null || value === undefined) return fallback;

  return String(value);
}

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

function formatNumber(value: number) {
  if (!Number.isFinite(value)) return "0";

  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(value);
}
