import React from "react";
import { cn } from "@/lib/utils";

interface CardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  padding?: "none" | "sm" | "md" | "lg";
}

export function Card({ children, className, onClick, padding = "md" }: CardProps) {
  const paddings = { none: "", sm: "p-3", md: "p-4", lg: "p-6" };
  return (
    <div
      className={cn(
        "rounded-xl border border-[#2a2a2a] bg-[#1a1a1a]",
        paddings[padding],
        onClick && "cursor-pointer hover:border-[#d4a017] transition-colors",
        className
      )}
      onClick={onClick}
    >
      {children}
    </div>
  );
}

interface StatCardProps {
  label: string;
  value: string;
  sub?: string;
  icon?: React.ReactNode;
  trend?: { value: number; label: string };
  accent?: boolean;
}

export function StatCard({ label, value, sub, icon, trend, accent }: StatCardProps) {
  return (
    <Card className={cn(accent && "border-[#d4a017]/30 bg-gradient-to-br from-[#1a1a1a] to-[#1f1a0f]")}>
      <div className="flex items-start justify-between">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</p>
          <p className={cn("mt-1 text-2xl font-bold tabular-nums", accent ? "text-[#d4a017]" : "text-white")}>
            {value}
          </p>
          {sub && <p className="mt-0.5 text-xs text-gray-500">{sub}</p>}
          {trend !== undefined && (
            <div className={cn("mt-1 flex items-center gap-1 text-xs", trend.value >= 0 ? "text-green-400" : "text-red-400")}>
              <span>{trend.value >= 0 ? "↑" : "↓"}</span>
              <span>{Math.abs(trend.value).toFixed(1)}% {trend.label}</span>
            </div>
          )}
        </div>
        {icon && (
          <div className={cn(
            "flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg",
            accent ? "bg-[#d4a017]/20 text-[#d4a017]" : "bg-[#2a2a2a] text-gray-400"
          )}>
            {icon}
          </div>
        )}
      </div>
    </Card>
  );
}
