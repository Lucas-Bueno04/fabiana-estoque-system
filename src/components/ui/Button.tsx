import React from "react";
import { cn } from "@/lib/utils";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "outline";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  icon?: React.ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  icon,
  children,
  className,
  disabled,
  ...props
}: ButtonProps) {
  const base = "inline-flex items-center justify-center gap-2 rounded-md font-medium transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#0f0f0f] disabled:opacity-50 disabled:cursor-not-allowed";

  const variants = {
    primary: "bg-[#d4a017] hover:bg-[#e8b82a] text-black focus:ring-[#d4a017]",
    secondary: "bg-[#2a2a2a] hover:bg-[#3a3a3a] text-white focus:ring-[#3a3a3a]",
    ghost: "bg-transparent hover:bg-[#2a2a2a] text-gray-300 hover:text-white focus:ring-[#3a3a3a]",
    danger: "bg-red-600 hover:bg-red-700 text-white focus:ring-red-600",
    outline: "border border-[#3a3a3a] hover:border-[#d4a017] hover:text-[#d4a017] text-gray-300 focus:ring-[#d4a017]",
  };

  const sizes = {
    sm: "text-xs px-3 py-1.5 h-7",
    md: "text-sm px-4 py-2 h-9",
    lg: "text-sm px-5 py-2.5 h-10",
  };

  return (
    <button
      className={cn(base, variants[variant], sizes[size], className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <span className="h-3.5 w-3.5 animate-spin rounded-full border border-current border-t-transparent" />
      ) : icon}
      {children}
    </button>
  );
}
