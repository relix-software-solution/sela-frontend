"use client";

import { useEffect, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import {
  KeyRound,
  Loader2,
  Mail,
  Phone,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";

import { SelectField } from "@/components/ui/SelectField";
import type { User } from "@/types/user";
import {
  useCreateCustomerMutation,
  useUpdateUserMutation,
} from "../users.hooks";

type UserFormValues = {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  status: string;
};

type UserFormModalProps = {
  open: boolean;
  onClose: () => void;
  user?: User | null;
};

const statusOptions = [
  {
    label: "Active",
    value: "ACTIVE",
    description: "User can access the platform normally",
  },
  {
    label: "Inactive",
    value: "INACTIVE",
    description: "User account is temporarily disabled",
  },
  {
    label: "Suspended",
    value: "SUSPENDED",
    description: "User access is restricted",
  },
];

export function UserFormModal({ open, onClose, user }: UserFormModalProps) {
  const isEdit = Boolean(user);

  const createCustomerMutation = useCreateCustomerMutation();
  const updateUserMutation = useUpdateUserMutation();

  const isPending =
    createCustomerMutation.isPending || updateUserMutation.isPending;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<UserFormValues>({
    defaultValues: getEmptyValues(),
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

    if (user) {
      reset({
        fullName: user.fullName ?? "",
        email: user.email ?? "",
        phone: user.phone ?? "",
        password: "",
        status: user.status ?? "ACTIVE",
      });

      return;
    }

    reset(getEmptyValues());
  }, [open, reset, user]);

  if (!open) return null;

  async function onSubmit(values: UserFormValues) {
    if (isEdit && user) {
      await updateUserMutation.mutateAsync({
        userId: user.id,
        payload: {
          fullName: values.fullName,
          email: values.email,
          phone: values.phone,
          status: values.status,
        },
      });

      onClose();
      return;
    }

    await createCustomerMutation.mutateAsync({
      fullName: values.fullName,
      email: values.email,
      phone: values.phone,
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
                <UserRound className="h-6 w-6" />
              </div>

              <div className="min-w-0">
                <p className="text-[11px] font-black uppercase tracking-[0.24em] text-[#F5A623]">
                  {isEdit ? "Edit User" : "New User"}
                </p>

                <h2 className="mt-1 text-2xl font-black tracking-tight text-[#071527]">
                  {isEdit ? "Update user account" : "Create customer account"}
                </h2>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-[#60728D]">
                  {isEdit
                    ? "Update customer profile information and account status."
                    : "Create a normal customer account. Company admins are created from the Companies page."}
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
          id="user-form"
          onSubmit={handleSubmit(onSubmit)}
          className="sela-scrollbar min-h-0 flex-1 overflow-y-auto bg-[#F6F8FB] p-4 sm:p-5"
        >
          <section className="rounded-[1.35rem] border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <SectionHeader
              icon={<UserRound className="h-5 w-5" />}
              title="User details"
              description={
                isEdit
                  ? "Edit the customer's basic account information."
                  : "Add a new customer profile and login credentials."
              }
            />

            <div className="mt-5 grid gap-4">
              <InputField
                label="Full name"
                icon={<UserRound className="h-4 w-4" />}
                placeholder="Customer User"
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
                  placeholder="customer@example.com"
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
                  placeholder="Customer123!"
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
                  <div>
                    <SelectField
                      label="Status"
                      value={status || "ACTIVE"}
                      onChange={(value) =>
                        setValue("status", value, {
                          shouldDirty: true,
                          shouldValidate: true,
                        })
                      }
                      placeholder="Select user status"
                      options={statusOptions}
                    />
                  </div>

                  <div className="rounded-[1rem] border border-[#F5A623]/30 bg-[#FFF8EA] p-4">
                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[0.85rem] bg-[#F5A623] text-[#071527]">
                        <ShieldCheck className="h-4 w-4" />
                      </div>

                      <div>
                        <h4 className="text-sm font-black text-[#071527]">
                          Account status
                        </h4>

                        <p className="mt-1 text-sm leading-6 text-[#60728D]">
                          This controls whether the user can access the customer
                          area.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {!isEdit && (
                <div className="rounded-[1rem] border border-[#F5A623]/30 bg-[#FFF8EA] p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[0.85rem] bg-[#F5A623] text-[#071527]">
                      <ShieldCheck className="h-4 w-4" />
                    </div>

                    <div>
                      <h4 className="text-sm font-black text-[#071527]">
                        Customer account only
                      </h4>

                      <p className="mt-1 text-sm leading-6 text-[#60728D]">
                        To create a company admin, create the company from the
                        Companies page.
                      </p>
                    </div>
                  </div>
                </div>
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
              form="user-form"
              disabled={isPending}
              className="flex h-12 items-center justify-center gap-2 rounded-[1rem] bg-[#122B4E] px-6 text-sm font-black text-white shadow-md shadow-[#122B4E]/18 transition hover:-translate-y-0.5 hover:bg-[#0d213d] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEdit ? "Save changes" : "Create customer"}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}

function getEmptyValues(): UserFormValues {
  return {
    fullName: "",
    email: "",
    phone: "",
    password: "",
    status: "ACTIVE",
  };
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
