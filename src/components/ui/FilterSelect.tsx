import { useEffect, useRef, useState } from "react";
import { Check, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FilterSelectOption {
  value: string;
  label: string;
}

interface FilterSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: FilterSelectOption[];
  placeholder: string;
  className?: string;
}

export function FilterSelect({
  value,
  onChange,
  options,
  placeholder,
  className,
}: FilterSelectProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  const selectedOption = options.find((opt) => opt.value === value);

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex h-9 w-full items-center justify-between gap-2 rounded-md border bg-[#111] px-3 text-sm transition-colors",
          open
            ? "border-[#d4a017] ring-1 ring-[#d4a017]/50 text-white"
            : value
              ? "border-[#d4a017]/50 text-white hover:border-[#d4a017]"
              : "border-[#2a2a2a] text-gray-200 hover:border-[#3e3e3e]"
        )}
      >
        <span className="truncate text-xs sm:text-sm">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronRight
          size={15}
          className={cn(
            "flex-shrink-0 text-gray-400 transition-transform duration-200",
            open && "rotate-90 text-[#e8b82a]"
          )}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="group/list absolute left-0 top-full z-30 mt-1.5 min-w-full w-44 overflow-hidden rounded-xl border border-[#2e2e30] bg-[#161618] p-1.5 shadow-[0_16px_40px_rgba(0,0,0,0.65)] animate-fade-in"
        >
          {/* Opção padrão para limpar filtro */}
          <button
            type="button"
            role="option"
            aria-selected={value === ""}
            onClick={() => {
              onChange("");
              setOpen(false);
            }}
            className={cn(
              "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-all duration-150",
              "group-hover/list:opacity-35 group-hover/list:text-gray-500",
              "hover:!opacity-100 hover:bg-[#d4a017]/15 hover:!text-[#f5d061]",
              value === "" ? "font-medium text-white" : "text-gray-300"
            )}
          >
            <span className="truncate">{placeholder} (Todos)</span>
            {value === "" && <Check size={13} className="flex-shrink-0 text-[#e8b82a]" />}
          </button>

          <div className="my-1 h-px bg-[#242426]" />

          <div className="max-h-56 overflow-y-auto space-y-0.5">
            {options.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-all duration-150",
                    "group-hover/list:opacity-35 group-hover/list:text-gray-500",
                    "hover:!opacity-100 hover:bg-[#d4a017]/15 hover:!text-[#f5d061]",
                    isSelected ? "bg-[#d4a017]/10 font-semibold text-[#e8b82a]" : "text-gray-200"
                  )}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && <Check size={13} className="flex-shrink-0 text-[#e8b82a]" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
