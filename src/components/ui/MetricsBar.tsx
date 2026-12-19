import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface MetricBarItem {
  id: string;
  icon: ReactNode;
  value: string | number;
  label: string;
}

export interface MetricsBarProps {
  items: MetricBarItem[];
  className?: string;
}

export function MetricsBar({ items, className }: MetricsBarProps) {
  if (items.length === 0) {
    return null;
  }

  return (
    <div
      className={cn(
        "inline-flex max-w-full flex-wrap items-center justify-center divide-x divide-border-subtle rounded-2xl border border-border-subtle bg-surface/90 px-2 py-1.5 backdrop-blur-sm",
        className
      )}
    >
      {items.map((item) => (
        <div
          key={item.id}
          className="flex items-center gap-1.5 px-3 py-1 text-xs sm:text-[13px]"
        >
          <span
            aria-hidden="true"
            className="inline-flex shrink-0 text-text-muted"
          >
            {item.icon}
          </span>
          <span className="font-semibold text-text-primary text-tabular">
            {item.value}
          </span>
          <span className="text-text-muted">{item.label}</span>
        </div>
      ))}
    </div>
  );
}
