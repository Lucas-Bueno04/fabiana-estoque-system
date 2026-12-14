import { useEffect, useMemo, useRef, useState } from "react";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface DatePickerProps {
  value: string; // YYYY-MM-DD ou ""
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  "aria-label"?: string;
}

const WEEKDAYS = ["D", "S", "T", "Q", "Q", "S", "S"];
const MONTHS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

function parseIsoDate(iso: string): Date | null {
  if (!iso) return null;
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const d = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDisplay(iso: string): string {
  const d = parseIsoDate(iso);
  if (!d) return "";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${d.getFullYear()}`;
}

export function DatePicker({
  value,
  onChange,
  placeholder = "dd/mm/aaaa",
  className,
  "aria-label": ariaLabel,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const selectedDate = useMemo(() => parseIsoDate(value), [value]);
  const today = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const [viewMonth, setViewMonth] = useState<Date>(
    () => selectedDate ?? new Date(today.getFullYear(), today.getMonth(), 1)
  );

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

  const calendarDays = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const startWeekday = firstDay.getDay(); // 0 = Domingo
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevMonthDays = new Date(year, month, 0).getDate();

    const cells: Array<{ date: Date; inMonth: boolean }> = [];

    for (let i = startWeekday - 1; i >= 0; i--) {
      cells.push({
        date: new Date(year, month - 1, prevMonthDays - i),
        inMonth: false,
      });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({
        date: new Date(year, month, day),
        inMonth: true,
      });
    }
    const remaining = 42 - cells.length;
    for (let day = 1; day <= remaining; day++) {
      cells.push({
        date: new Date(year, month + 1, day),
        inMonth: false,
      });
    }
    return cells;
  }, [viewMonth]);

  const todayIso = toIsoDate(today);

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => {
          if (!open && selectedDate) {
            setViewMonth(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1));
          }
          setOpen((v) => !v);
        }}
        className={cn(
          "flex h-9 w-[142px] items-center justify-between gap-2 rounded-md border bg-[#111] px-2.5 text-xs transition-colors",
          open
            ? "border-[#d4a017] ring-1 ring-[#d4a017]/50"
            : "border-[#2a2a2a] hover:border-[#3e3e3e]"
        )}
      >
        <span className={cn("tabular-nums", value ? "text-white font-medium" : "text-gray-400")}>
          {value ? formatDisplay(value) : placeholder}
        </span>

        <span className="flex items-center gap-1">
          {value && (
            <span
              role="button"
              tabIndex={-1}
              aria-label="Limpar data"
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
              }}
              className="rounded p-0.5 text-gray-500 hover:bg-[#2a2a2a] hover:text-white"
            >
              <X size={11} />
            </span>
          )}
          <CalendarIcon size={14} className="text-[#e8b82a] flex-shrink-0" />
        </span>
      </button>

      {open && (
        <div className="absolute left-0 top-full z-30 mt-1.5 w-[272px] rounded-xl border border-[#2e2e30] bg-[#161618] p-3.5 shadow-[0_16px_40px_rgba(0,0,0,0.65)] animate-fade-in">
          {/* Header mês/ano */}
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={() =>
                setViewMonth((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))
              }
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#2a2a2c] bg-[#1c1c1f] text-gray-300 transition-colors hover:border-[#d4a017]/60 hover:text-[#e8b82a]"
              aria-label="Mês anterior"
            >
              <ChevronLeft size={14} />
            </button>

            <span className="text-xs font-semibold text-white">
              {MONTHS[viewMonth.getMonth()]} <span className="text-[#e8b82a]">{viewMonth.getFullYear()}</span>
            </span>

            <button
              type="button"
              onClick={() =>
                setViewMonth((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))
              }
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#2a2a2c] bg-[#1c1c1f] text-gray-300 transition-colors hover:border-[#d4a017]/60 hover:text-[#e8b82a]"
              aria-label="Próximo mês"
            >
              <ChevronRight size={14} />
            </button>
          </div>

          {/* Dias da semana */}
          <div className="mb-1.5 grid grid-cols-7 text-center text-[10px] font-semibold uppercase tracking-wider text-gray-500">
            {WEEKDAYS.map((wd, idx) => (
              <span key={`${wd}-${idx}`} className="py-1">
                {wd}
              </span>
            ))}
          </div>

          {/* Grade de dias */}
          <div className="grid grid-cols-7 gap-0.5 text-center">
            {calendarDays.map(({ date, inMonth }) => {
              const iso = toIsoDate(date);
              const isSelected = iso === value;
              const isToday = iso === todayIso;

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => {
                    onChange(iso);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-lg text-xs tabular-nums transition-all",
                    isSelected
                      ? "bg-[#d4a017] font-bold text-black shadow-[0_0_12px_rgba(212,160,23,0.45)]"
                      : isToday
                        ? "border border-[#d4a017]/60 bg-[#d4a017]/10 font-semibold text-[#f5d061] hover:bg-[#d4a017]/20"
                        : inMonth
                          ? "text-gray-200 hover:bg-[#252528] hover:text-white"
                          : "text-gray-600 hover:bg-[#1e1e21] hover:text-gray-400"
                  )}
                >
                  {date.getDate()}
                </button>
              );
            })}
          </div>

          {/* Rodapé Limpar / Hoje */}
          <div className="mt-3 flex items-center justify-between border-t border-[#242426] pt-2.5">
            <button
              type="button"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
              className="rounded-md px-2 py-1 text-xs text-gray-400 transition-colors hover:bg-[#242426] hover:text-white"
            >
              Limpar
            </button>
            <button
              type="button"
              onClick={() => {
                onChange(todayIso);
                setViewMonth(new Date(today.getFullYear(), today.getMonth(), 1));
                setOpen(false);
              }}
              className="rounded-md bg-[#d4a017]/15 px-2.5 py-1 text-xs font-semibold text-[#e8b82a] transition-colors hover:bg-[#d4a017]/25"
            >
              Hoje
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
