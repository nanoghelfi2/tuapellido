import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "whatsapp"
  | "story"
  | "action"
  | "icon";

export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-accent-indigo text-text-primary hover:bg-accent-indigo-hover shadow-sm",
  secondary:
    "border border-border-subtle bg-surface-elevated text-text-primary hover:border-border-strong hover:bg-surface",
  whatsapp:
    "bg-accent-whatsapp text-text-primary hover:bg-accent-whatsapp-hover shadow-sm",
  story:
    "bg-story-gradient text-text-primary hover:brightness-110 shadow-sm",
  action:
    "bg-sky-500 text-text-primary hover:bg-sky-400 font-semibold",
  icon:
    "bg-text-primary text-canvas hover:bg-text-secondary shrink-0",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-11 px-5 text-sm sm:text-base gap-2",
};

const iconSizeClasses: Record<ButtonSize, string> = {
  sm: "h-8 w-8 p-0",
  md: "h-10 w-10 p-0",
  lg: "h-11 w-11 p-0",
};

export function Button({
  variant = "primary",
  size = "md",
  leftIcon,
  rightIcon,
  className,
  type = "button",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center rounded-full font-semibold transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-50",
        variantClasses[variant],
        variant === "icon" ? iconSizeClasses[size] : sizeClasses[size],
        className
      )}
      {...props}
    >
      {leftIcon ? <span className="inline-flex shrink-0">{leftIcon}</span> : null}
      {children}
      {rightIcon ? (
        <span className="inline-flex shrink-0">{rightIcon}</span>
      ) : null}
    </button>
  );
}
