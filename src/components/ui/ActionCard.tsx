import type { LucideIcon } from "lucide-react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

type ActionCardProps = {
  title: string;
  description: string;
  icon: LucideIcon;
  className?: string;
};

export function ActionCard({
  title,
  description,
  icon: Icon,
  className,
}: ActionCardProps) {
  return (
    <button
      className={cn(
        "group w-full rounded-[1.5rem] border border-white/80 bg-white/65 p-4 text-left shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#F5A623]/40 hover:bg-white/90 hover:shadow-lg sm:p-5",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#122B4E] text-white shadow-sm">
          <Icon className="h-5 w-5" />
        </div>

        <ArrowRight className="h-5 w-5 text-[#2D4F7F] transition-transform duration-300 group-hover:translate-x-1" />
      </div>

      <h3 className="mt-4 text-base font-bold text-[#071527]">{title}</h3>

      <p className="mt-1.5 text-sm leading-6 text-slate-500">{description}</p>
    </button>
  );
}
