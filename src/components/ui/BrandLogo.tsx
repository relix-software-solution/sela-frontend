import FLogo from "../../../public/FLogo.png";
import Logo from "../../../public/Logo.png";
import { cn } from "@/lib/utils";

type BrandLogoProps = {
  className?: string;
  compact?: boolean;
};

export function BrandLogo({ className, compact = false }: BrandLogoProps) {
  const currentLogo = compact ? Logo : FLogo;

  return (
    <div className={cn("flex items-center justify-center", className)}>
      <div
        className={cn(
          "relative flex items-center justify-center transition-all duration-300",
          compact ? "h-12 w-12" : "h-20 w-44",
        )}
      >
        <img
          src={currentLogo.src}
          alt="Sela logo"
          className={cn(
            "object-contain transition-all duration-300",
            compact ? "h-10 w-10" : "h-full w-full",
          )}
        />
      </div>
    </div>
  );
}
