import type { ParsedSurname } from "@/types/dossier";
import {
  SURNAME_MAX_LENGTH,
  SURNAME_MAX_WORDS,
  SURNAME_MIN_LENGTH,
  SURNAME_PARTICLES,
} from "./config";

const ALLOWED_SURNAME_CHARS = /^[\p{L}\s'-]+$/u;
const HAS_LETTER = /\p{L}/u;
const ENIE_PLACEHOLDER = "\uE000";

/**
 * Normaliza una entrada de apellido a NFC y limpia espacios múltiples/extremos
 * sin destruir la letra ñ ni los caracteres Unicode válidos.
 */
export function normalizeSurnameInput(raw: string): string {
  return raw.normalize("NFC").trim().replace(/\s+/g, " ");
}

/**
 * Decodifica de forma segura un segmento de URL `[slug]` (ej. `%C3%B1` -> `ñ`).
 */
export function safeDecodeSlugSegment(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

/**
 * Normaliza texto a NFC + minúsculas removiendo tildes vocálicas y diéresis
 * (á/é/í/ó/ú/ü -> a/e/i/o/u), pero preservando intacta la letra ñ.
 */
export function normalizeText(text: string): string {
  return text
    .normalize("NFC")
    .toLocaleLowerCase("es")
    .replace(/ñ/g, ENIE_PLACEHOLDER)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll(ENIE_PLACEHOLDER, "ñ");
}

/**
 * Convierte un apellido en su slug canónico en NFC + minúsculas, removiendo
 * tildes vocálicas pero preservando la ñ (ej. "Muñoz" -> "muñoz", "García" -> "garcia").
 */
export function toSurnameSlug(input: string): string {
  const cleaned = normalizeSurnameInput(input);
  return normalizeText(cleaned)
    .replace(/['\s]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Genera una consulta ASCII estricta (removiendo tildes y convirtiendo ñ -> n).
 * Uso exclusivo como fallback de consulta en APIs externas que exigen ASCII.
 */
export function toAsciiFallbackQuery(input: string): string {
  return normalizeSurnameInput(input)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/**
 * Genera variantes candidatas reemplazando una 'n' por 'ñ' para sugerir
 * "¿Quisiste decir ...?" cuando un usuario busca un slug ASCII (ej. "munoz" -> ["muñoz"]).
 */
export function buildEnieVariants(slug: string, maxVariants = 6): string[] {
  if (!slug || slug.includes("ñ") || !slug.includes("n")) {
    return [];
  }

  const variants: string[] = [];
  for (let i = 0; i < slug.length && variants.length < maxVariants; i += 1) {
    if (slug[i] === "n") {
      variants.push(`${slug.slice(0, i)}ñ${slug.slice(i + 1)}`);
    }
  }
  return variants;
}

/**
 * Escapa caracteres especiales de RegExp y crea un matcher de palabra exacta
 * pensado para ejecutarse sobre texto previamente normalizado con normalizeText().
 *
 * Un apellido unido por guion a otro (ej. "Sarmiento-Suárez") se considera un
 * apellido distinto: no matchea "Sarmiento" ni como primera ni como segunda parte.
 */
export function createExactWordRegex(term: string): RegExp {
  const escaped = normalizeText(term).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(
    `(?<![\\p{L}\\p{N}])(?<!\\p{L}-)${escaped}(?![\\p{L}\\p{N}])(?!-\\p{L})`,
    "iu"
  );
}

/**
 * Valida que el input cumpla las reglas del spec:
 * - Solo letras Unicode (incluye tildes, ñ, ü), espacios, guiones '-' y apóstrofes "'"
 * - Largo entre 2 y 30 caracteres (ya recortado)
 * - Máximo 3 palabras y al menos una letra
 */
export function isValidSurnameInput(raw: string): boolean {
  const cleaned = normalizeSurnameInput(raw);
  if (
    cleaned.length < SURNAME_MIN_LENGTH ||
    cleaned.length > SURNAME_MAX_LENGTH
  ) {
    return false;
  }
  if (!ALLOWED_SURNAME_CHARS.test(cleaned) || !HAS_LETTER.test(cleaned)) {
    return false;
  }
  const words = cleaned.split(" ");
  if (words.length > SURNAME_MAX_WORDS) {
    return false;
  }
  return true;
}

function capitalizeSegment(segment: string): string {
  if (!segment) return "";
  const lower = segment.toLocaleLowerCase("es");
  return lower.charAt(0).toLocaleUpperCase("es") + lower.slice(1);
}

function formatDisplayWord(word: string, index: number): string {
  const lower = word.toLocaleLowerCase("es");
  if (index > 0 && SURNAME_PARTICLES.has(lower)) {
    return lower;
  }

  return word
    .split("-")
    .map((hyphenPart) =>
      hyphenPart
        .split("'")
        .map((aposPart) => capitalizeSegment(aposPart))
        .join("'")
    )
    .join("-");
}

/**
 * Convierte un apellido crudo (o slug de URL) en un objeto ParsedSurname.
 * Devuelve null si el input es inválido.
 */
export function parseSurname(input: string): ParsedSurname | null {
  const raw = normalizeSurnameInput(input);
  if (!isValidSurnameInput(raw)) {
    return null;
  }

  const rawWords = raw.split(" ");
  const displayName = rawWords
    .map((word, idx) => formatDisplayWord(word, idx))
    .join(" ");

  const normalized = normalizeText(raw);
  const slug = toSurnameSlug(raw);

  if (slug.length < SURNAME_MIN_LENGTH) {
    return null;
  }

  const tokens = normalized.split(/[\s]+/).filter(Boolean);
  const coreTokens = tokens.filter((token) => !SURNAME_PARTICLES.has(token));
  const effectiveCoreTokens = coreTokens.length > 0 ? coreTokens : tokens;

  const isCompound = tokens.length >= 2;
  const queryPlain = normalized;
  const queryExactPhrase = isCompound ? `"${queryPlain}"` : queryPlain;
  const queryCompact = normalized.replace(/[\s'-]+/g, "");
  const exactRegex = createExactWordRegex(queryPlain);

  return {
    raw,
    slug,
    displayName,
    queryPlain,
    queryExactPhrase,
    queryCompact,
    isCompound,
    tokens,
    coreTokens: effectiveCoreTokens,
    exactRegex,
  };
}
