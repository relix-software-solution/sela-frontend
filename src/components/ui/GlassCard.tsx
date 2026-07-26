import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type GlassCardProps = {
  children: ReactNode;
  className?: string;
};

export function GlassCard({ children, className }: GlassCardProps) {
  return (
    <div
      className={cn(
        "rounded-[1.5rem] border border-white/70 bg-white/72 p-4 shadow-[0_18px_45px_rgba(18,43,78,0.08)] backdrop-blur-xl transition-all duration-300",
        className,
      )}
    >
      {children}
    </div>
  );
}
