"use client";

import {
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type ReactNode,
} from "react";
import {
  Controller,
  useFieldArray,
  useForm,
  type Control,
  type UseFieldArrayReturn,
  type UseFormRegister,
} from "react-hook-form";
import {
  AlertCircle,
  Building2,
  CalendarDays,
  CheckCircle2,
  Globe2,
  ImageIcon,
  Landmark,
  ListPlus,
  Loader2,
  MapPin,
  Palette,
  Plus,
  Sparkles,
  Text,
  Trash2,
  UploadCloud,
  Users,
  X,
} from "lucide-react";

import { SelectField } from "@/components/ui/SelectField";
import { SelaDateRangePicker } from "@/components/ui/SelaDateRangePicker";
import type {
  CreateExhibitionPayload,
  Exhibition,
  UpdateExhibitionPayload,
} from "@/types/exhibition";
import {
  useCreatePartnerExhibitionMutation,
  useUpdatePartnerExhibitionMutation,
} from "@/features/exhibitions/partner-exhibitions.hooks";

type ExhibitionFormModalProps = {
  open: boolean;
  exhibition?: Exhibition | null;
  onClose: () => void;
  onCreated?: (exhibition: Exhibition) => void;
};

type AboutFormItem = {
  title: string;
  text: string;
};

type SectorFormItem = {
  title: string;
  text: string;
  bulletsText: string;
  color: string;
};

type FeatureFormItem = {
  title: string;
  text: string;
};

type ExhibitionFormValues = {
  title: string;
  subtitle: string;
  description: string;

  visitorCount: string;
  participantCount: string;
  participationDays: string;

  startsAt: string;
  endsAt: string;

  venueName: string;
  country: string;
  province: string;
  city: string;
  addressText: string;

  aboutCards: AboutFormItem[];
  sectors: SectorFormItem[];
  participationFeatures: FeatureFormItem[];
};

const sectorColorPalette = [
  "#F5A623",
  "#38BDF8",
  "#22C55E",
  "#A855F7",
  "#EF4444",
  "#14B8A6",
  "#F97316",
  "#2D4F7F",
];

const countryOptions = [
  {
    label: "Syria",
    value: "Syria",
    description: "Syrian Arab Republic",
  },
  {
    label: "Saudi Arabia",
    value: "Saudi Arabia",
    description: "KSA",
  },
  {
    label: "UAE",
    value: "UAE",
    description: "United Arab Emirates",
  },
  {
    label: "Other",
    value: "Other",
    description: "Different country",
  },
];

function getEmptyValues(): ExhibitionFormValues {
  return {
    title: "",
    subtitle: "",
    description: "",

    visitorCount: "",
    participantCount: "",
    participationDays: "",

    startsAt: "",
    endsAt: "",

    venueName: "",
    country: "Syria",
    province: "",
    city: "",
    addressText: "",

    aboutCards: [
      {
        title: "About",
        text: "",
      },
    ],

    sectors: [
      {
        title: "",
        text: "",
        bulletsText: "",
        color: sectorColorPalette[0],
      },
    ],

    participationFeatures: [
      {
        title: "",
        text: "",
      },
    ],
  };
}

function getValuesFromExhibition(exhibition?: Exhibition | null) {
  if (!exhibition) return getEmptyValues();

  return {
    title: exhibition.title || "",
    subtitle: exhibition.subtitle || "",
    description: exhibition.description || "",

    visitorCount:
      exhibition.visitorCount === null || exhibition.visitorCount === undefined
        ? ""
        : String(exhibition.visitorCount),

    participantCount:
      exhibition.participantCount === null ||
      exhibition.participantCount === undefined
        ? ""
        : String(exhibition.participantCount),

    participationDays:
      exhibition.participationDays === null ||
      exhibition.participationDays === undefined
        ? ""
        : String(exhibition.participationDays),

    startsAt: normalizeDateInput(exhibition.startsAt),
    endsAt: normalizeDateInput(exhibition.endsAt),

    venueName: exhibition.venueName || "",
    country: exhibition.country || "Syria",
    province: exhibition.province || "",
    city: exhibition.city || "",
    addressText: exhibition.addressText || "",

    aboutCards: exhibition.aboutCards?.length
      ? exhibition.aboutCards.map((item) => ({
          title: item.title || "",
          text: item.text || "",
        }))
      : getEmptyValues().aboutCards,

    sectors: exhibition.sectors?.length
      ? exhibition.sectors.map((item, index) => ({
          title: item.title || "",
          text: item.text || "",
          bulletsText: item.bullets?.join("\n") || "",
          color:
            item.color || sectorColorPalette[index % sectorColorPalette.length],
        }))
      : getEmptyValues().sectors,

    participationFeatures: exhibition.participationFeatures?.length
      ? exhibition.participationFeatures.map((item) => ({
          title: item.title || "",
          text: item.text || "",
        }))
      : getEmptyValues().participationFeatures,
  };
}

export function ExhibitionFormModal({
  open,
  exhibition,
  onClose,
  onCreated,
}: ExhibitionFormModalProps) {
  const isEditMode = Boolean(exhibition);

  const createMutation = useCreatePartnerExhibitionMutation();
  const updateMutation = useUpdatePartnerExhibitionMutation();

  const isPending = createMutation.isPending || updateMutation.isPending;

  const [heroImage, setHeroImage] = useState<File | null>(null);
  const [secondaryHeroImage, setSecondaryHeroImage] = useState<File | null>(
    null,
  );
  const [submitError, setSubmitError] = useState("");

  const defaultValues = useMemo(() => getEmptyValues(), []);

  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isDirty },
  } = useForm<ExhibitionFormValues>({
    defaultValues,
    mode: "onSubmit",
  });

  const aboutFieldArray = useFieldArray({
    control,
    name: "aboutCards",
  });

  const sectorsFieldArray = useFieldArray({
    control,
    name: "sectors",
  });

  const featuresFieldArray = useFieldArray({
    control,
    name: "participationFeatures",
  });

  const startsAt = watch("startsAt");
  const endsAt = watch("endsAt");

  useEffect(() => {
    if (!open) return;

    reset(getValuesFromExhibition(exhibition));
    setHeroImage(null);
    setSecondaryHeroImage(null);
    setSubmitError("");
  }, [exhibition, open, reset]);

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

  if (!open) return null;

  function requestClose() {
    if (isPending) return;
    onClose();
  }

  async function onSubmit(values: ExhibitionFormValues) {
    setSubmitError("");

    const payload = buildPayload(values);

    try {
      if (isEditMode && exhibition) {
        const { sectors: _ignoredSectors, ...updateMetadata } = payload;

        await updateMutation.mutateAsync({
          exhibitionId: exhibition.id,
          payload: {
            metadata: updateMetadata satisfies UpdateExhibitionPayload,
            heroImage,
            secondaryHeroImage,
          },
        });

        onClose();
        return;
      }

      if (!heroImage) {
        setSubmitError("Hero image is required.");
        return;
      }

      const createdExhibition = await createMutation.mutateAsync({
        metadata: payload,
        heroImage,
        secondaryHeroImage,
      });

      onClose();
      onCreated?.(createdExhibition);
    } catch {
      setSubmitError(
        "Could not save exhibition. Please check required fields and uploaded images.",
      );
    }
  }

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center px-4 py-6">
      <button
        type="button"
        onClick={requestClose}
        disabled={isPending}
        className="absolute inset-0 bg-[#071527]/60 backdrop-blur-md disabled:cursor-not-allowed"
        aria-label="Close exhibition form"
      />

      <div className="relative z-10 flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-[2rem] border border-white/80 bg-[#F7F8FA] shadow-2xl shadow-[#071527]/25">
        <header className="shrink-0 border-b border-slate-200 bg-white px-5 py-4 sm:px-6">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-black uppercase tracking-[0.22em] text-[#F5A623]">
                {isEditMode ? "Edit Exhibition" : "New Exhibition"}
              </p>

              <h2 className="mt-2 text-2xl font-black text-[#071527]">
                {isEditMode ? "Update exhibition" : "Create exhibition"}
              </h2>

              <p className="mt-2 max-w-4xl text-sm leading-6 text-slate-500">
                Add the public page content and upload hero images directly. Map
                files and booth drawing continue after saving.
              </p>
            </div>

            <button
              type="button"
              onClick={requestClose}
              disabled={isPending}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F4F7FB] text-[#122B4E] transition hover:bg-red-50 hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-60"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="sela-scrollbar min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
            {submitError && (
              <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-red-600">
                <div className="flex items-start gap-3">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                  <p className="text-sm font-black leading-6">{submitError}</p>
                </div>
              </div>
            )}

            <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
              <div className="space-y-5">
                <section className="rounded-[1.5rem] border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                  <SectionHeader
                    icon={<Landmark className="h-5 w-5" />}
                    title="Main information"
                    description="Public title, subtitle, description, and uploaded hero images."
                    tone="navy"
                  />

                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <InputField
                      label="Title"
                      icon={<Text className="h-4.5 w-4.5" />}
                      error={errors.title?.message}
                    >
                      <input
                        {...register("title", {
                          required: "Title is required",
                          validate: (value) =>
                            value.trim().length >= 3 ||
                            "Title must be at least 3 characters",
                        })}
                        disabled={isPending}
                        placeholder="Sela Expo 2026"
                        className="field-input"
                      />
                    </InputField>

                    <InputField
                      label="Subtitle"
                      icon={<Text className="h-4.5 w-4.5" />}
                    >
                      <input
                        {...register("subtitle")}
                        disabled={isPending}
                        placeholder="Regional business exhibition"
                        className="field-input"
                      />
                    </InputField>
                  </div>

                  <div className="mt-4">
                    <TextareaField label="Description">
                      <textarea
                        {...register("description")}
                        disabled={isPending}
                        rows={4}
                        placeholder="A multi-sector exhibition for brands and visitors..."
                        className="textarea-input"
                      />
                    </TextareaField>
                  </div>

                  <div className="mt-5 grid gap-4 md:grid-cols-2">
                    <ImageUploadCard
                      label="Hero image"
                      description="Main public image"
                      required={!isEditMode}
                      file={heroImage}
                      existingUrl={exhibition?.heroImageUrl}
                      disabled={isPending}
                      onChange={(file) => {
                        setHeroImage(file);
                        setSubmitError("");
                      }}
                      onRemove={() => setHeroImage(null)}
                    />

                    <ImageUploadCard
                      label="Secondary hero image"
                      description="Optional secondary image"
                      file={secondaryHeroImage}
                      existingUrl={exhibition?.secondaryHeroImageUrl}
                      disabled={isPending}
                      onChange={(file) => {
                        setSecondaryHeroImage(file);
                        setSubmitError("");
                      }}
                      onRemove={() => setSecondaryHeroImage(null)}
                    />
                  </div>
                </section>

                <section className="rounded-[1.5rem] border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                  <SectionHeader
                    icon={<MapPin className="h-5 w-5" />}
                    title="Venue and location"
                    description="Where the exhibition will take place."
                    tone="orange"
                  />

                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <InputField
                      label="Venue name"
                      icon={<Building2 className="h-4.5 w-4.5" />}
                    >
                      <input
                        {...register("venueName")}
                        disabled={isPending}
                        placeholder="Sela Convention Center"
                        className="field-input"
                      />
                    </InputField>

                    <Controller
                      control={control}
                      name="country"
                      render={({ field }) => (
                        <SelectField
                          label="Country"
                          value={field.value}
                          onChange={field.onChange}
                          disabled={isPending}
                          options={countryOptions}
                        />
                      )}
                    />

                    <InputField
                      label="Province"
                      icon={<Globe2 className="h-4.5 w-4.5" />}
                    >
                      <input
                        {...register("province")}
                        disabled={isPending}
                        placeholder="Damascus"
                        className="field-input"
                      />
                    </InputField>

                    <InputField
                      label="City"
                      icon={<MapPin className="h-4.5 w-4.5" />}
                    >
                      <input
                        {...register("city")}
                        disabled={isPending}
                        placeholder="Damascus"
                        className="field-input"
                      />
                    </InputField>
                  </div>

                  <div className="mt-4">
                    <InputField
                      label="Address"
                      icon={<MapPin className="h-4.5 w-4.5" />}
                    >
                      <input
                        {...register("addressText")}
                        disabled={isPending}
                        placeholder="Main exhibition grounds"
                        className="field-input"
                      />
                    </InputField>
                  </div>
                </section>

                <section className="rounded-[1.5rem] border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                  <SectionHeader
                    icon={<CalendarDays className="h-5 w-5" />}
                    title="Dates and numbers"
                    description="Exhibition duration and public stats."
                    tone="blue"
                  />

                  <div className="mt-5">
                    <SelaDateRangePicker
                      startDate={startsAt}
                      endDate={endsAt}
                      disabled={isPending}
                      label="Exhibition dates"
                      onChange={(range) => {
                        setValue("startsAt", range.startDate, {
                          shouldValidate: true,
                          shouldDirty: true,
                        });

                        setValue("endsAt", range.endDate, {
                          shouldValidate: true,
                          shouldDirty: true,
                        });
                      }}
                    />
                  </div>

                  <div className="mt-4 grid gap-4 sm:grid-cols-3">
                    <InputField
                      label="Visitors"
                      icon={<Users className="h-4.5 w-4.5" />}
                      error={errors.visitorCount?.message}
                    >
                      <input
                        {...register("visitorCount", {
                          validate: validateOptionalPositiveNumber,
                        })}
                        disabled={isPending}
                        type="number"
                        min={0}
                        placeholder="12000"
                        className="field-input"
                      />
                    </InputField>

                    <InputField
                      label="Participants"
                      icon={<Users className="h-4.5 w-4.5" />}
                      error={errors.participantCount?.message}
                    >
                      <input
                        {...register("participantCount", {
                          validate: validateOptionalPositiveNumber,
                        })}
                        disabled={isPending}
                        type="number"
                        min={0}
                        placeholder="220"
                        className="field-input"
                      />
                    </InputField>

                    <InputField
                      label="Days"
                      icon={<CalendarDays className="h-4.5 w-4.5" />}
                      error={errors.participationDays?.message}
                    >
                      <input
                        {...register("participationDays", {
                          validate: validateOptionalPositiveNumber,
                        })}
                        disabled={isPending}
                        type="number"
                        min={0}
                        placeholder="4"
                        className="field-input"
                      />
                    </InputField>
                  </div>
                </section>

                <DynamicAboutSection
                  register={register}
                  disabled={isPending}
                  fieldArray={aboutFieldArray}
                />

                {isEditMode && exhibition ? (
                  <section className="rounded-[1.5rem] border border-[#F5A623]/30 bg-[#FFF8EA] p-4 shadow-sm sm:p-5">
                    <SectionHeader
                      icon={<Landmark className="h-5 w-5" />}
                      title="Sectors"
                      description="Sectors are connected to map booths and must be managed from the map editor."
                      tone="orange"
                    />

                    <a
                      href={`/partner/exhibitions/${exhibition.id}/map`}
                      className="mt-5 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-5 py-3 text-sm font-black text-white"
                    >
                      <MapPin className="h-4 w-4" />
                      Manage sectors and booths
                    </a>
                  </section>
                ) : (
                  <DynamicSectorsSection
                    control={control}
                    register={register}
                    disabled={isPending}
                    fieldArray={sectorsFieldArray}
                  />
                )}

                <DynamicFeaturesSection
                  register={register}
                  disabled={isPending}
                  fieldArray={featuresFieldArray}
                />
              </div>

              <aside className="space-y-4">
                <div className="sticky top-0 space-y-4">
                  <div className="rounded-[1.5rem] border border-[#F5A623]/25 bg-[#FFF8EB] p-4 shadow-sm">
                    <h3 className="font-black text-[#071527]">Workflow</h3>

                    <div className="mt-4 space-y-3">
                      <StepItem
                        number="1"
                        title="Create exhibition"
                        text="Save public information, hero images, sectors, and features."
                      />

                      <StepItem
                        number="2"
                        title="Upload floor plan"
                        text="Upload map image or PDF from the map manager."
                      />

                      <StepItem
                        number="3"
                        title="Manage sectors"
                        text="Sector colors control booth colors automatically."
                      />

                      <StepItem
                        number="4"
                        title="Draw booths"
                        text="Create booth shapes and connect them to sectors."
                      />

                      <StepItem
                        number="5"
                        title="Confirm and submit"
                        text="Confirm the map, then send it to review."
                      />
                    </div>
                  </div>

                  <div className="rounded-[1.5rem] border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#122B4E] text-white">
                      <CheckCircle2 className="h-5 w-5" />
                    </div>

                    <h3 className="mt-4 font-black text-[#071527]">
                      {isEditMode ? "Editing mode" : "Clean setup"}
                    </h3>

                    <p className="mt-2 text-sm font-semibold leading-6 text-slate-500">
                      {isEditMode
                        ? isDirty || heroImage || secondaryHeroImage
                          ? "You have unsaved changes. Save them before continuing to the map workflow."
                          : "No changes yet. You can update content or close safely."
                        : "After creating the exhibition, you will continue directly to the map manager."}
                    </p>
                  </div>

                  <div className="rounded-[1.5rem] border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F5A623] text-[#071527]">
                      <Palette className="h-5 w-5" />
                    </div>

                    <h3 className="mt-4 font-black text-[#071527]">
                      Sector colors
                    </h3>

                    <p className="mt-2 text-sm font-semibold leading-6 text-slate-500">
                      Booth color is inherited from the selected sector. Booths
                      no longer have direct color editing.
                    </p>
                  </div>
                </div>
              </aside>
            </div>
          </div>

          <footer className="shrink-0 border-t border-slate-200 bg-white px-5 py-4 sm:px-6">
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={requestClose}
                disabled={isPending}
                className="rounded-2xl bg-slate-100 px-5 py-3.5 text-sm font-black text-[#122B4E] transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isPending}
                className="flex items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-6 py-3.5 text-sm font-black text-white shadow-xl shadow-[#122B4E]/20 transition hover:-translate-y-0.5 hover:bg-[#0d213d] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {isEditMode ? "Save changes" : "Create and continue"}
              </button>
            </div>
          </footer>
        </form>
      </div>

      <style jsx global>{`
        .field-input {
          width: 100%;
          background: transparent;
          font-size: 0.875rem;
          font-weight: 600;
          outline: none;
          color: #071527;
        }

        .field-input::placeholder {
          color: #94a3b8;
        }

        .field-input:disabled {
          cursor: not-allowed;
          opacity: 0.6;
        }

        .textarea-input {
          width: 100%;
          resize: none;
          border-radius: 1rem;
          border: 1px solid #e2e8f0;
          background: white;
          padding: 0.875rem 1rem;
          font-size: 0.875rem;
          font-weight: 600;
          color: #071527;
          outline: none;
          transition: 0.2s;
        }

        .textarea-input::placeholder {
          color: #94a3b8;
        }

        .textarea-input:focus {
          border-color: #f5a623;
          box-shadow: 0 0 0 4px rgba(245, 166, 35, 0.1);
        }

        .textarea-input:disabled {
          cursor: not-allowed;
          opacity: 0.6;
        }
      `}</style>
    </div>
  );
}

function ImageUploadCard({
  label,
  description,
  required = false,
  file,
  existingUrl,
  disabled,
  onChange,
  onRemove,
}: {
  label: string;
  description: string;
  required?: boolean;
  file: File | null;
  existingUrl?: string | null;
  disabled: boolean;
  onChange: (file: File | null) => void;
  onRemove: () => void;
}) {
  const [objectUrl, setObjectUrl] = useState("");

  useEffect(() => {
    if (!file) {
      setObjectUrl("");
      return;
    }

    const url = URL.createObjectURL(file);
    setObjectUrl(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  const previewUrl = objectUrl || existingUrl || "";
  const hasImage = Boolean(previewUrl);
  const filename = file?.name || (existingUrl ? "Existing uploaded image" : "");
  const filesize = file ? formatFileSize(file.size) : "";

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const nextFile = event.target.files?.[0] ?? null;
    onChange(nextFile);
  }

  return (
    <div className="rounded-[1.35rem] border border-slate-200 bg-[#F8FAFC] p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-black text-[#071527]">
            {label} {required && <span className="text-red-500">*</span>}
          </p>

          <p className="mt-1 text-xs font-bold text-[#60728D]">{description}</p>
        </div>

        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#122B4E]/8 text-[#122B4E]">
          <ImageIcon className="h-5 w-5" />
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {hasImage ? (
          <img
            src={previewUrl}
            alt={label}
            className="h-40 w-full object-cover"
          />
        ) : (
          <div className="flex h-40 items-center justify-center bg-white text-slate-400">
            <ImageIcon className="h-8 w-8" />
          </div>
        )}
      </div>

      {filename && (
        <div className="mt-3 rounded-2xl bg-white px-4 py-3">
          <p className="line-clamp-1 text-xs font-black text-[#122B4E]">
            {filename}
          </p>

          {filesize && (
            <p className="mt-1 text-xs font-semibold text-slate-500">
              {filesize}
            </p>
          )}
        </div>
      )}

      <div className="mt-3 grid grid-cols-[1fr_52px] gap-2">
        <label
          className={`flex h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-4 text-sm font-black text-white shadow-md shadow-[#122B4E]/15 transition hover:bg-[#0d213d] ${
            disabled ? "pointer-events-none opacity-60" : ""
          }`}
        >
          <UploadCloud className="h-4 w-4" />
          Upload image
          <input
            type="file"
            accept="image/*"
            disabled={disabled}
            className="hidden"
            onClick={(event) => {
              event.currentTarget.value = "";
            }}
            onChange={handleFileChange}
          />
        </label>

        <button
          type="button"
          onClick={onRemove}
          disabled={disabled || !file}
          className="flex h-12 items-center justify-center rounded-2xl bg-red-50 text-red-500 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Remove uploaded image"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function DynamicAboutSection({
  register,
  disabled,
  fieldArray,
}: {
  register: UseFormRegister<ExhibitionFormValues>;
  disabled: boolean;
  fieldArray: UseFieldArrayReturn<ExhibitionFormValues, "aboutCards">;
}) {
  return (
    <DynamicSectionShell
      title="About section"
      description="Add one or more cards explaining the exhibition."
      icon={<ListPlus className="h-5 w-5" />}
      onAdd={() => fieldArray.append({ title: "", text: "" })}
      addLabel="Add about card"
    >
      {fieldArray.fields.map((field, index) => (
        <DynamicCard
          key={field.id}
          title={`About card ${index + 1}`}
          onRemove={() => fieldArray.remove(index)}
          canRemove={fieldArray.fields.length > 1}
          disabled={disabled}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField label="Title" icon={<Text className="h-4.5 w-4.5" />}>
              <input
                {...register(`aboutCards.${index}.title`)}
                disabled={disabled}
                placeholder="About"
                className="field-input"
              />
            </InputField>

            <InputField label="Text" icon={<Text className="h-4.5 w-4.5" />}>
              <input
                {...register(`aboutCards.${index}.text`)}
                disabled={disabled}
                placeholder="A focused exhibition for business growth"
                className="field-input"
              />
            </InputField>
          </div>
        </DynamicCard>
      ))}
    </DynamicSectionShell>
  );
}

function DynamicSectorsSection({
  control,
  register,
  disabled,
  fieldArray,
}: {
  control: Control<ExhibitionFormValues>;
  register: UseFormRegister<ExhibitionFormValues>;
  disabled: boolean;
  fieldArray: UseFieldArrayReturn<ExhibitionFormValues, "sectors">;
}) {
  return (
    <DynamicSectionShell
      title="Sectors"
      description="Booths inherit their visual color from the selected sector."
      icon={<Landmark className="h-5 w-5" />}
      onAdd={() =>
        fieldArray.append({
          title: "",
          text: "",
          bulletsText: "",
          color:
            sectorColorPalette[
              fieldArray.fields.length % sectorColorPalette.length
            ],
        })
      }
      addLabel="Add sector"
    >
      {fieldArray.fields.map((field, index) => (
        <DynamicCard
          key={field.id}
          title={`Sector ${index + 1}`}
          onRemove={() => fieldArray.remove(index)}
          canRemove={fieldArray.fields.length > 1}
          disabled={disabled}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField label="Title" icon={<Text className="h-4.5 w-4.5" />}>
              <input
                {...register(`sectors.${index}.title`)}
                disabled={disabled}
                placeholder="Technology"
                className="field-input"
              />
            </InputField>

            <InputField label="Text" icon={<Text className="h-4.5 w-4.5" />}>
              <input
                {...register(`sectors.${index}.text`)}
                disabled={disabled}
                placeholder="Software, hardware, and services"
                className="field-input"
              />
            </InputField>
          </div>

          <div className="mt-4">
            <Controller
              control={control}
              name={`sectors.${index}.color`}
              render={({ field }) => (
                <ColorInput
                  label="Sector color"
                  value={field.value}
                  disabled={disabled}
                  onChange={field.onChange}
                />
              )}
            />
          </div>

          <div className="mt-4">
            <TextareaField label="Bullets">
              <textarea
                {...register(`sectors.${index}.bulletsText`)}
                disabled={disabled}
                rows={3}
                placeholder={"SaaS\nAI\nInfrastructure"}
                className="textarea-input"
              />
            </TextareaField>

            <p className="mt-2 text-xs font-semibold text-slate-500">
              Write each bullet on a new line.
            </p>
          </div>
        </DynamicCard>
      ))}
    </DynamicSectionShell>
  );
}

function DynamicFeaturesSection({
  register,
  disabled,
  fieldArray,
}: {
  register: UseFormRegister<ExhibitionFormValues>;
  disabled: boolean;
  fieldArray: UseFieldArrayReturn<
    ExhibitionFormValues,
    "participationFeatures"
  >;
}) {
  return (
    <DynamicSectionShell
      title="Participation features"
      description="Add benefits that companies will see on the public page."
      icon={<Sparkles className="h-5 w-5" />}
      onAdd={() => fieldArray.append({ title: "", text: "" })}
      addLabel="Add feature"
    >
      {fieldArray.fields.map((field, index) => (
        <DynamicCard
          key={field.id}
          title={`Feature ${index + 1}`}
          onRemove={() => fieldArray.remove(index)}
          canRemove={fieldArray.fields.length > 1}
          disabled={disabled}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField label="Title" icon={<Text className="h-4.5 w-4.5" />}>
              <input
                {...register(`participationFeatures.${index}.title`)}
                disabled={disabled}
                placeholder="Lead generation"
                className="field-input"
              />
            </InputField>

            <InputField label="Text" icon={<Text className="h-4.5 w-4.5" />}>
              <input
                {...register(`participationFeatures.${index}.text`)}
                disabled={disabled}
                placeholder="Meet visitors and qualified buyers"
                className="field-input"
              />
            </InputField>
          </div>
        </DynamicCard>
      ))}
    </DynamicSectionShell>
  );
}

function DynamicSectionShell({
  title,
  description,
  icon,
  children,
  onAdd,
  addLabel,
}: {
  title: string;
  description: string;
  icon: ReactNode;
  children: ReactNode;
  onAdd: () => void;
  addLabel: string;
}) {
  return (
    <section className="rounded-[1.5rem] border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <SectionHeader
          icon={icon}
          title={title}
          description={description}
          tone="navy"
        />
      </div>

      <div className="mt-5 space-y-4">{children}</div>

      <div className="flex flex-col gap-4 mt-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="text-sm font-semibold"></div>
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#F5A623]/35 bg-[#FFF8EA] px-4 py-2.5 text-sm font-black text-[#122B4E] transition hover:-translate-y-0.5 hover:bg-[#F5A623]/20"
        >
          <Plus className="h-4 w-4" />
          {addLabel}
        </button>
      </div>
    </section>
  );
}

function DynamicCard({
  title,
  children,
  onRemove,
  canRemove,
  disabled,
}: {
  title: string;
  children: ReactNode;
  onRemove: () => void;
  canRemove: boolean;
  disabled: boolean;
}) {
  return (
    <div className="rounded-[1.25rem] border border-slate-200 bg-[#F8FAFC] p-4">
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-sm font-black text-[#071527]">{title}</p>

        {canRemove && (
          <button
            type="button"
            onClick={onRemove}
            disabled={disabled}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-50 text-red-500 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
            aria-label="Remove item"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      {children}
    </div>
  );
}

function SectionHeader({
  icon,
  title,
  description,
  tone = "navy",
}: {
  icon: ReactNode;
  title: string;
  description: string;
  tone?: "navy" | "orange" | "blue";
}) {
  const className =
    tone === "orange"
      ? "bg-[#F5A623] text-[#071527]"
      : tone === "blue"
        ? "bg-[#2D4F7F] text-white"
        : "bg-[#122B4E] text-white";

  return (
    <div className="flex min-w-0 items-start gap-3">
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl shadow-sm ${className}`}
      >
        {icon}
      </div>

      <div className="min-w-0">
        <h3 className="font-black text-[#071527]">{title}</h3>

        <p className="mt-1 text-sm font-semibold leading-6 text-slate-500">
          {description}
        </p>
      </div>
    </div>
  );
}

function InputField({
  label,
  icon,
  error,
  children,
}: {
  label: string;
  icon: ReactNode;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-black text-[#122B4E]">
        {label}
      </span>

      <div
        className={`flex h-12 items-center gap-3 rounded-2xl border bg-white px-4 transition focus-within:border-[#F5A623] focus-within:ring-4 focus-within:ring-[#F5A623]/10 ${
          error ? "border-red-300 ring-4 ring-red-500/10" : "border-slate-200"
        }`}
      >
        <span className="shrink-0 text-[#7B8EA8]">{icon}</span>
        {children}
      </div>

      {error && (
        <p className="mt-2 text-xs font-medium text-red-500">{error}</p>
      )}
    </label>
  );
}

function ColorInput({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const safeValue = /^#[0-9A-Fa-f]{6}$/.test(value)
    ? value
    : sectorColorPalette[0];

  return (
    <label className="block">
      <span className="mb-2 block text-sm font-black text-[#122B4E]">
        {label}
      </span>

      <div className="flex h-12 items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 transition focus-within:border-[#F5A623] focus-within:ring-4 focus-within:ring-[#F5A623]/10">
        <Palette className="h-4.5 w-4.5 shrink-0 text-[#7B8EA8]" />

        <input
          disabled={disabled}
          type="color"
          value={safeValue}
          onChange={(event) => onChange(event.target.value)}
          className="h-8 w-10 shrink-0 cursor-pointer rounded border border-slate-200 bg-white p-0 disabled:cursor-not-allowed disabled:opacity-60"
        />

        <input
          disabled={disabled}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="#F5A623"
          className="field-input"
        />
      </div>

      <p className="mt-2 text-xs font-semibold text-slate-500">
        Booths linked to this sector will inherit this color automatically.
      </p>
    </label>
  );
}

function TextareaField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-black text-[#122B4E]">
        {label}
      </span>

      {children}
    </label>
  );
}

function StepItem({
  number,
  title,
  text,
}: {
  number: string;
  title: string;
  text: string;
}) {
  return (
    <div className="rounded-2xl bg-white px-4 py-3">
      <div className="flex items-center gap-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#122B4E] text-xs font-black text-white">
          {number}
        </span>

        <p className="text-sm font-black text-[#071527]">{title}</p>
      </div>

      <p className="mt-2 text-xs font-semibold leading-5 text-slate-500">
        {text}
      </p>
    </div>
  );
}

function buildPayload(values: ExhibitionFormValues): CreateExhibitionPayload {
  return {
    title: values.title.trim(),
    subtitle: toOptionalString(values.subtitle),
    description: toOptionalString(values.description),

    visitorCount: toOptionalNumber(values.visitorCount),
    participantCount: toOptionalNumber(values.participantCount),
    participationDays: toOptionalNumber(values.participationDays),

    startsAt: toIsoStart(values.startsAt),
    endsAt: toIsoEnd(values.endsAt),

    venueName: toOptionalString(values.venueName),
    country: toOptionalString(values.country),
    province: toOptionalString(values.province),
    city: toOptionalString(values.city),
    addressText: toOptionalString(values.addressText),

    aboutCards: cleanAboutCards(values.aboutCards),
    sectors: cleanSectors(values.sectors),
    participationFeatures: cleanFeatures(values.participationFeatures),
  };
}

function validateOptionalPositiveNumber(value: string) {
  const trimmed = value.trim();

  if (!trimmed) return true;

  const parsed = Number(trimmed);

  if (!Number.isFinite(parsed)) return "Enter a valid number";
  if (parsed < 0) return "Number must be 0 or greater";

  return true;
}

function normalizeDateInput(value?: string | null) {
  if (!value) return "";

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function toIsoStart(value: string) {
  if (!value) return undefined;

  const date = new Date(`${value}T00:00:00.000`);

  if (Number.isNaN(date.getTime())) return undefined;

  return date.toISOString();
}

function toIsoEnd(value: string) {
  if (!value) return undefined;

  const date = new Date(`${value}T23:59:59.999`);

  if (Number.isNaN(date.getTime())) return undefined;

  return date.toISOString();
}

function toOptionalNumber(value: string) {
  const trimmed = value.trim();

  if (!trimmed) return undefined;

  const parsed = Number(trimmed);

  if (!Number.isFinite(parsed)) return undefined;

  return parsed;
}

function toOptionalString(value: string) {
  const trimmed = value.trim();

  return trimmed ? trimmed : undefined;
}

function splitBullets(value: string) {
  return value
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
}

function normalizeHexColor(value: string, fallback = "#F5A623") {
  const trimmed = value.trim();

  if (/^#[0-9A-Fa-f]{6}$/.test(trimmed)) {
    return trimmed;
  }

  return fallback;
}

function cleanAboutCards(items: AboutFormItem[]) {
  const cleaned = items
    .map((item, index) => ({
      title: item.title.trim(),
      text: toOptionalString(item.text),
      sortOrder: index,
    }))
    .filter((item) => item.title || item.text);

  if (cleaned.length === 0) return undefined;

  return cleaned.map((item) => ({
    ...item,
    title: item.title || "About",
  }));
}

function cleanSectors(items: SectorFormItem[]) {
  const cleaned = items
    .map((item, index) => ({
      title: item.title.trim(),
      text: toOptionalString(item.text),
      bullets: splitBullets(item.bulletsText),
      color: normalizeHexColor(
        item.color,
        sectorColorPalette[index % sectorColorPalette.length],
      ),
      sortOrder: index,
    }))
    .filter(
      (item) =>
        Boolean(item.title) || Boolean(item.text) || item.bullets.length > 0,
    );

  if (cleaned.length === 0) return undefined;

  return cleaned.map((item, index) => ({
    ...item,
    title: item.title || `Sector ${index + 1}`,
  }));
}

function cleanFeatures(items: FeatureFormItem[]) {
  const cleaned = items
    .map((item, index) => ({
      title: item.title.trim(),
      text: toOptionalString(item.text),
      sortOrder: index,
    }))
    .filter((item) => item.title || item.text);

  if (cleaned.length === 0) return undefined;

  return cleaned.map((item, index) => ({
    ...item,
    title: item.title || `Feature ${index + 1}`,
  }));
}

function formatFileSize(size: number) {
  if (!Number.isFinite(size) || size <= 0) return "0 KB";

  if (size < 1024 * 1024) {
    return `${Math.ceil(size / 1024)} KB`;
  }

  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}
