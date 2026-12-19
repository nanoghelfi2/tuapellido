import type { ElementType, ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface PageContainerProps {
  children: ReactNode;
  as?: ElementType;
  className?: string;
}

export function PageContainer({
  children,
  as: Component = "div",
  className,
}: PageContainerProps) {
  return (
    <Component
      className={cn("mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8", className)}
    >
      {children}
    </Component>
  );
}
