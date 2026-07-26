import type { LucideIcon } from "lucide-react";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

type StatCardProps = {
  title: string;
  value: string;
  description?: string;
  icon: LucideIcon;
  tone?: "navy" | "orange" | "blue" | "green";
};

const toneClasses = {
  navy: "bg-[#122B4E] text-white shadow-[#122B4E]/20",
  orange: "bg-[#F5A623] text-[#071527] shadow-[#F5A623]/25",
  blue: "bg-[#2D4F7F] text-white shadow-[#2D4F7F]/20",
  green: "bg-emerald-500 text-white shadow-emerald-500/20",
};

export function StatCard({
  title,
  value,
  description,
  icon: Icon,
  tone = "navy",
}: StatCardProps) {
  return (
    <div className="group rounded-[1.25rem] border border-white/70 bg-white/75 p-3.5 shadow-[0_14px_35px_rgba(18,43,78,0.08)] backdrop-blur-xl transition-all duration-300 hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_20px_45px_rgba(18,43,78,0.12)]">
      <div className="flex items-center justify-between gap-3">
        <div
          className={cn(
            "flex h-10 w-10 items-center justify-center rounded-[1rem] shadow-md transition duration-300 group-hover:scale-105",
            toneClasses[tone],
          )}
        >
          <Icon className="h-4.5 w-4.5" />
        </div>

        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F4F7FB] text-[#122B4E] transition group-hover:bg-[#122B4E] group-hover:text-white">
          <ArrowUpRight className="h-3.5 w-3.5" />
        </div>
      </div>

      <div className="mt-3">
        <p className="line-clamp-1 text-xs font-black text-[#2D4F7F]/75">
          {title}
        </p>

        <h3 className="mt-1 text-2xl font-black leading-none tracking-tight text-[#071527]">
          {value}
        </h3>

        {description && (
          <p className="mt-1 line-clamp-1 text-xs font-medium text-slate-500">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}
