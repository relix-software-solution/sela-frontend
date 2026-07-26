import { Loader2, ShieldCheck } from "lucide-react";

export function AuthPageLoader({
  label = "Preparing secure access...",
}: {
  label?: string;
}) {
  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-[#F4F7FB] px-4">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#F5A623]/20 blur-3xl" />
        <div className="absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-[#2D4F7F]/20 blur-3xl" />
      </div>

      <div className="relative flex items-center gap-3 rounded-[1.4rem] border border-white/75 bg-white/80 px-5 py-4 shadow-xl shadow-[#071527]/10 backdrop-blur-2xl">
        <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#122B4E] text-white">
          <ShieldCheck className="h-5 w-5" />
        </span>

        <div>
          <p className="text-sm font-black text-[#122B4E]">SELA</p>

          <div className="mt-0.5 flex items-center gap-2 text-xs font-semibold text-[#64748B]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            {label}
          </div>
        </div>
      </div>
    </main>
  );
}
