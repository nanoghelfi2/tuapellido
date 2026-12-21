import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export type BentoCardVariant = "default" | "space" | "audio";

export interface BentoCardProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  children: ReactNode;
  variant?: BentoCardVariant;
  title?: ReactNode;
  badge?: ReactNode;
  headerRight?: ReactNode;
  fullWidth?: boolean;
}

const variantClasses: Record<BentoCardVariant, string> = {
  default: "bg-surface",
  space: "bg-space-card",
  audio: "bg-audio-card",
};

export function BentoCard({
  children,
  variant = "default",
  title,
  badge,
  headerRight,
  fullWidth = false,
  className,
  ...props
}: BentoCardProps) {
  const hasHeader = Boolean(title || badge || headerRight);

  return (
    <section
      className={cn(
        "relative w-full overflow-hidden rounded-3xl border border-border-subtle p-5 sm:p-6",
        variantClasses[variant],
        fullWidth && "lg:col-span-2",
        className
      )}
      {...props}
    >
      {hasHeader ? (
        <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {title ? <h2 className="heading-card">{title}</h2> : null}
            {badge}
          </div>
          {headerRight ? (
            <div className="flex items-center gap-2">{headerRight}</div>
          ) : null}
        </header>
      ) : null}
      {children}
    </section>
  );
}
