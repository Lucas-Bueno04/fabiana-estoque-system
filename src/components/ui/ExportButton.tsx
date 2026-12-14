import React from "react";
import { cn } from "@/lib/utils";
import styles from "./ExportButton.module.css";

interface ExportButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label?: string;
  tooltip?: string;
  loading?: boolean;
}

export function ExportButton({
  label = "Exportar PDF",
  tooltip = "Baixar PDF",
  loading = false,
  disabled,
  className,
  type = "button",
  ...props
}: ExportButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      data-tooltip={tooltip}
      className={cn(styles.button, className)}
      {...props}
    >
      <div className={styles.buttonWrapper}>
        <div className={styles.text}>
          {loading ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#d4a017] border-t-transparent" />
          ) : (
            label
          )}
        </div>
        <span className={styles.icon} aria-hidden="true">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            role="img"
            width="2em"
            height="2em"
            preserveAspectRatio="xMidYMid meet"
            viewBox="0 0 24 24"
          >
            <path
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M12 15V3m0 12l-4-4m4 4l4-4M2 17l.621 2.485A2 2 0 0 0 4.561 21h14.878a2 2 0 0 0 1.94-1.515L22 17"
            />
          </svg>
        </span>
      </div>
    </button>
  );
}
