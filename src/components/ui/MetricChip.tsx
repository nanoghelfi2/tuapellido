import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface MetricChipProps {
  value: ReactNode;
  label: string;
  className?: string;
}

export function MetricChip({ value, label, className }: MetricChipProps) {
  return (
    <div
      className={cn(
        "flex min-w-[5.5rem] flex-col items-center justify-center rounded-xl border border-border-subtle/80 bg-surface-elevated/70 px-3.5 py-2.5 text-center backdrop-blur-sm",
        className
      )}
    >
      <span className="font-mono text-sm font-semibold text-text-primary text-tabular sm:text-base">
        {value}
      </span>
      <span className="mt-0.5 text-[11px] font-medium text-text-muted">
        {label}
      </span>
    </div>
  );
}
