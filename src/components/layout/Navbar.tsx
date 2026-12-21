import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { PageContainer } from "@/components/layout/PageContainer";
import { Wordmark } from "@/components/ui/Wordmark";

export interface NavbarProps {
  rightSlot?: ReactNode;
  sticky?: boolean;
  className?: string;
}

export function Navbar({
  rightSlot,
  sticky = true,
  className,
}: NavbarProps) {
  return (
    <header
      className={cn(
        "w-full border-b border-border-subtle bg-surface/95 backdrop-blur-md",
        sticky && "sticky top-0 z-40",
        className
      )}
    >
      <PageContainer className="flex h-16 items-center justify-between gap-4">
        <Wordmark />
        {rightSlot ? (
          <div className="flex min-w-0 flex-1 items-center justify-end gap-2 sm:flex-initial">
            {rightSlot}
          </div>
        ) : null}
      </PageContainer>
    </header>
  );
}
