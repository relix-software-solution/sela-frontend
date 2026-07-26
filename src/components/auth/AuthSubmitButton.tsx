import { ArrowRight, Loader2 } from "lucide-react";

export function AuthSubmitButton({
  isPending,
  label,
}: {
  isPending: boolean;
  label: string;
}) {
  return (
    <button
      type="submit"
      disabled={isPending}
      className="group flex h-12 w-full items-center justify-center gap-2 rounded-[1rem] bg-[var(--auth-button)] px-5 text-sm font-black text-white shadow-[0_12px_30px_var(--auth-shadow)] transition duration-200 hover:-translate-y-0.5 hover:brightness-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--auth-accent-soft)] disabled:cursor-not-allowed disabled:translate-y-0 disabled:opacity-65"
    >
      {isPending ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          Please wait...
        </>
      ) : (
        <>
          {label}

          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
        </>
      )}
    </button>
  );
}
