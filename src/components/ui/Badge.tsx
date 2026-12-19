import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export type BadgeVariant = "accent" | "neutral" | "role";

export type RoleTone = "indigo" | "cyan" | "coral" | "emerald" | "amber";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  children: ReactNode;
  variant?: BadgeVariant;
  tone?: RoleTone;
}

const variantClasses: Record<Exclude<BadgeVariant, "role">, string> = {
  accent:
    "border border-accent-indigo/35 bg-accent-indigo/15 text-accent-indigo-bright uppercase tracking-wider text-[11px] font-semibold px-3 py-1",
  neutral:
    "border border-border-subtle bg-surface-elevated text-text-muted text-xs font-medium px-2.5 py-0.5",
};

const roleToneClasses: Record<RoleTone, string> = {
  indigo:
    "border border-indigo-400/30 bg-indigo-500/15 text-indigo-200 text-[11px] font-medium px-2 py-0.5",
  cyan: "border border-sky-400/30 bg-sky-500/15 text-sky-200 text-[11px] font-medium px-2 py-0.5",
  coral:
    "border border-rose-400/30 bg-rose-500/15 text-rose-200 text-[11px] font-medium px-2 py-0.5",
  emerald:
    "border border-emerald-400/30 bg-emerald-500/15 text-emerald-200 text-[11px] font-medium px-2 py-0.5",
  amber:
    "border border-amber-400/30 bg-amber-500/15 text-amber-200 text-[11px] font-medium px-2 py-0.5",
};

export function Badge({
  children,
  variant = "neutral",
  tone = "indigo",
  className,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full leading-tight whitespace-nowrap",
        variant === "role" ? roleToneClasses[tone] : variantClasses[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
