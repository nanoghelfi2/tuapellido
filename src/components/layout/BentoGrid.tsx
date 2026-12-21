import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface BentoGridProps {
  children: ReactNode;
  className?: string;
}

export function BentoGrid({ children, className }: BentoGridProps) {
  return (
    <div
      className={cn(
        "grid grid-cols-1 items-start gap-5 lg:grid-cols-2 lg:gap-6",
        className
      )}
    >
      {children}
    </div>
  );
}
