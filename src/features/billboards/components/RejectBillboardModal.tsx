"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Loader2, X } from "lucide-react";
import type { Billboard } from "@/types/billboard";
import { useRejectBillboardMutation } from "../admin-billboards.hooks";

type RejectFormValues = {
  reason: string;
};

type RejectBillboardModalProps = {
  open: boolean;
  onClose: () => void;
  billboard?: Billboard | null;
};

export function RejectBillboardModal({
  open,
  onClose,
  billboard,
}: RejectBillboardModalProps) {
  const rejectMutation = useRejectBillboardMutation();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<RejectFormValues>({
    defaultValues: {
      reason: "",
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        reason: "",
      });
    }
  }, [open, reset]);

  if (!open || !billboard) return null;

  const selectedBillboard = billboard;

  async function onSubmit(values: RejectFormValues) {
    await rejectMutation.mutateAsync({
      billboardId: selectedBillboard.id,
      payload: {
        reason: values.reason,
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

      <div className="sela-glass relative z-10 w-full max-w-lg rounded-4xl p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.22em] text-red-500">
              Reject Billboard
            </p>

            <h2 className="mt-2 text-2xl font-black text-[#071527]">
              Send listing back to partner
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Add a clear reason for rejecting{" "}
              <span className="font-bold text-[#122B4E]">
                {selectedBillboard.title}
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
              Rejection reason
            </span>

            <textarea
              {...register("reason", {
                required: "Rejection reason is required",
                minLength: {
                  value: 8,
                  message: "Reason must be at least 8 characters",
                },
              })}
              rows={5}
              className="w-full resize-none rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-sm font-medium outline-none transition focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10"
              placeholder="Please improve listing details and upload clearer media."
            />

            {errors.reason && (
              <p className="mt-2 text-xs font-medium text-red-500">
                {errors.reason.message}
              </p>
            )}
          </label>

          <button
            type="submit"
            disabled={rejectMutation.isPending}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-red-500 px-5 py-4 text-sm font-bold text-white shadow-xl shadow-red-500/20 transition hover:-translate-y-0.5 hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {rejectMutation.isPending && (
              <Loader2 className="h-4 w-4 animate-spin" />
            )}
            Reject billboard
          </button>
        </form>
      </div>
    </div>
  );
}
