import type { InputHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  leftIcon?: ReactNode;
  error?: string | null;
  containerClassName?: string;
}

export function Input({
  leftIcon,
  error,
  className,
  containerClassName,
  id,
  ...props
}: InputProps) {
  const errorId = error && id ? `${id}-error` : undefined;

  return (
    <div className={cn("w-full", containerClassName)}>
      <div className="relative flex items-center">
        {leftIcon ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 inline-flex items-center text-text-muted"
          >
            {leftIcon}
          </span>
        ) : null}
        <input
          id={id}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={errorId}
          className={cn(
            "h-10 w-full rounded-full border bg-surface-elevated text-sm text-text-primary placeholder:text-text-muted/80 transition-colors focus:outline-none",
            leftIcon ? "pl-10 pr-4" : "px-4",
            error
              ? "border-accent-coral focus:border-accent-coral"
              : "border-border-subtle focus:border-accent-indigo",
            className
          )}
          {...props}
        />
      </div>
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="mt-1.5 pl-4 text-xs font-medium text-accent-coral"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
