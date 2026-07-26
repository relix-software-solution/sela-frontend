"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { KeyRound, Loader2, X } from "lucide-react";
import type { User } from "@/types/user";
import { useChangeUserPasswordMutation } from "../users.hooks";

type PasswordFormValues = {
  password: string;
};

type ChangeUserPasswordModalProps = {
  open: boolean;
  onClose: () => void;
  user?: User | null;
};

export function ChangeUserPasswordModal({
  open,
  onClose,
  user,
}: ChangeUserPasswordModalProps) {
  const changePasswordMutation = useChangeUserPasswordMutation();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PasswordFormValues>({
    defaultValues: {
      password: "",
    },
  });

  useEffect(() => {
    if (open) {
      reset({ password: "" });
    }
  }, [open, reset]);

  if (!open || !user) return null;

  const selectedUser = user;

  async function onSubmit(values: PasswordFormValues) {
    await changePasswordMutation.mutateAsync({
      userId: selectedUser.id,
      payload: {
        password: values.password,
      },
    });

    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <button
        type="button"
        aria-label="Close modal"
        onClick={onClose}
        className="absolute inset-0 bg-[#071527]/45 backdrop-blur-sm"
      />

      <div className="sela-glass relative z-10 w-full max-w-md rounded-4xl p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F5A623]/15 text-[#122B4E]">
              <KeyRound className="h-6 w-6" />
            </div>

            <h2 className="mt-4 text-2xl font-black text-[#071527]">
              Change password
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Set a new password for{" "}
              <span className="font-bold text-[#122B4E]">
                {selectedUser.fullName}
              </span>
              .
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-[#122B4E] shadow-sm"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <label className="block">
            <span className="mb-2 block text-sm font-bold text-[#122B4E]">
              New password
            </span>
            <input
              {...register("password", {
                required: "Password is required",
                minLength: {
                  value: 8,
                  message: "Password must be at least 8 characters",
                },
              })}
              type="password"
              className="w-full rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-sm font-medium outline-none transition focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10"
              placeholder="Admin123456!"
            />

            {errors.password && (
              <p className="mt-2 text-xs font-medium text-red-500">
                {errors.password.message}
              </p>
            )}
          </label>

          <button
            type="submit"
            disabled={changePasswordMutation.isPending}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#122B4E] px-5 py-4 text-sm font-bold text-white shadow-xl shadow-[#122B4E]/20 transition hover:-translate-y-0.5 hover:bg-[#0d213d] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {changePasswordMutation.isPending && (
              <Loader2 className="h-4 w-4 animate-spin" />
            )}
            Update password
          </button>
        </form>
      </div>
    </div>
  );
}
