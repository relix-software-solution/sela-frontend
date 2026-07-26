"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type SelectOption = {
  label: string;
  value: string;
  description?: string;
};

type SelectFieldProps = {
  label?: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  disabled?: boolean;
  className?: string;
};

type DropdownStyle = {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  openUp: boolean;
};

export function SelectField({
  label,
  value,
  options,
  onChange,
  placeholder = "Select option",
  error,
  disabled = false,
  className,
}: SelectFieldProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [dropdownStyle, setDropdownStyle] = useState<DropdownStyle | null>(
    null,
  );
  const [mounted, setMounted] = useState(false);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const selectedOption = options.find((option) => option.value === value);

  useEffect(() => {
    setMounted(true);
  }, []);

  useLayoutEffect(() => {
    if (!isOpen || !buttonRef.current) return;

    function updatePosition() {
      if (!buttonRef.current) return;

      const rect = buttonRef.current.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const gap = 8;

      const spaceBelow = viewportHeight - rect.bottom;
      const spaceAbove = rect.top;

      const preferredMaxHeight = 260;
      const minUsableHeight = 140;

      const shouldOpenUp =
        spaceBelow < minUsableHeight && spaceAbove > spaceBelow;

      const availableSpace = shouldOpenUp ? spaceAbove : spaceBelow;

      const maxHeight = Math.max(
        120,
        Math.min(preferredMaxHeight, availableSpace - gap * 2),
      );

      setDropdownStyle({
        left: rect.left,
        width: rect.width,
        top: shouldOpenUp ? rect.top - gap : rect.bottom + gap,
        maxHeight,
        openUp: shouldOpenUp,
      });
    }

    updatePosition();

    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [isOpen]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;

      if (
        wrapperRef.current?.contains(target) ||
        dropdownRef.current?.contains(target)
      ) {
        return;
      }

      setIsOpen(false);
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleEscape);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  function handleSelect(nextValue: string) {
    onChange(nextValue);
    setIsOpen(false);
  }

  const dropdown =
    mounted && isOpen && dropdownStyle
      ? createPortal(
          <div
            ref={dropdownRef}
            style={{
              position: "fixed",
              top: dropdownStyle.top,
              left: dropdownStyle.left,
              width: dropdownStyle.width,
              maxHeight: dropdownStyle.maxHeight,
              transform: dropdownStyle.openUp ? "translateY(-100%)" : undefined,
            }}
            className="z-9999 overflow-hidden rounded-[1.35rem] border border-white/70 bg-white/95 p-2 shadow-2xl shadow-[#071527]/20 backdrop-blur-2xl"
          >
            <div
              className="sela-scrollbar overflow-y-auto"
              style={{ maxHeight: dropdownStyle.maxHeight - 16 }}
            >
              {options.map((option) => {
                const isSelected = option.value === value;

                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => handleSelect(option.value)}
                    className={cn(
                      "group flex w-full items-center justify-between gap-3 rounded-2xl px-3 py-3 text-left transition",
                      isSelected
                        ? "bg-[#122B4E] text-white"
                        : "text-[#122B4E] hover:bg-[#F5A623]/12",
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-black">
                        {option.label}
                      </span>

                      {option.description && (
                        <span
                          className={cn(
                            "mt-1 block truncate text-xs font-semibold",
                            isSelected ? "text-white/65" : "text-slate-500",
                          )}
                        >
                          {option.description}
                        </span>
                      )}
                    </span>

                    <span
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-xl transition",
                        isSelected
                          ? "bg-[#F5A623] text-[#071527]"
                          : "bg-[#122B4E]/5 text-transparent group-hover:text-[#122B4E]",
                      )}
                    >
                      <Check className="h-4 w-4" />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <div ref={wrapperRef} className={cn("relative", className)}>
      {label && (
        <span className="mb-2 block text-sm font-bold text-[#122B4E]">
          {label}
        </span>
      )}

      <button
        ref={buttonRef}
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((current) => !current)}
        className={cn(
          "flex w-full items-center justify-between gap-3 rounded-2xl border bg-white px-4 py-3.5 text-left text-sm font-semibold outline-none transition",
          "shadow-sm hover:border-[#F5A623]/60 hover:bg-white",
          "focus:border-[#F5A623] focus:ring-4 focus:ring-[#F5A623]/10",
          isOpen && "border-[#F5A623] ring-4 ring-[#F5A623]/10",
          error ? "border-red-300 ring-4 ring-red-500/10" : "border-slate-200",
          disabled && "cursor-not-allowed opacity-60",
        )}
      >
        <span
          className={cn(
            "truncate",
            selectedOption ? "text-[#071527]" : "text-slate-400",
          )}
        >
          {selectedOption?.label || placeholder}
        </span>

        <ChevronDown
          className={cn(
            "h-5 w-5 shrink-0 text-[#5D7697] transition-transform duration-200",
            isOpen && "rotate-180 text-[#F5A623]",
          )}
        />
      </button>

      {error && (
        <p className="mt-2 text-xs font-medium text-red-500">{error}</p>
      )}

      {dropdown}
    </div>
  );
}
