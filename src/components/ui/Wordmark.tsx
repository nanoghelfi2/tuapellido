import Link from "next/link";
import { cn } from "@/lib/cn";

export interface WordmarkProps {
  asLink?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeClasses: Record<NonNullable<WordmarkProps["size"]>, string> = {
  sm: "text-base",
  md: "text-lg sm:text-xl",
  lg: "text-2xl sm:text-3xl",
};

export function Wordmark({
  asLink = true,
  size = "md",
  className,
}: WordmarkProps) {
  const content = (
    <span
      className={cn(
        "inline-flex items-baseline font-extrabold tracking-tight select-none",
        sizeClasses[size],
        className
      )}
    >
      <span className="text-text-primary">tuapellido</span>
      <span className="text-accent-indigo-bright">.fun</span>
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
