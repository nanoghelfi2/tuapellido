import type { ParsedSurname } from "@/types/dossier";
import {
  SURNAME_MAX_LENGTH,
  SURNAME_MAX_WORDS,
  SURNAME_MIN_LENGTH,
  SURNAME_PARTICLES,
} from "./config";

const ALLOWED_SURNAME_CHARS = /^[\p{L}\s'-]+$/u;
const HAS_LETTER = /\p{L}/u;

/**
 * Normaliza texto en NFD removiendo marcas diacríticas y pasando a minúsculas.
 */
export function normalizeText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/**
 * Escapa caracteres especiales de RegExp y crea un matcher de palabra exacta
 * pensado para ejecutarse sobre texto previamente normalizado con normalizeText().
 */
export function createExactWordRegex(term: string): RegExp {
  const escaped = normalizeText(term).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`\\b${escaped}\\b`, "i");
}

function cleanWhitespace(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

/**
 * Valida que el input cumpla las reglas del spec:
 * - Solo letras Unicode (incluye tildes, ñ, ü), espacios, guiones '-' y apóstrofes "'"
 * - Largo entre 2 y 30 caracteres (ya recortado)
 * - Máximo 3 palabras y al menos una letra
 */
export function isValidSurnameInput(raw: string): boolean {
  const cleaned = cleanWhitespace(raw);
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
  const raw = cleanWhitespace(input);
  if (!isValidSurnameInput(raw)) {
    return null;
  }

  const rawWords = raw.split(" ");
  const displayName = rawWords
    .map((word, idx) => formatDisplayWord(word, idx))
    .join(" ");

  const normalized = normalizeText(raw);

  // Slug: letras ASCII y guiones, reemplazando espacios y apóstrofes por '-'
  const slug = normalized
    .replace(/['\s]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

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
