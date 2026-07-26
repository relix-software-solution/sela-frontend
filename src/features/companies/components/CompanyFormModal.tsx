"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
} from "react";
import { useForm, type UseFormRegisterReturn } from "react-hook-form";
import {
  Building2,
  CheckCircle2,
  ImageIcon,
  KeyRound,
  Loader2,
  Mail,
  Phone,
  ShieldCheck,
  UploadCloud,
  UserRound,
  X,
} from "lucide-react";

import { SelectField } from "@/components/ui/SelectField";
import type {
  Company,
  CreateCompanyWithAdminPayload,
  ServiceType,
} from "@/types/company";
import {
  useCreateCompanyWithAdminMutation,
  useUpdateCompanyMutation,
  useUpdateCompanyServicesMutation,
  useUploadCompanyLogoMutation,
} from "../companies.hooks";

type CompanyFormValues = {
  name: string;
  email: string;
  phone: string;
  serviceTypesText: ServiceType;
  status?: string;

  adminFullName: string;
  adminEmail: string;
  adminPhone: string;
  adminPassword: string;
};

type CompanyFormModalProps = {
  open: boolean;
  onClose: () => void;
  company?: Company | null;
};

const serviceTypeOptions = [
  {
    label: "Billboards",
    value: "BILLBOARDS",
    description: "Outdoor advertising billboard inventory",
  },
  {
    label: "Exhibitions",
    value: "EXHIBITIONS",
    description: "Exhibition halls, booths, and floor plan booking",
  },
];

const statusOptions = [
  {
    label: "Active",
    value: "ACTIVE",
    description: "Company can access and operate normally",
  },
  {
    label: "Inactive",
    value: "INACTIVE",
    description: "Company is temporarily disabled",
  },
  {
    label: "Suspended",
    value: "SUSPENDED",
    description: "Company access is restricted",
  },
];

export function CompanyFormModal({
  open,
  onClose,
  company,
}: CompanyFormModalProps) {
  const isEdit = Boolean(company);

  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);

  const logoObjectUrlRef = useRef<string | null>(null);

  const createMutation = useCreateCompanyWithAdminMutation();
  const updateMutation = useUpdateCompanyMutation();
  const updateServicesMutation = useUpdateCompanyServicesMutation();
  const uploadLogoMutation = useUploadCompanyLogoMutation();

  const isPending =
    createMutation.isPending ||
    updateMutation.isPending ||
    updateServicesMutation.isPending ||
    uploadLogoMutation.isPending;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CompanyFormValues>({
    defaultValues: getEmptyValues(),
  });

  const serviceTypesText = watch("serviceTypesText");
  const status = watch("status");
  const watchedCompanyName = watch("name");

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
    return () => {
      if (logoObjectUrlRef.current) {
        URL.revokeObjectURL(logoObjectUrlRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!open) return;

    if (logoObjectUrlRef.current) {
      URL.revokeObjectURL(logoObjectUrlRef.current);
      logoObjectUrlRef.current = null;
    }

    setLogoFile(null);
    setLogoError(null);

    if (company) {
      reset({
        name: company.name ?? "",
        email: company.email ?? "",
        phone: company.phone ?? "",
        serviceTypesText: company.serviceTypes?.[0] || "BILLBOARDS",
        status: company.status ?? "ACTIVE",

        adminFullName: "",
        adminEmail: "",
        adminPhone: "",
        adminPassword: "",
      });

      setLogoPreview(company.logoUrl ?? null);
      return;
    }

    reset(getEmptyValues());
    setLogoPreview(null);
  }, [company, open, reset]);

  if (!open) return null;

  function handleLogoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setLogoError("Only JPEG, PNG, or WebP logos are allowed.");
      return;
    }

    const maxSize = 2 * 1024 * 1024;

    if (file.size > maxSize) {
      setLogoError("Logo must be smaller than 2MB.");
      return;
    }

    if (logoObjectUrlRef.current) {
      URL.revokeObjectURL(logoObjectUrlRef.current);
    }

    const previewUrl = URL.createObjectURL(file);

    logoObjectUrlRef.current = previewUrl;
    setLogoFile(file);
    setLogoPreview(previewUrl);
    setLogoError(null);
  }

  async function onSubmit(values: CompanyFormValues) {
    const serviceTypes = [values.serviceTypesText];

    if (isEdit && company) {
      await updateMutation.mutateAsync({
        companyId: company.id,
        payload: {
          name: values.name,
          email: values.email,
          phone: values.phone,
          status: values.status,
        },
      });

      await updateServicesMutation.mutateAsync({
        companyId: company.id,
        payload: {
          serviceTypes,
        },
      });

      if (logoFile) {
        await uploadLogoMutation.mutateAsync({
          companyId: company.id,
          file: logoFile,
        });
      }

      onClose();
      return;
    }

    const payload: CreateCompanyWithAdminPayload = {
      name: values.name,
      email: values.email,
      phone: values.phone,
      serviceTypes,
      admin: {
        fullName: values.adminFullName,
        email: values.adminEmail,
        phone: values.adminPhone,
        password: values.adminPassword,
      },
    };

    const created = await createMutation.mutateAsync(payload);

    if (logoFile && created.company?.id) {
      await uploadLogoMutation.mutateAsync({
        companyId: created.company.id,
        file: logoFile,
      });
    }

    onClose();
  }

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto px-4 py-6">
      <button
        type="button"
        aria-label="Close modal"
        onClick={onClose}
        className="fixed inset-0 bg-[#071527]/62 backdrop-blur-sm"
      />

      <div className="relative z-10 flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-[1.65rem] border border-slate-200 bg-white shadow-2xl shadow-[#071527]/25">
        <header className="shrink-0 border-b border-slate-200 bg-white px-5 py-4 sm:px-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-[1rem] bg-[#122B4E] text-white shadow-md shadow-[#122B4E]/15">
                {logoPreview ? (
                  <img
                    src={logoPreview}
                    alt="Company logo"
                    className="h-full w-full bg-white object-contain p-1.5"
                  />
                ) : (
                  <Building2 className="h-6 w-6" />
                )}
              </div>

              <div className="min-w-0">
                <p className="text-[11px] font-black uppercase tracking-[0.24em] text-[#F5A623]">
                  {isEdit ? "Edit Company" : "New Company"}
                </p>

                <h2 className="mt-1 text-2xl font-black tracking-tight text-[#071527]">
                  {isEdit
                    ? "Update company details"
                    : "Create company with admin"}
                </h2>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-[#60728D]">
                  {isEdit
                    ? "Update company profile, logo, contact information, service access, and account status."
                    : "Create the partner company, upload its logo, and create its Company Admin account in one workflow."}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F4F7FB] text-[#122B4E] transition hover:bg-red-50 hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-60"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        <form
          id="company-form"
          onSubmit={handleSubmit(onSubmit)}
          className="sela-scrollbar min-h-0 flex-1 overflow-y-auto bg-[#F6F8FB] p-4 sm:p-5"
        >
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
            <section className="rounded-[1.35rem] border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <SectionHeader
                icon={<Building2 className="h-5 w-5" />}
                title="Company details"
                description="Basic company profile, logo, and service access."
              />

              <div className="mt-5">
                <LogoUploadField
                  logoPreview={logoPreview}
                  logoFile={logoFile}
                  logoError={logoError}
                  companyName={watchedCompanyName || company?.name || "Company"}
                  onChange={handleLogoChange}
                />
              </div>

              <div className="mt-5 grid gap-4">
                <InputField
                  label="Company name"
                  icon={<Building2 className="h-4 w-4" />}
                  placeholder="Sila Media Partner"
                  error={errors.name?.message}
                  inputProps={register("name", {
                    required: "Company name is required",
                  })}
                />

                <div className="grid gap-4 md:grid-cols-2">
                  <InputField
                    label="Company email"
                    type="email"
                    icon={<Mail className="h-4 w-4" />}
                    placeholder="partner@example.com"
                    error={errors.email?.message}
                    inputProps={register("email", {
                      required: "Company email is required",
                    })}
                  />

                  <InputField
                    label="Company phone"
                    icon={<Phone className="h-4 w-4" />}
                    placeholder="+963900000001"
                    error={errors.phone?.message}
                    inputProps={register("phone", {
                      required: "Company phone is required",
                    })}
                  />
                </div>

                <div>
                  <SelectField
                    label="Service type"
                    value={serviceTypesText}
                    onChange={(value) =>
                      setValue("serviceTypesText", value as ServiceType, {
                        shouldDirty: true,
                        shouldValidate: true,
                      })
                    }
                    placeholder="Select service type"
                    options={serviceTypeOptions}
                  />

                  {isEdit && (
                    <p className="mt-2 text-xs font-semibold text-[#60728D]">
                      Service access can be changed here.
                    </p>
                  )}

                  {errors.serviceTypesText && (
                    <p className="mt-2 text-xs font-semibold text-red-500">
                      {errors.serviceTypesText.message}
                    </p>
                  )}
                </div>
              </div>
            </section>

            {isEdit ? (
              <section className="rounded-[1.35rem] border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                <SectionHeader
                  icon={<CheckCircle2 className="h-5 w-5" />}
                  title="Company status"
                  description="Control whether this partner company can operate inside the platform."
                  tone="navy"
                />

                <div className="mt-5 grid gap-4">
                  <SelectField
                    label="Status"
                    value={status || "ACTIVE"}
                    onChange={(value) =>
                      setValue("status", value, {
                        shouldDirty: true,
                        shouldValidate: true,
                      })
                    }
                    placeholder="Select company status"
                    options={statusOptions}
                  />

                  <div className="rounded-[1rem] border border-[#F5A623]/30 bg-[#FFF8EA] p-4">
                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[0.85rem] bg-[#F5A623] text-[#071527]">
                        <ShieldCheck className="h-4 w-4" />
                      </div>

                      <div>
                        <h4 className="text-sm font-black text-[#071527]">
                          Account access
                        </h4>

                        <p className="mt-1 text-sm leading-6 text-[#60728D]">
                          Passwords are not edited from this dialog. This form
                          only updates company profile, logo, services, and
                          status.
                        </p>
                      </div>
                    </div>
                  </div>

                  <SummaryCard
                    title="Current company"
                    rows={[
                      {
                        label: "Name",
                        value: company?.name || "—",
                      },
                      {
                        label: "Email",
                        value: company?.email || "—",
                      },
                      {
                        label: "Logo",
                        value: company?.logoUrl ? "Uploaded" : "Not uploaded",
                      },
                      {
                        label: "Status",
                        value: company?.status || "ACTIVE",
                      },
                    ]}
                  />
                </div>
              </section>
            ) : (
              <section className="rounded-[1.35rem] border border-[#F5A623]/30 bg-[#FFF8EA] p-4 shadow-sm sm:p-5">
                <SectionHeader
                  icon={<ShieldCheck className="h-5 w-5" />}
                  title="Company admin"
                  description="This account will manage the company dashboard."
                  tone="orange"
                />

                <div className="mt-5 grid gap-4">
                  <InputField
                    label="Admin full name"
                    icon={<UserRound className="h-4 w-4" />}
                    placeholder="Company Admin"
                    error={errors.adminFullName?.message}
                    inputProps={register("adminFullName", {
                      required: "Admin full name is required",
                    })}
                  />

                  <InputField
                    label="Admin email"
                    type="email"
                    icon={<Mail className="h-4 w-4" />}
                    placeholder="company.admin@example.com"
                    error={errors.adminEmail?.message}
                    inputProps={register("adminEmail", {
                      required: "Admin email is required",
                    })}
                  />

                  <InputField
                    label="Admin phone"
                    icon={<Phone className="h-4 w-4" />}
                    placeholder="+963900000002"
                    error={errors.adminPhone?.message}
                    inputProps={register("adminPhone", {
                      required: "Admin phone is required",
                    })}
                  />

                  <InputField
                    label="Admin password"
                    type="password"
                    icon={<KeyRound className="h-4 w-4" />}
                    placeholder="Admin123456!"
                    error={errors.adminPassword?.message}
                    inputProps={register("adminPassword", {
                      required: "Admin password is required",
                      minLength: {
                        value: 8,
                        message: "Password must be at least 8 characters",
                      },
                    })}
                  />

                  <div className="rounded-[1rem] border border-white/80 bg-white/70 p-4">
                    <p className="text-sm font-black text-[#122B4E]">
                      One-step creation
                    </p>

                    <p className="mt-1 text-sm leading-6 text-[#60728D]">
                      The company and admin account will be created first, then
                      the selected logo will be uploaded automatically.
                    </p>
                  </div>
                </div>
              </section>
            )}
          </div>
        </form>

        <footer className="shrink-0 border-t border-slate-200 bg-white px-5 py-4 sm:px-6">
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="h-12 rounded-[1rem] border border-slate-200 bg-white px-6 text-sm font-black text-[#122B4E] shadow-sm transition hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-60"
            >
              Cancel
            </button>

            <button
              type="submit"
              form="company-form"
              disabled={isPending}
              className="flex h-12 items-center justify-center gap-2 rounded-[1rem] bg-[#122B4E] px-6 text-sm font-black text-white shadow-md shadow-[#122B4E]/18 transition hover:-translate-y-0.5 hover:bg-[#0d213d] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEdit ? "Save changes" : "Create company & admin"}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}

function getEmptyValues(): CompanyFormValues {
  return {
    name: "",
    email: "",
    phone: "",
    serviceTypesText: "BILLBOARDS",
    status: "ACTIVE",

    adminFullName: "",
    adminEmail: "",
    adminPhone: "",
    adminPassword: "",
  };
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
  tone?: "navy" | "orange";
}) {
  return (
    <div className="flex items-start gap-3">
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[1rem] shadow-sm ${
          tone === "orange"
            ? "bg-[#F5A623] text-[#071527]"
            : "bg-[#122B4E] text-white"
        }`}
      >
        {icon}
      </div>

      <div className="min-w-0">
        <h3 className="text-base font-black text-[#071527]">{title}</h3>

        <p className="mt-1 text-sm leading-6 text-[#60728D]">{description}</p>
      </div>
    </div>
  );
}

function LogoUploadField({
  logoPreview,
  logoFile,
  logoError,
  companyName,
  onChange,
}: {
  logoPreview: string | null;
  logoFile: File | null;
  logoError: string | null;
  companyName: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <div>
      <span className="mb-2 block text-sm font-black text-[#122B4E]">
        Company logo
      </span>

      <div className="rounded-[1.25rem] border border-slate-200 bg-[#F8FAFC] p-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-[1.35rem] border border-white bg-white text-[#122B4E] shadow-sm">
            {logoPreview ? (
              <img
                src={logoPreview}
                alt={`${companyName} logo preview`}
                className="h-full w-full object-contain p-2"
              />
            ) : (
              <ImageIcon className="h-8 w-8 text-[#7B8EA8]" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-sm font-black text-[#071527]">
              Upload partner logo
            </p>

            <p className="mt-1 text-sm leading-6 text-[#60728D]">
              JPEG, PNG, or WebP. Recommended square logo, max 2MB.
            </p>

            {logoFile && (
              <p className="mt-2 truncate text-xs font-bold text-[#122B4E]">
                Selected: {logoFile.name}
              </p>
            )}

            <div className="mt-3">
              <input
                id="company-logo-upload"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={onChange}
                className="sr-only"
              />

              <label
                htmlFor="company-logo-upload"
                className="inline-flex cursor-pointer items-center gap-2 rounded-[1rem] bg-[#122B4E] px-4 py-2.5 text-sm font-black text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#0d213d]"
              >
                <UploadCloud className="h-4 w-4" />
                Choose logo
              </label>
            </div>
          </div>
        </div>
      </div>

      {logoError && (
        <p className="mt-2 text-xs font-semibold text-red-500">{logoError}</p>
      )}
    </div>
  );
}

function InputField({
  label,
  error,
  type = "text",
  placeholder,
  icon,
  inputProps,
}: {
  label: string;
  error?: string;
  type?: string;
  placeholder?: string;
  icon?: ReactNode;
  inputProps: UseFormRegisterReturn;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-black text-[#122B4E]">
        {label}
      </span>

      <div
        className={`flex h-12 items-center gap-3 rounded-[1rem] border bg-white px-4 transition focus-within:ring-4 ${
          error
            ? "border-red-200 focus-within:border-red-400 focus-within:ring-red-500/10"
            : "border-slate-200 focus-within:border-[#F5A623] focus-within:ring-[#F5A623]/10"
        }`}
      >
        {icon && <span className="shrink-0 text-[#7B8EA8]">{icon}</span>}

        <input
          {...inputProps}
          type={type}
          placeholder={placeholder}
          className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-[#071527] outline-none placeholder:text-[#94A3B8]"
        />
      </div>

      {error && (
        <p className="mt-2 text-xs font-semibold text-red-500">{error}</p>
      )}
    </label>
  );
}

function SummaryCard({
  title,
  rows,
}: {
  title: string;
  rows: Array<{
    label: string;
    value: string;
  }>;
}) {
  return (
    <div className="rounded-[1rem] border border-slate-200 bg-[#F8FAFC] p-4">
      <p className="text-sm font-black text-[#071527]">{title}</p>

      <div className="mt-3 grid gap-2">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between gap-4 rounded-[0.85rem] bg-white px-3 py-2"
          >
            <span className="text-xs font-black uppercase tracking-[0.14em] text-[#7B8EA8]">
              {row.label}
            </span>

            <span className="max-w-[190px] truncate text-sm font-black text-[#122B4E]">
              {row.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
