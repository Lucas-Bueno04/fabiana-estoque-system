import React from "react";
import { cn } from "@/lib/utils";
import styles from "./DeleteButton.module.css";

interface DeleteButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  tooltip?: string;
}

export function DeleteButton({
  tooltip = "delete",
  className,
  "aria-label": ariaLabel = "Excluir",
  type = "button",
  ...props
}: DeleteButtonProps) {
  return (
    <button
      type={type}
      aria-label={ariaLabel}
      data-tooltip={tooltip}
      className={cn(styles.btn, className)}
      {...props}
    >
      <svg
        viewBox="0 0 15 17.5"
        height="14"
        width="12"
        xmlns="http://www.w3.org/2000/svg"
        className={styles.icon}
        aria-hidden="true"
      >
        <path
          transform="translate(-2.5 -1.25)"
          d="M15,18.75H5A1.251,1.251,0,0,1,3.75,17.5V5H2.5V3.75h15V5H16.25V17.5A1.251,1.251,0,0,1,15,18.75ZM5,5V17.5H15V5Zm7.5,10H11.25V7.5H12.5V15ZM8.75,15H7.5V7.5H8.75V15ZM12.5,2.5h-5V1.25h5V2.5Z"
        />
      </svg>
    </button>
  );
}
