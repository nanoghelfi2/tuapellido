"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import type { FormEvent } from "react";
import { parseSurname } from "@/lib/rules/surname";

export interface UseSurnameSearchOptions {
  initialValue?: string;
  onNavigate?: (slug: string) => void;
}

export function useSurnameSearch({
  initialValue = "",
  onNavigate,
}: UseSurnameSearchOptions = {}) {
  const router = useRouter();
  const [value, setValue] = useState(initialValue);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = useCallback((nextValue: string) => {
    setValue(nextValue);
    setError(null);
  }, []);

  const submitValue = useCallback(
    (rawInput: string) => {
      const trimmed = rawInput.trim();
      if (!trimmed) {
        setError("Escribí un apellido para investigar.");
        return false;
      }

      const parsed = parseSurname(trimmed);
      if (!parsed) {
        setError(
          "Usá solo letras, espacios, guiones o apóstrofes (2 a 30 caracteres, máx. 3 palabras)."
        );
        return false;
      }

      setError(null);
      setIsSubmitting(true);
      if (onNavigate) {
        onNavigate(parsed.slug);
      } else {
        router.push(`/${encodeURIComponent(parsed.slug)}`);
      }
      return true;
    },
    [onNavigate, router]
  );

  const handleSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      submitValue(value);
    },
    [submitValue, value]
  );

  return {
    value,
    error,
    isSubmitting,
    handleChange,
    handleSubmit,
    submitValue,
  };
}
