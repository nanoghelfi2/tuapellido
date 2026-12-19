import type { AnchorHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { ArrowRight } from "@/components/icons";

export interface ExternalLinkProps
  extends AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  children: ReactNode;
  showArrow?: boolean;
}

export function ExternalLink({
  href,
  children,
  showArrow = true,
  className,
  ...props
}: ExternalLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "inline-flex items-center gap-1 text-xs font-medium text-accent-cyan transition-colors hover:text-accent-indigo-bright",
        className
      )}
      {...props}
    >
      <span>{children}</span>
      {showArrow ? (
        <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : null}
    </a>
  );
}
