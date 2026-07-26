"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import {
  CheckCircle2,
  Edit3,
  HardHat,
  KeyRound,
  Loader2,
  Mail,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserRound,
  Users,
  X,
} from "lucide-react";

import { DashboardShell } from "@/components/layout/DashboardShell";
import { ServiceGuardLoader } from "@/components/auth/ServiceGuardLoader";
import { GlassCard } from "@/components/ui/GlassCard";
import { StatCard } from "@/components/ui/StatCard";
import { SelectField } from "@/components/ui/SelectField";
import { useRequireCompanyService } from "@/hooks/useRequireCompanyService";
import type { InstallerUser, UserStatus } from "@/types/user";
import {
  useCreatePartnerInstallerMutation,
  useDeletePartnerInstallerMutation,
  usePartnerInstallersQuery,
  useUpdatePartnerInstallerMutation,
} from "@/features/installers/partner-installers.hooks";

type InstallerFormValues = {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  status: UserStatus;
};

type InstallerStatusFilter = "ALL" | "ACTIVE" | "INACTIVE" | "SUSPENDED";

const statusOptions = [
  {
    label: "Active",
    value: "ACTIVE",
    description: "Installer can access the platform normally",
  },
  {
    label: "Inactive",
    value: "INACTIVE",
    description: "Installer account is temporarily disabled",
  },
  {
    label: "Suspended",
    value: "SUSPENDED",
    description: "Installer access is restricted",
  },
];

export default function PartnerInstallersPage() {
  const serviceGuard = useRequireCompanyService("BILLBOARDS");

  const [page] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<InstallerStatusFilter>("ALL");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedInstaller, setSelectedInstaller] =
    useState<InstallerUser | null>(null);

  const installersQuery = usePartnerInstallersQuery({
    page,
    limit: 100,
  });

  const deleteMutation = useDeletePartnerInstallerMutation();

  const installers = installersQuery.data?.data ?? [];
  const meta = installersQuery.data?.meta;

  const counts = useMemo(() => {
    const active = installers.filter(
      (installer) => normalizeStatus(installer.status) === "ACTIVE",
    ).length;

    const inactive = installers.filter(
      (installer) => normalizeStatus(installer.status) === "INACTIVE",
    ).length;

    const suspended = installers.filter(
      (installer) => normalizeStatus(installer.status) === "SUSPENDED",
    ).length;

    return {
      total: meta?.total ?? installers.length,
      active,
      inactive,
      suspended,
    };
  }, [installers, meta?.total]);

  const filteredInstallers = useMemo(() => {
    const value = search.trim().toLowerCase();

    return installers.filter((installer) => {
      const normalized = normalizeStatus(installer.status);

      const matchesStatus =
        statusFilter === "ALL" ? true : normalized === statusFilter;

      if (!matchesStatus) return false;

      if (!value) return true;

      return [
        installer.id,
        installer.fullName,
        installer.email,
        installer.phone,
        installer.status,
        installer.company?.name,
        installer.companyId,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(value);
    });
  }, [installers, search, statusFilter]);

  if (serviceGuard.isChecking) {
    return <ServiceGuardLoader title="Installers" />;
  }

  function openCreateModal() {
    setSelectedInstaller(null);
    setIsFormOpen(true);
  }

  function openEditModal(installer: InstallerUser) {
    setSelectedInstaller(installer);
    setIsFormOpen(true);
  }

  async function handleDelete(installer: InstallerUser) {
    const confirmed = window.confirm(
      `Delete installer "${installer.fullName}"?`,
    );

    if (!confirmed) return;

    await deleteMutation.mutateAsync(installer.id);
  }

  return (
    <DashboardShell
      variant="partner"
      title="Installers"
      description="Create and manage installer accounts for billboard installation tasks."
    >
      <InstallerFormModal
        open={isFormOpen}
        installer={selectedInstaller}
        onClose={() => {
          setIsFormOpen(false);
          setSelectedInstaller(null);
        }}
      />

      <div className="space-y-4">
        <section className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
          <StatCard
            title="Total Installers"
            value={String(counts.total)}
            description="Worker accounts"
            icon={Users}
            tone="navy"
          />

          <StatCard
            title="Active"
            value={String(counts.active)}
            description="Can access"
            icon={CheckCircle2}
            tone="green"
          />

          <StatCard
            title="Inactive"
            value={String(counts.inactive)}
            description="Disabled"
            icon={ShieldCheck}
            tone="orange"
          />

          <StatCard
            title="Suspended"
            value={String(counts.suspended)}
            description="Restricted"
            icon={HardHat}
            tone="blue"
          />

          <StatCard
            title="Visible"
            value={String(filteredInstallers.length)}
            description="Current view"
            icon={Search}
            tone="navy"
          />

          <StatCard
            title="Role"
            value="Installer"
            description="Field workers"
            icon={UserRound}
            tone="green"
          />
        </section>

        <GlassCard className="overflow-hidden rounded-[1.6rem] p-0">
          <section className="border-b border-slate-200/70 px-4 py-5 sm:px-5">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
              <div className="max-w-3xl">
                <p className="text-[11px] font-black uppercase tracking-[0.3em] text-[#F5A623]">
                  Installer Directory
                </p>

                <h2 className="mt-2 text-2xl font-black tracking-tight text-[#071527]">
                  Manage installation workers
                </h2>

                <p className="mt-1 text-sm leading-6 text-[#60728D]">
                  Create installer accounts, update their access status, and
                  keep your field team ready for installation assignments.
                </p>
              </div>

              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex w-full items-center justify-center gap-2 rounded-[1rem] bg-[#122B4E] px-5 py-3 text-sm font-black text-white shadow-lg shadow-[#122B4E]/20 transition hover:-translate-y-0.5 hover:bg-[#0d213d] sm:w-fit"
              >
                <Plus className="h-4 w-4" />
                New installer
              </button>
            </div>

            <div className="mt-5 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex min-h-12 items-center gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 shadow-sm transition focus-within:border-[#F5A623]/50 xl:w-[560px]">
                <Search className="h-5 w-5 shrink-0 text-slate-400" />

                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by name, email, phone, company, or status..."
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

              <div className="flex gap-2 overflow-x-auto pb-1 xl:pb-0">
                <FilterChip
                  label="All"
                  value={counts.total}
                  active={statusFilter === "ALL"}
                  onClick={() => setStatusFilter("ALL")}
                />

                <FilterChip
                  label="Active"
                  value={counts.active}
                  active={statusFilter === "ACTIVE"}
                  onClick={() => setStatusFilter("ACTIVE")}
                />

                <FilterChip
                  label="Inactive"
                  value={counts.inactive}
                  active={statusFilter === "INACTIVE"}
                  onClick={() => setStatusFilter("INACTIVE")}
                />

                <FilterChip
                  label="Suspended"
                  value={counts.suspended}
                  active={statusFilter === "SUSPENDED"}
                  onClick={() => setStatusFilter("SUSPENDED")}
                />
              </div>
            </div>
          </section>

          <section className="bg-white/45 p-3 sm:p-4">
            <div className="overflow-hidden rounded-[1.35rem] border border-slate-200/80 bg-white">
              {installersQuery.isLoading && (
                <StateBlock>
                  <LoadingBox label="Loading installers..." />
                </StateBlock>
              )}

              {installersQuery.isError && (
                <StateBlock>
                  <ErrorBox
                    title="Could not load installers"
                    description="Make sure the backend is running and your Company Admin token is valid."
                  />
                </StateBlock>
              )}

              {!installersQuery.isLoading &&
                !installersQuery.isError &&
                filteredInstallers.length === 0 && (
                  <StateBlock>
                    <EmptyBox
                      icon={<HardHat className="h-7 w-7" />}
                      title="No installers found"
                      description="Create your first installer account to start assigning installation tasks."
                    />
                  </StateBlock>
                )}

              {!installersQuery.isLoading &&
                !installersQuery.isError &&
                filteredInstallers.length > 0 && (
                  <>
                    <div className="hidden overflow-x-auto lg:block">
                      <table className="w-full min-w-[980px] text-left">
                        <thead>
                          <tr className="border-b border-slate-100 bg-[#F7F9FC]">
                            <TableHead>Installer</TableHead>
                            <TableHead>Contact</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Company</TableHead>
                            <TableHead align="right">Actions</TableHead>
                          </tr>
                        </thead>

                        <tbody>
                          {filteredInstallers.map((installer) => (
                            <tr
                              key={installer.id}
                              className="border-b border-slate-100 transition hover:bg-[#F8FAFC] last:border-b-0"
                            >
                              <td className="px-4 py-4">
                                <div className="flex items-center gap-3">
                                  <Avatar name={installer.fullName} />

                                  <div className="min-w-0">
                                    <p className="line-clamp-1 font-black text-[#071527]">
                                      {installer.fullName || "Installer"}
                                    </p>

                                    <p className="mt-1 text-xs font-semibold text-slate-500">
                                      ID: {installer.id.slice(0, 8)}
                                    </p>
                                  </div>
                                </div>
                              </td>

                              <td className="px-4 py-4">
                                <p className="break-all text-sm font-bold text-[#122B4E]">
                                  {installer.email}
                                </p>

                                <p className="mt-1 text-sm font-semibold text-slate-500">
                                  {installer.phone || "No phone"}
                                </p>
                              </td>

                              <td className="px-4 py-4">
                                <StatusBadge
                                  status={installer.status || "ACTIVE"}
                                />
                              </td>

                              <td className="px-4 py-4">
                                <p className="max-w-[240px] truncate text-sm font-bold text-[#122B4E]">
                                  {installer.company?.name ||
                                    installer.companyId ||
                                    "—"}
                                </p>
                              </td>

                              <td className="px-4 py-4">
                                <div className="flex justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(installer)}
                                    className="flex h-10 w-10 items-center justify-center rounded-[0.9rem] border border-slate-200 bg-white text-[#122B4E] transition hover:-translate-y-0.5 hover:border-[#F5A623] hover:shadow-sm"
                                    aria-label="Edit installer"
                                  >
                                    <Edit3 className="h-4 w-4" />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleDelete(installer)}
                                    disabled={deleteMutation.isPending}
                                    className="flex h-10 w-10 items-center justify-center rounded-[0.9rem] border border-red-100 bg-red-50 text-red-500 transition hover:-translate-y-0.5 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
                                    aria-label="Delete installer"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="grid gap-3 p-3 lg:hidden">
                      {filteredInstallers.map((installer) => (
                        <InstallerMobileCard
                          key={installer.id}
                          installer={installer}
                          deleting={deleteMutation.isPending}
                          onEdit={() => openEditModal(installer)}
                          onDelete={() => handleDelete(installer)}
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

function InstallerMobileCard({
  installer,
  deleting,
  onEdit,
  onDelete,
}: {
  installer: InstallerUser;
  deleting: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <article className="rounded-[1.25rem] border border-slate-200/80 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={installer.fullName} />

          <div className="min-w-0">
            <h3 className="truncate font-black text-[#071527]">
              {installer.fullName || "Installer"}
            </h3>

            <p className="mt-1 text-xs font-semibold text-slate-500">
              ID: {installer.id.slice(0, 8)}
            </p>
          </div>
        </div>

        <StatusBadge status={installer.status || "ACTIVE"} />
      </div>

      <div className="mt-4 grid gap-3 rounded-2xl bg-[#F8FAFC] p-3 sm:grid-cols-2">
        <InfoBlock label="Email" value={installer.email} />
        <InfoBlock label="Phone" value={installer.phone || "No phone"} />
        <InfoBlock
          label="Company"
          value={installer.company?.name || installer.companyId || "—"}
        />
        <InfoBlock label="Role" value="INSTALLER" />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onEdit}
          className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-bold text-[#122B4E] transition hover:border-[#F5A623]"
        >
          <Edit3 className="h-4 w-4" />
          Edit
        </button>

        <button
          type="button"
          onClick={onDelete}
          disabled={deleting}
          className="flex items-center justify-center gap-2 rounded-2xl border border-red-100 bg-red-50 px-3 py-2.5 text-sm font-bold text-red-500 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Trash2 className="h-4 w-4" />
          Delete
        </button>
      </div>
    </article>
  );
}

function InstallerFormModal({
  open,
  onClose,
  installer,
}: {
  open: boolean;
  onClose: () => void;
  installer?: InstallerUser | null;
}) {
  const isEdit = Boolean(installer);

  const createMutation = useCreatePartnerInstallerMutation();
  const updateMutation = useUpdatePartnerInstallerMutation();

  const isPending = createMutation.isPending || updateMutation.isPending;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<InstallerFormValues>({
    defaultValues: getEmptyInstallerValues(),
  });

  const status = watch("status");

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
    if (!open) return;

    if (installer) {
      reset({
        fullName: installer.fullName ?? "",
        email: installer.email ?? "",
        phone: installer.phone ?? "",
        password: "",
        status: installer.status ?? "ACTIVE",
      });

      return;
    }

    reset(getEmptyInstallerValues());
  }, [installer, open, reset]);

  if (!open) return null;

  async function onSubmit(values: InstallerFormValues) {
    if (isEdit && installer) {
      await updateMutation.mutateAsync({
        installerUserId: installer.id,
        payload: {
          fullName: values.fullName.trim(),
          email: values.email.trim(),
          phone: values.phone.trim(),
          status: values.status,
        },
      });

      onClose();
      return;
    }

    await createMutation.mutateAsync({
      fullName: values.fullName.trim(),
      email: values.email.trim(),
      phone: values.phone.trim(),
      password: values.password,
    });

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

      <div className="relative z-10 flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-[1.65rem] border border-slate-200 bg-white shadow-2xl shadow-[#071527]/25">
        <header className="shrink-0 border-b border-slate-200 bg-white px-5 py-4 sm:px-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[1rem] bg-[#122B4E] text-white shadow-md shadow-[#122B4E]/15">
                <HardHat className="h-6 w-6" />
              </div>

              <div className="min-w-0">
                <p className="text-[11px] font-black uppercase tracking-[0.24em] text-[#F5A623]">
                  {isEdit ? "Edit Installer" : "New Installer"}
                </p>

                <h2 className="mt-1 text-2xl font-black tracking-tight text-[#071527]">
                  {isEdit
                    ? "Update installer account"
                    : "Create installer account"}
                </h2>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-[#60728D]">
                  {isEdit
                    ? "Update worker profile information and account status."
                    : "Create an installer login account linked to your company."}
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

        <form
          id="installer-form"
          onSubmit={handleSubmit(onSubmit)}
          className="sela-scrollbar min-h-0 flex-1 overflow-y-auto bg-[#F6F8FB] p-4 sm:p-5"
        >
          <section className="rounded-[1.35rem] border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <SectionHeader
              icon={<UserRound className="h-5 w-5" />}
              title="Installer details"
              description={
                isEdit
                  ? "Edit the installer basic account information."
                  : "Add a new installer profile and login credentials."
              }
            />

            <div className="mt-5 grid gap-4">
              <InputField
                label="Full name"
                icon={<UserRound className="h-4 w-4" />}
                placeholder="Installer Name"
                error={errors.fullName?.message}
                inputProps={register("fullName", {
                  required: "Full name is required",
                })}
              />

              <div className="grid gap-4 md:grid-cols-2">
                <InputField
                  label="Email"
                  type="email"
                  icon={<Mail className="h-4 w-4" />}
                  placeholder="installer@company.com"
                  error={errors.email?.message}
                  inputProps={register("email", {
                    required: "Email is required",
                  })}
                />

                <InputField
                  label="Phone"
                  icon={<Phone className="h-4 w-4" />}
                  placeholder="+963900000000"
                  error={errors.phone?.message}
                  inputProps={register("phone", {
                    required: "Phone is required",
                  })}
                />
              </div>

              {!isEdit && (
                <InputField
                  label="Password"
                  type="password"
                  icon={<KeyRound className="h-4 w-4" />}
                  placeholder="Installer123!"
                  error={errors.password?.message}
                  inputProps={register("password", {
                    required: "Password is required",
                    minLength: {
                      value: 8,
                      message: "Password must be at least 8 characters",
                    },
                  })}
                />
              )}

              {isEdit && (
                <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_270px] md:items-start">
                  <SelectField
                    label="Status"
                    value={status || "ACTIVE"}
                    onChange={(value) =>
                      setValue("status", value as UserStatus, {
                        shouldDirty: true,
                        shouldValidate: true,
                      })
                    }
                    placeholder="Select installer status"
                    options={statusOptions}
                  />

                  <HintCard
                    title="Account status"
                    text="This controls whether the installer can access their task dashboard."
                  />
                </div>
              )}

              {!isEdit && (
                <HintCard
                  title="Installer login"
                  text="After creation, the installer can sign in using this email and password from the installer dashboard."
                />
              )}
            </div>
          </section>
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
              form="installer-form"
              disabled={isPending}
              className="flex h-12 items-center justify-center gap-2 rounded-[1rem] bg-[#122B4E] px-6 text-sm font-black text-white shadow-md shadow-[#122B4E]/18 transition hover:-translate-y-0.5 hover:bg-[#0d213d] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEdit ? "Save changes" : "Create installer"}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}

function getEmptyInstallerValues(): InstallerFormValues {
  return {
    fullName: "",
    email: "",
    phone: "",
    password: "",
    status: "ACTIVE",
  };
}

function FilterChip({
  label,
  value,
  active,
  onClick,
}: {
  label: string;
  value: number;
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
      {label}{" "}
      <span className={active ? "text-white/70" : "text-[#60728D]"}>
        {value}
      </span>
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
      <h3 className="text-xl font-black text-[#071527]">{title}</h3>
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

function Avatar({ name }: { name?: string }) {
  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#122B4E] text-sm font-black text-white shadow-sm">
      {name?.charAt(0)?.toUpperCase() || "I"}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const normalized = normalizeStatus(status);

  const className =
    normalized === "ACTIVE"
      ? "bg-emerald-500/10 text-emerald-700"
      : normalized === "SUSPENDED"
        ? "bg-red-500/10 text-red-600"
        : "bg-[#F5A623]/15 text-[#122B4E]";

  return (
    <span
      className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-black ${className}`}
    >
      {formatEnumLabel(status)}
    </span>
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
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[1rem] bg-[#122B4E] text-white shadow-sm">
        {icon}
      </div>

      <div className="min-w-0">
        <h3 className="text-base font-black text-[#071527]">{title}</h3>
        <p className="mt-1 text-sm leading-6 text-[#60728D]">{description}</p>
      </div>
    </div>
  );
}

function HintCard({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-[1rem] border border-[#F5A623]/30 bg-[#FFF8EA] p-4">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[0.85rem] bg-[#F5A623] text-[#071527]">
          <ShieldCheck className="h-4 w-4" />
        </div>

        <div>
          <h4 className="text-sm font-black text-[#071527]">{title}</h4>
          <p className="mt-1 text-sm leading-6 text-[#60728D]">{text}</p>
        </div>
      </div>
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
  inputProps: Record<string, unknown>;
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

function normalizeStatus(status?: string | null) {
  return (status || "ACTIVE").toUpperCase();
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
