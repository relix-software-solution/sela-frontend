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
  RadioTower,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  Controller,
  useForm,
  type Control,
  type UseFormRegister,
  type UseFormRegisterReturn,
} from "react-hook-form";

import { SelectField } from "@/components/ui/SelectField";
import {
  BILLBOARD_TYPE_OPTIONS,
  DIRECTION_OPTIONS,
  getPricingUnitOptionsForType,
  isPrintedBillboard,
} from "@/constants/billboard-options";
import type { Billboard, CreateBillboardPayload } from "@/types/billboard";
import type { BillboardInventoryItem } from "@/lib/billboard-inventory-groups";
import {
  useUpdatePartnerBillboardMutation,
  useUploadPartnerBillboardMediaMutation,
} from "../partner-billboards.hooks";
import { cn } from "@/lib/utils";

type GroupEditValues = {
  title: string;

  country: string;
  province: string;
  city: string;

  type: string;
  direction: string;

  width: string;
  height: string;
  description: string;

  hasLighting: boolean;
  lightingPrice: string;

  localPrice: string;
  internationalPrice: string;

  localFlexPrice: string;
  internationalFlexPrice: string;
  localReflectedPrice: string;
  internationalReflectedPrice: string;

  pricingUnit: string;
  currency: string;
  taxRatePercent: string;
};

type Props = {
  open: boolean;
  group: Extract<BillboardInventoryItem, { kind: "roadPackage" }> | null;
  onClose: () => void;
};

type BillboardWithExtraPricing = Billboard & {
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

export function PartnerBillboardGroupEditModal({
  open,
  group,
  onClose,
}: Props) {
  const updateMutation = useUpdatePartnerBillboardMutation();
  const uploadMediaMutation = useUploadPartnerBillboardMediaMutation();

  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [formError, setFormError] = useState("");
  const [progressText, setProgressText] = useState("");

  const isPending = updateMutation.isPending || uploadMediaMutation.isPending;

  const firstBillboard = group?.representative ?? null;

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<GroupEditValues>({
    defaultValues: getDefaultValues(firstBillboard, group?.title),
  });

  const selectedType = watch("type");
  const hasLighting = watch("hasLighting");
  const pricingUnit = watch("pricingUnit");

  const isPrintedType = isPrintedBillboard(selectedType);
  const isDigitalType = selectedType === "DIGITAL";

  const pricingUnitOptions = useMemo(
    () => getPricingUnitOptionsForType(selectedType),
    [selectedType],
  );

  const currency = watch("currency") || "USD";
  const taxRatePercent = Number(watch("taxRatePercent") || 0);

  const localPrice = Number(watch("localPrice") || 0);
  const internationalPrice = Number(watch("internationalPrice") || 0);

  const localFlexPrice = Number(watch("localFlexPrice") || 0);
  const internationalFlexPrice = Number(watch("internationalFlexPrice") || 0);
  const localReflectedPrice = Number(watch("localReflectedPrice") || 0);
  const internationalReflectedPrice = Number(
    watch("internationalReflectedPrice") || 0,
  );

  const localTotal = isPrintedType
    ? withTax(localReflectedPrice, taxRatePercent)
    : withTax(localPrice, taxRatePercent);

  const internationalTotal = isPrintedType
    ? withTax(internationalReflectedPrice, taxRatePercent)
    : withTax(internationalPrice, taxRatePercent);

  useEffect(() => {
    if (!open) return;

    setSelectedImages([]);
    setFormError("");
    setProgressText("");

    reset(getDefaultValues(firstBillboard, group?.title));
  }, [firstBillboard, group?.title, open, reset]);

  useEffect(() => {
    if (!selectedType) return;

    const allowedPricingUnits = pricingUnitOptions.map(
      (option) => option.value,
    );

    if (
      allowedPricingUnits.length > 0 &&
      !allowedPricingUnits.includes(pricingUnit)
    ) {
      setValue("pricingUnit", allowedPricingUnits[0]);
    }

    if (isDigitalType) {
      setValue("hasLighting", false);
      setValue("lightingPrice", "");
    }

    if (isPrintedType) {
      setValue("localPrice", "");
      setValue("internationalPrice", "");
    } else {
      setValue("localFlexPrice", "");
      setValue("internationalFlexPrice", "");
      setValue("localReflectedPrice", "");
      setValue("internationalReflectedPrice", "");

      if (!getValues("localPrice")) setValue("localPrice", "1200");
      if (!getValues("internationalPrice")) {
        setValue("internationalPrice", "1800");
      }
    }
  }, [
    getValues,
    isDigitalType,
    isPrintedType,
    pricingUnit,
    pricingUnitOptions,
    selectedType,
    setValue,
  ]);

  if (!open || !group) return null;

  const activeGroup = group;

  function handleSafeClose() {
    if (isPending) return;
    onClose();
  }

  function handleImagesChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);

    if (files.length === 0) return;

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

  function buildTitle(baseTitle: string, billboard: Billboard, index: number) {
    const match = billboard.title?.match(/(?:\s*[-–—]\s*)(\d+)\s*$/);
    const order = match?.[1] || String(index + 1);

    return `${baseTitle} - ${order}`;
  }

  async function uploadImagesToBillboard(billboardId: string) {
    if (selectedImages.length === 0) return;

    for (const [index, file] of selectedImages.entries()) {
      await uploadMediaMutation.mutateAsync({
        billboardId,
        payload: {
          file,
          isMain: index === 0,
          sortOrder: index,
        },
      });
    }
  }

  async function onSubmit(values: GroupEditValues) {
    setFormError("");
    setProgressText("");

    try {
      const safeHasLighting =
        values.type === "DIGITAL" ? false : values.hasLighting;

      const safePricingUnit = getSafePricingUnit(
        values.type,
        values.pricingUnit,
      );

      const commonPayload = {
        country: values.country,
        province: values.province,
        city: values.city,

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
        ? buildPrintedPricingPayload(values)
        : {
            price: Number(values.localPrice || 0),
            localPrice: Number(values.localPrice || 0),
            internationalPrice: Number(values.internationalPrice || 0),
          };

      for (const [index, billboard] of activeGroup.billboards.entries()) {
        setProgressText(
          `Updating billboard ${index + 1}/${activeGroup.billboards.length}...`,
        );

        await updateMutation.mutateAsync({
          billboardId: billboard.id,
          payload: {
            ...commonPayload,
            ...pricingPayload,
            title: buildTitle(values.title, billboard, index),
            latitude: Number(billboard.latitude),
            longitude: Number(billboard.longitude),
          } as CreateBillboardPayload,
        });

        if (selectedImages.length > 0) {
          setProgressText(
            `Uploading images for billboard ${index + 1}/${
              activeGroup.billboards.length
            }...`,
          );

          await uploadImagesToBillboard(billboard.id);
        }
      }

      setSelectedImages([]);
      setProgressText("");
      onClose();
    } catch (error) {
      setProgressText("");
      setFormError(getErrorMessage(error, "Could not update road package."));
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center px-4 py-6">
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
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#122B4E] text-white">
                <RadioTower className="h-6 w-6" />
              </div>

              <div>
                <p className="text-xs font-black uppercase tracking-[0.24em] text-[#F5A623]">
                  Road Package
                </p>

                <h2 className="mt-1 text-2xl font-black tracking-tight text-[#071527] sm:text-3xl">
                  Edit package billboards
                </h2>

                <p className="mt-2 text-sm font-semibold leading-6 text-slate-500">
                  This will update {group.billboards.length} generated
                  billboards together.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSafeClose}
              disabled={isPending}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-[#122B4E] shadow-sm transition hover:bg-red-50 hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
            <div className="mx-auto max-w-4xl space-y-6">
              {formError && (
                <div className="flex items-start gap-3 rounded-[1.25rem] border border-red-100 bg-red-50 px-4 py-3 text-red-600">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                  <p className="text-sm font-black">{formError}</p>
                </div>
              )}

              {progressText && (
                <div className="flex items-center gap-3 rounded-[1.25rem] border border-[#F5A623]/20 bg-[#F5A623]/10 px-4 py-3 text-[#122B4E]">
                  <Loader2 className="h-5 w-5 animate-spin text-[#F5A623]" />
                  <p className="text-sm font-black">{progressText}</p>
                </div>
              )}

              <section className="rounded-[1.75rem] border border-white/70 bg-white/80 p-5 shadow-sm">
                <SectionHeader
                  icon={<Sparkles className="h-5 w-5" />}
                  title="Package information"
                  description="The title will stay numbered automatically."
                />

                <div className="mt-5 space-y-4">
                  <InputField
                    label="Package title"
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
                      className="w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-medium outline-none transition focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10"
                    />
                  </label>
                </div>
              </section>

              <section className="rounded-[1.75rem] border border-white/70 bg-white/80 p-5 shadow-sm">
                <SectionHeader
                  icon={<Sparkles className="h-5 w-5" />}
                  title="Location"
                  description="Shared location labels for all generated billboards."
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
              </section>

              <section className="rounded-[1.75rem] border border-white/70 bg-white/80 p-5 shadow-sm">
                <SectionHeader
                  icon={<RadioTower className="h-5 w-5" />}
                  title="Specifications"
                  description="Type, direction, dimensions, and lighting."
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
                    error={errors.height?.message}
                    inputProps={register("height", {
                      required: "Height is required",
                      validate: validatePositiveNumber(
                        "Height must be greater than 0",
                      ),
                    })}
                  />
                </div>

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
                          ? "Digital billboards do not use lighting."
                          : "Apply lighting to all billboards."}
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
                      validate: validateOptionalNonNegativeNumber(
                        "Enter a valid lighting price",
                      ),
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
                      ? "Enter Flex and Reflected as final prices."
                      : "Set local and international prices."
                  }
                />

                <CommonPricingFields
                  control={control}
                  pricingUnitOptions={pricingUnitOptions}
                  register={register}
                  taxError={errors.taxRatePercent?.message}
                />

                {isPrintedType ? (
                  <div className="mt-4 space-y-4">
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
                        error={errors.localReflectedPrice?.message}
                        inputProps={register("localReflectedPrice", {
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
                              return "Reflected must be greater than or equal to Flex";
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
                        error={errors.internationalReflectedPrice?.message}
                        inputProps={register("internationalReflectedPrice", {
                          required: "International reflected price is required",
                          validate: (value) => {
                            const reflected = Number(value);
                            const flex = Number(
                              getValues("internationalFlexPrice") || 0,
                            );

                            if (!Number.isFinite(reflected) || reflected < 0) {
                              return "Enter a valid international reflected price";
                            }

                            if (reflected < flex) {
                              return "Reflected must be greater than or equal to Flex";
                            }

                            return true;
                          },
                        })}
                      />
                    </div>

                    <PricingSummary>
                      <SummaryRow
                        label="Local Flex"
                        value={`${formatNumber(
                          withTax(localFlexPrice, taxRatePercent),
                        )} ${currency}`}
                      />

                      <SummaryRow
                        label="Local Reflected"
                        value={`${formatNumber(
                          withTax(localReflectedPrice, taxRatePercent),
                        )} ${currency}`}
                        strong
                      />

                      <SummaryDivider />

                      <SummaryRow
                        label="International Flex"
                        value={`${formatNumber(
                          withTax(internationalFlexPrice, taxRatePercent),
                        )} ${currency}`}
                      />

                      <SummaryRow
                        label="International Reflected"
                        value={`${formatNumber(
                          withTax(internationalReflectedPrice, taxRatePercent),
                        )} ${currency}`}
                        strong
                      />
                    </PricingSummary>
                  </div>
                ) : (
                  <div className="mt-4 space-y-4">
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
              </section>

              <section className="rounded-[1.75rem] border border-white/70 bg-white/80 p-5 shadow-sm">
                <SectionHeader
                  icon={<ImagePlus className="h-5 w-5" />}
                  title="Images"
                  description="Selected images will be uploaded to all billboards in this package."
                />

                <label className="mt-5 flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-[1.5rem] border border-dashed border-[#F5A623]/60 bg-[#F5A623]/10 p-5 text-center transition hover:bg-[#F5A623]/15">
                  <ImagePlus className="h-9 w-9 text-[#122B4E]" />

                  <p className="mt-3 text-sm font-black text-[#071527]">
                    Choose images
                  </p>

                  <p className="mt-1 text-xs font-semibold leading-5 text-slate-500">
                    PNG, JPG, WEBP. First image becomes main image.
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
                  <div className="mt-5 space-y-3">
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
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : null}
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
                Save package billboards
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

function getDefaultValues(
  billboard: Billboard | null,
  packageTitle?: string,
): GroupEditValues {
  if (!billboard) {
    return {
      title: "",
      country: "Syria",
      province: "Damascus",
      city: "Damascus",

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
      localReflectedPrice: "",
      internationalReflectedPrice: "",

      pricingUnit: "MONTH",
      currency: "USD",
      taxRatePercent: "0",
    };
  }

  const source = billboard as BillboardWithExtraPricing;
  const isPrinted = isPrintedBillboard(billboard.type);

  const localFlex = Number(
    source.localFlexPrice ?? source.local_flex_price ?? 0,
  );

  const internationalFlex = Number(
    source.internationalFlexPrice ?? source.international_flex_price ?? 0,
  );

  const localAdded = Number(
    source.localStandardAddedValue ?? source.local_standard_added_value ?? 0,
  );

  const internationalAdded = Number(
    source.internationalStandardAddedValue ??
      source.international_standard_added_value ??
      0,
  );

  return {
    title:
      packageTitle ||
      billboard.title?.replace(/(?:\s*[-–—]\s*)\d+\s*$/, "") ||
      "",

    country: billboard.country ?? "Syria",
    province: billboard.province ?? "Damascus",
    city: billboard.city ?? "Damascus",

    type: billboard.type ?? "DIGITAL",
    direction: billboard.direction ?? "UNKNOWN",

    width: toInputValue(billboard.width),
    height: toInputValue(billboard.height),
    description: billboard.description ?? "",

    hasLighting:
      billboard.type === "DIGITAL" ? false : Boolean(billboard.hasLighting),
    lightingPrice:
      billboard.type !== "DIGITAL" && billboard.lightingPrice !== null
        ? toInputValue(billboard.lightingPrice)
        : "",

    localPrice: !isPrinted
      ? toInputValue(billboard.localPrice ?? billboard.price)
      : "",
    internationalPrice: !isPrinted
      ? toInputValue(billboard.internationalPrice)
      : "",

    localFlexPrice: isPrinted && localFlex > 0 ? String(localFlex) : "",
    internationalFlexPrice:
      isPrinted && internationalFlex > 0 ? String(internationalFlex) : "",

    localReflectedPrice:
      isPrinted && localFlex + localAdded > 0
        ? String(localFlex + localAdded)
        : "",

    internationalReflectedPrice:
      isPrinted && internationalFlex + internationalAdded > 0
        ? String(internationalFlex + internationalAdded)
        : "",

    pricingUnit: billboard.pricingUnit ?? "MONTH",
    currency: billboard.currency ?? "USD",
    taxRatePercent:
      billboard.taxRatePercent !== null &&
      billboard.taxRatePercent !== undefined
        ? String(billboard.taxRatePercent)
        : "0",
  };
}

function buildPrintedPricingPayload(values: GroupEditValues) {
  const localFlex = Number(values.localFlexPrice || 0);
  const internationalFlex = Number(values.internationalFlexPrice || 0);

  const localReflected = Number(values.localReflectedPrice || 0);
  const internationalReflected = Number(
    values.internationalReflectedPrice || 0,
  );

  return {
    price: localFlex,
    localPrice: localFlex,
    internationalPrice: internationalFlex,

    localFlexPrice: localFlex,
    internationalFlexPrice: internationalFlex,

    localStandardAddedValue: Math.max(localReflected - localFlex, 0),
    internationalStandardAddedValue: Math.max(
      internationalReflected - internationalFlex,
      0,
    ),
  };
}

function getSafePricingUnit(type: string, value: string) {
  const options = getPricingUnitOptionsForType(type).map(
    (option) => option.value,
  );

  return options.includes(value) ? value : options[0] || "MONTH";
}

function CommonPricingFields({
  control,
  pricingUnitOptions,
  register,
  taxError,
}: {
  control: Control<GroupEditValues>;
  pricingUnitOptions: Array<{
    label: string;
    value: string;
    description?: string;
  }>;
  register: UseFormRegister<GroupEditValues>;
  taxError?: string;
}) {
  return (
    <div className="mt-5 grid gap-4 md:grid-cols-3">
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

function withTax(value: number, taxRatePercent: number) {
  return value + Math.max((value * taxRatePercent) / 100, 0);
}

function validatePositiveNumber(message: string) {
  return (value: string) => {
    const numeric = Number(value);

    if (!Number.isFinite(numeric) || numeric <= 0) return message;

    return true;
  };
}

function validateNonNegativeNumber(message: string) {
  return (value: string) => {
    const numeric = Number(value);

    if (!Number.isFinite(numeric) || numeric < 0) return message;

    return true;
  };
}

function validateOptionalNonNegativeNumber(message: string) {
  return (value: string) => {
    if (!value) return true;

    const numeric = Number(value);

    if (!Number.isFinite(numeric) || numeric < 0) return message;

    return true;
  };
}

function toInputValue(value: unknown, fallback = "") {
  if (value === null || value === undefined) return fallback;

  return String(value);
}

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.message) return error.message;

  return fallback;
}

function formatNumber(value: number) {
  if (!Number.isFinite(value)) return "0";

  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(value);
}
