"use client";

import { useId, useState, type InputHTMLAttributes } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";
import { Eye, EyeOff, LockKeyhole } from "lucide-react";

type PasswordFieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "name" | "size" | "type"
> & {
  label: string;
  registration: UseFormRegisterReturn;
  error?: string;
  hint?: string;
};

export function PasswordField({
  label,
  registration,
  error,
  hint,
  className,
  ...inputProps
}: PasswordFieldProps) {
  const [isVisible, setIsVisible] = useState(false);

  const generatedId = useId();
  const inputId = inputProps.id ?? generatedId;
  const descriptionId = `${inputId}-description`;

  return (
    <label htmlFor={inputId} className="block min-w-0">
      <span className="mb-1.5 block text-xs font-black text-[#122B4E] sm:text-sm">
        {label}
      </span>

      <div
        className={`group flex h-11 items-center gap-3 rounded-[0.9rem] border bg-white px-3.5 shadow-sm transition duration-200 focus-within:ring-4 ${
          error
            ? "border-red-300 focus-within:border-red-400 focus-within:ring-red-500/10"
            : "border-slate-200 hover:border-slate-300 focus-within:border-[var(--auth-accent)] focus-within:ring-[var(--auth-accent-soft)]"
        }`}
      >
        <LockKeyhole className="h-4 w-4 shrink-0 text-[#8A9BB1] transition group-focus-within:text-[var(--auth-button)]" />

        <input
          {...registration}
          {...inputProps}
          id={inputId}
          type={isVisible ? "text" : "password"}
          aria-invalid={Boolean(error)}
          aria-describedby={error || hint ? descriptionId : undefined}
          className={`min-w-0 flex-1 bg-transparent text-sm font-semibold text-[#071527] outline-none placeholder:text-[#A0AEC0] disabled:cursor-not-allowed disabled:opacity-60 ${
            className ?? ""
          }`}
        />

        <button
          type="button"
          onClick={() => setIsVisible((value) => !value)}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#8496AD] transition hover:bg-[#F1F5F9] hover:text-[#122B4E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5A623]"
          aria-label={isVisible ? "Hide password" : "Show password"}
          aria-pressed={isVisible}
        >
          {isVisible ? (
            <EyeOff className="h-4 w-4" />
          ) : (
            <Eye className="h-4 w-4" />
          )}
        </button>
      </div>

      {error || hint ? (
        <p
          id={descriptionId}
          className={`mt-1.5 text-[11px] font-semibold leading-4 ${
            error ? "text-red-500" : "text-[#7B8EA8]"
          }`}
        >
          {error ?? hint}
        </p>
      ) : null}
    </label>
  );
}
