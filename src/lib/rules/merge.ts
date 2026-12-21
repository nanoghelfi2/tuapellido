import { ART_FALLBACK_THRESHOLD } from "./config";
import { normalizeText } from "./surname";

/**
 * Reglas puras de deduplicación y sumatoria acotada para los conectores
 * complementarios (D-035 a D-037). Sin llamadas HTTP.
 */

/**
 * Construye una clave normalizada (sin tildes, minúsculas, sin puntuación)
 * a partir de varias partes. Ej.: título + autor + año.
 */
export function normalizeMergeKey(
  ...parts: Array<string | number | null | undefined>
): string {
  return parts
    .map((part) =>
      normalizeText(String(part ?? ""))
        .replace(/[^\p{L}\p{N}]+/gu, " ")
        .trim()
    )
    .join("|");
}

/**
 * Deduplica conservando la primera aparición. El orden de entrada define
 * la prioridad: pasar primero la fuente primaria.
 */
export function dedupeItems<T>(items: T[], getKey: (item: T) => string): T[] {
  const seen = new Set<string>();
  const result: T[] = [];
  for (const item of items) {
    const key = getKey(item);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }
  return result;
}

/** Limita la cantidad de ítems. Nunca devuelve más de `max`. */
export function capItems<T>(items: T[], max: number): T[] {
  return items.slice(0, Math.max(0, max));
}

/**
 * Decide si hay que consultar el complemento de Arte.
 * Solo se dispara cuando la primaria (AIC) queda por debajo del umbral.
 */
export function shouldRunArtFallback(
  primaryCount: number,
  threshold: number = ART_FALLBACK_THRESHOLD
): boolean {
  return primaryCount < threshold;
}

/**
 * Combina primaria y complemento: primero la primaria, después el complemento,
 * deduplicado por `getKey` y limitado a `max` ítems.
 */
export function mergeWithComplement<T>(params: {
  primary: T[];
  complement: T[];
  getKey: (item: T) => string;
  max: number;
}): T[] {
  const combined = [...params.primary, ...params.complement];
  return capItems(dedupeItems(combined, params.getKey), params.max);
}
