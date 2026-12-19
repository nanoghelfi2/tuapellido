import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface SubCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  interactive?: boolean;
  padding?: "sm" | "md" | "none";
}

const paddingClasses: Record<NonNullable<SubCardProps["padding"]>, string> = {
  none: "",
  sm: "p-3",
  md: "p-4",
};

export function SubCard({
  children,
  interactive = false,
  padding = "md",
  className,
  ...props
}: SubCardProps) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border-subtle bg-surface-elevated",
        paddingClasses[padding],
        interactive &&
          "transition-colors hover:border-border-strong hover:bg-surface-elevated/90",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
