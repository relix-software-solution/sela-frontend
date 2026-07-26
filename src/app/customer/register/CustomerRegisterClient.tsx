"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useCustomerRegisterMutation } from "@/features/customer-auth/customer-auth.hooks";
import { useForm } from "react-hook-form";
import { LockKeyhole, Mail, Phone, UserRound } from "lucide-react";
import { CustomerAuthLayout } from "@/components/public/CustomerAuthLayout";

type CustomerRegisterFormValues = {
  fullName: string;
  email: string;
  phone: string;
  password: string;
};

export default function CustomerRegisterClient() {
  const router = useRouter();
  const registerMutation = useCustomerRegisterMutation();

  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") || "/billboards";
  const billboardId = searchParams.get("billboardId");

  const loginHref = billboardId
    ? `/customer/login?redirect=${encodeURIComponent(
        redirect,
      )}&billboardId=${encodeURIComponent(billboardId)}`
    : `/customer/login?redirect=${encodeURIComponent(redirect)}`;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CustomerRegisterFormValues>({
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      password: "",
    },
  });

  async function onSubmit(values: CustomerRegisterFormValues) {
    await registerMutation.mutateAsync(values);

    if (billboardId) {
      router.push(`${redirect}?billboardId=${billboardId}&booking=1`);
      return;
    }

    router.push(redirect);
  }

  return (
    <CustomerAuthLayout
      title="Create your customer account"
      description="Register once, then request billboard bookings in a smooth and trusted flow."
    >
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="rounded-4xl border border-white/70 bg-white/82 p-5 shadow-xl shadow-[#071527]/8 backdrop-blur-2xl sm:p-6"
      >
        <label className="block">
          <span className="mb-2 block text-sm font-bold text-[#122B4E]">
            Full name
          </span>

          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 transition focus-within:border-[#F5A623] focus-within:ring-4 focus-within:ring-[#F5A623]/10">
            <UserRound className="h-4.5 w-4.5 text-[#7B8EA8]" />

            <input
              {...register("fullName", {
                required: "Full name is required",
              })}
              placeholder="Mohammad Ahmad"
              className="w-full bg-transparent text-sm font-semibold text-[#071527] outline-none placeholder:text-slate-400"
            />
          </div>

          {errors.fullName && (
            <p className="mt-2 text-xs font-medium text-red-500">
              {errors.fullName.message}
            </p>
          )}
        </label>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-2 block text-sm font-bold text-[#122B4E]">
              Email address
            </span>

            <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 transition focus-within:border-[#F5A623] focus-within:ring-4 focus-within:ring-[#F5A623]/10">
              <Mail className="h-4.5 w-4.5 text-[#7B8EA8]" />

              <input
                {...register("email", {
                  required: "Email is required",
                })}
                type="email"
                placeholder="you@example.com"
                className="w-full bg-transparent text-sm font-semibold text-[#071527] outline-none placeholder:text-slate-400"
              />
            </div>

            {errors.email && (
              <p className="mt-2 text-xs font-medium text-red-500">
                {errors.email.message}
              </p>
            )}
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-bold text-[#122B4E]">
              Phone
            </span>

            <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 transition focus-within:border-[#F5A623] focus-within:ring-4 focus-within:ring-[#F5A623]/10">
              <Phone className="h-4.5 w-4.5 text-[#7B8EA8]" />

              <input
                {...register("phone", {
                  required: "Phone is required",
                })}
                placeholder="+963900000000"
                className="w-full bg-transparent text-sm font-semibold text-[#071527] outline-none placeholder:text-slate-400"
              />
            </div>

            {errors.phone && (
              <p className="mt-2 text-xs font-medium text-red-500">
                {errors.phone.message}
              </p>
            )}
          </label>
        </div>

        <label className="mt-4 block">
          <span className="mb-2 block text-sm font-bold text-[#122B4E]">
            Password
          </span>

          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 transition focus-within:border-[#F5A623] focus-within:ring-4 focus-within:ring-[#F5A623]/10">
            <LockKeyhole className="h-4.5 w-4.5 text-[#7B8EA8]" />

            <input
              {...register("password", {
                required: "Password is required",
                minLength: {
                  value: 8,
                  message: "Password must be at least 8 characters",
                },
              })}
              type="password"
              placeholder="At least 8 characters"
              className="w-full bg-transparent text-sm font-semibold text-[#071527] outline-none placeholder:text-slate-400"
            />
          </div>

          {errors.password && (
            <p className="mt-2 text-xs font-medium text-red-500">
              {errors.password.message}
            </p>
          )}
        </label>

        <button
          type="submit"
          disabled={registerMutation.isPending}
          className="mt-6 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-5 text-sm font-black text-white shadow-xl shadow-[#122B4E]/20 transition hover:-translate-y-0.5 hover:bg-[#0d213d] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {registerMutation.isPending && (
            <Loader2 className="h-4 w-4 animate-spin" />
          )}
          Create account and continue
        </button>

        <div className="mt-5 rounded-2xl bg-[#F8FAFC] p-4 text-center">
          <p className="text-sm font-bold text-[#5F7693]">
            Already have an account?
          </p>

          <Link
            href={loginHref}
            className="mt-2 inline-flex text-sm font-black text-[#122B4E] transition hover:text-[#F5A623]"
          >
            Login instead
          </Link>
        </div>
      </form>
    </CustomerAuthLayout>
  );
}
