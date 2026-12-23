import { SURNAME_PARTICLES } from "./config";
import { normalizeText, parseSurname } from "./surname";

/** Rutas propias del sitio que nunca son un expediente. */
export const RESERVED_SLUGS: ReadonlySet<string> = new Set([
  "apellidos",
  "api",
  "sitemap.xml",
  "robots.txt",
]);

/**
 * Slugs generados por bots y scanners (D-043). Se comparan contra el slug completo,
 * nunca por token: "new" se excluye, pero un compuesto que lo contenga no.
 * Si se modifica, actualizar también `scripts/sql/sitemap-audit.sql` y `sitemap-purge.sql`.
 */
export const NON_SURNAME_SLUGS: ReadonlySet<string> = new Set([
  "auth",
  "wordpress",
  "whitepaper",
  "tokenomics",
  "privacy",
  "how-to-buy",
  "docs",
  "about",
  "contract",
  "contact",
  "contact-us",
  "buy",
  "create",
  "launch",
  "app",
  "new",
  "launchpad",
  "asd",
  "ca",
]);

const LOCAL_BLOCKLIST: ReadonlySet<string> = new Set([
  "hitler",
  "nazi",
  "nazis",
  "porno",
  "pornografia",
  "puta",
  "puto",
  "pelotudo",
  "boludo",
  "forro",
  "concha",
  "pija",
  "verga",
  "culo",
  "mierda",
  "fuck",
  "shit",
  "bitch",
  "cunt",
]);

/** Chequeo síncrono contra la blocklist local de moderación (por token). */
export function isLocallyBlocked(input: string): boolean {
  const tokens = normalizeText(input).split(/[\s'-]+/).filter(Boolean);
  return tokens.some((token) => LOCAL_BLOCKLIST.has(token));
}

const TRIPLE_LETTER = /(\p{L})\1\1/u;
const LATIN_LONG_TOKEN = /^[a-zñ]{5,}$/;
const LATIN_VOWEL = /[aeiouy]/;

/**
 * Heurística conservadora: letra repetida 3 veces o 5+ letras latinas sin vocales.
 * Admite apellidos cortos sin vocales (ej. "ng") y otros alfabetos.
 */
function isGibberishToken(token: string): boolean {
  return (
    TRIPLE_LETTER.test(token) ||
    (LATIN_LONG_TOKEN.test(token) && !LATIN_VOWEL.test(token))
  );
}

/**
 * Indica si un slug puede indexarse: no es reservado ni está en una blocklist,
 * es canónico (la misma forma que exige la ruta `[slug]`) y parece un apellido.
 */
export function isIndexableSlug(slug: string): boolean {
  const normalized = slug.trim().toLowerCase();
  if (RESERVED_SLUGS.has(normalized) || NON_SURNAME_SLUGS.has(normalized)) {
    return false;
  }
  if (isLocallyBlocked(normalized)) return false;

  // Mismo parseo que `[slug]/page.tsx`: si no coincide, la URL daría 404 o redirect.
  const parsed = parseSurname(slug.replace(/-/g, " "));
  if (!parsed || parsed.slug !== slug) return false;

  if (parsed.tokens.every((token) => SURNAME_PARTICLES.has(token))) return false;
  return !parsed.tokens.some(isGibberishToken);
}
