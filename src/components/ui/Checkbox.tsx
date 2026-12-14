import React from "react";
import { cn } from "@/lib/utils";
import styles from "./Checkbox.module.css";

export interface CheckboxProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "size"> {
  label?: string;
  size?: "sm" | "md" | "lg";
  containerClassName?: string;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ label, size = "md", className, containerClassName, disabled, ...props }, ref) => {
    if (!label) {
      return (
        <label
          className={cn(
            styles.container,
            styles[size],
            disabled && styles.disabled,
            containerClassName,
            className
          )}
        >
          <input ref={ref} type="checkbox" disabled={disabled} {...props} />
          <span className={styles.checkmark} aria-hidden="true" />
        </label>
      );
    }

    return (
      <label
        className={cn(
          "inline-flex items-center gap-2.5",
          disabled ? "cursor-not-allowed" : "cursor-pointer",
          containerClassName
        )}
      >
        <span
          className={cn(
            styles.container,
            styles[size],
            disabled && styles.disabled,
            className
          )}
        >
          <input ref={ref} type="checkbox" disabled={disabled} {...props} />
          <span className={styles.checkmark} aria-hidden="true" />
        </span>
        <span className={cn("text-sm text-gray-200 select-none", disabled && "opacity-50")}>
          {label}
        </span>
      </label>
    );
  }
);

Checkbox.displayName = "Checkbox";
