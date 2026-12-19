"use client";

import { useId } from "react";
import { Button, Input } from "@/components";
import { ArrowRight, Search } from "@/components/icons";
import { cn } from "@/lib/cn";
import { useSurnameSearch } from "@/modules/search/application/useSurnameSearch";

export type SearchFormVariant = "hero" | "navbar" | "footer";

export interface SearchFormProps {
  variant?: SearchFormVariant;
  initialValue?: string;
  placeholder?: string;
  submitLabel?: string;
  onNavigate?: (slug: string) => void;
  className?: string;
}

export function SearchForm({
  variant = "hero",
  initialValue = "",
  placeholder = "Escribí tu apellido (ej. Borges, De la Cruz)...",
  submitLabel = "Investigar",
  onNavigate,
  className,
}: SearchFormProps) {
  const inputId = useId();
  const errorId = useId();
  const { value, error, isSubmitting, handleChange, handleSubmit } =
    useSurnameSearch({ initialValue, onNavigate });

  const isNavbar = variant === "navbar";

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className={cn(
        "w-full",
        isNavbar ? "max-w-md" : "max-w-xl",
        className
      )}
    >
      <div
        className={cn(
          "flex items-center gap-2",
          isNavbar ? "flex-row" : "flex-col sm:flex-row"
        )}
      >
        <div className="w-full min-w-0 flex-1">
          <label htmlFor={inputId} className="sr-only">
            Apellido a investigar
          </label>
          <Input
            id={inputId}
            name="surname"
            type="search"
            autoComplete="family-name"
            value={value}
            onChange={(e) => handleChange(e.target.value)}
            placeholder={isNavbar ? "Buscar otro apellido..." : placeholder}
            leftIcon={<Search className="h-4 w-4" />}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            className={cn(isNavbar ? "h-10 text-sm" : "h-12 text-base")}
          />
        </div>

        <Button
          type="submit"
          variant="primary"
          size={isNavbar ? "sm" : "lg"}
          disabled={isSubmitting}
          className={cn(
            "shrink-0",
            !isNavbar && "w-full sm:w-auto"
          )}
        >
          <span>{isSubmitting ? "Buscando..." : submitLabel}</span>
          {!isNavbar ? <ArrowRight className="h-4 w-4" /> : null}
        </Button>
      </div>

      {error ? (
        <p
          id={errorId}
          role="alert"
          className={cn(
            "mt-2 text-xs text-coral",
            isNavbar ? "text-right" : "text-left"
          )}
        >
          {error}
        </p>
      ) : null}
    </form>
  );
}
