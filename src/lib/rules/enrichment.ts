import { toAsciiFallbackQuery } from "./surname";

/**
 * Reglas puras para enriquecer especies (GBIF) y para identificar la variante
 * latina que originó el match (D-034 y D-038).
 */

const SPANISH_CODES = new Set(["spa", "es"]);
const ENGLISH_CODES = new Set(["eng", "en"]);

export interface VernacularNameRaw {
  vernacularName?: string;
  language?: string;
}

function pickByLanguage(
  names: VernacularNameRaw[],
  codes: Set<string>
): string | null {
  for (const entry of names) {
    const name = entry.vernacularName?.trim();
    const language = entry.language?.toLowerCase();
    if (name && language && codes.has(language)) {
      return name;
    }
  }
  return null;
}

/** Primer nombre común en español (`language` ISO 639-2 `spa`), si existe. */
export function pickSpanishVernacularName(
  names: VernacularNameRaw[]
): string | null {
  return pickByLanguage(names, SPANISH_CODES);
}

/** Primer nombre común en inglés, si existe. Se usa como texto a traducir. */
export function pickEnglishVernacularName(
  names: VernacularNameRaw[]
): string | null {
  return pickByLanguage(names, ENGLISH_CODES);
}

/**
 * Devuelve la variante latina (de la lista generada a partir del apellido)
 * que matchea el nombre científico. Prefiere la variante más larga.
 */
export function findMatchedVariant(
  scientificName: string,
  variants: string[]
): string | null {
  const normalized = toAsciiFallbackQuery(scientificName);
  const byLengthDesc = [...variants].sort((a, b) => b.length - a.length);
  for (const variant of byLengthDesc) {
    const pattern = new RegExp(`\\b${variant}\\b`, "i");
    if (pattern.test(normalized)) {
      return variant;
    }
  }
  return null;
}
