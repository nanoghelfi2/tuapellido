import Link from "next/link";
import { cn } from "@/lib/cn";

export interface WordmarkProps {
  asLink?: boolean;
  size?: "sm" | "md" | "lg";
  layout?: "inline" | "stacked";
  showLogo?: boolean;
  className?: string;
}

const sizeClasses: Record<NonNullable<WordmarkProps["size"]>, string> = {
  sm: "text-base",
  md: "text-lg sm:text-xl",
  lg: "text-2xl sm:text-3xl",
};

const logoSizeClasses: Record<
  NonNullable<WordmarkProps["layout"]>,
  Record<NonNullable<WordmarkProps["size"]>, string>
> = {
  inline: {
    sm: "h-6 w-6",
    md: "h-7 w-7 sm:h-8 sm:w-8",
    lg: "h-9 w-9 sm:h-10 sm:w-10",
  },
  stacked: {
    sm: "h-10 w-10",
    md: "h-14 w-14",
    lg: "h-16 w-16 sm:h-20 sm:w-20",
  },
};

export function Wordmark({
  asLink = true,
  size = "md",
  layout = "inline",
  showLogo = true,
  className,
}: WordmarkProps) {
  const isStacked = layout === "stacked";

  const content = (
    <span
      className={cn(
        "inline-flex items-center select-none",
        isStacked ? "flex-col gap-3" : "flex-row gap-2.5",
        className
      )}
    >
      {showLogo ? (
        <img
          src="/logoPage.png"
          alt=""
          aria-hidden="true"
          decoding="async"
          className={cn(
            "shrink-0 rounded-lg object-contain",
            logoSizeClasses[layout][size]
          )}
        />
      ) : null}
      <span
        className={cn(
          "inline-flex items-baseline font-extrabold tracking-tight",
          sizeClasses[size]
        )}
      >
        <span className="text-text-primary">tuapellido</span>
        <span className="text-accent-indigo-bright">.fun</span>
      </span>
    </span>
  );

  if (!asLink) {
    return content;
  }

  return (
    <Link
      href="/"
      aria-label="Ir al inicio de tuapellido.fun"
      className="inline-flex items-center rounded-md transition-opacity hover:opacity-90"
    >
      {content}
    </Link>
  );
}
