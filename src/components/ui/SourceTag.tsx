import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/Badge";

export interface SourceTagProps {
  /** Nombre legible de la fuente real del dato (ej. "Europeana"). */
  label: string;
  className?: string;
}

/**
 * Rótulo de origen por ítem (D-038). Hace visible de dónde viene cada dato
 * cuando no proviene de la fuente primaria del módulo.
 */
export function SourceTag({ label, className }: SourceTagProps) {
  return (
    <Badge
      variant="neutral"
      className={cn("text-[10px] text-text-secondary", className)}
    >
      Fuente: {label}
    </Badge>
  );
}
