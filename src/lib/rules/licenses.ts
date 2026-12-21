/**
 * Reglas puras de licencias para los conectores de imágenes (D-035).
 * Solo se aceptan obras CC0 o dominio público, para no reutilizar material con restricciones.
 */

const OPEN_RIGHTS_URL = /creativecommons\.org\/publicdomain\/(zero|mark)\//i;
const OPEN_ACCESS_LABEL = /^(cc0|public domain)$/i;

/** Europeana expone la licencia como URL (`rights`). */
export function isOpenLicenseUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  return OPEN_RIGHTS_URL.test(url);
}

/** Smithsonian expone `usage.access` como etiqueta ("CC0", "Public Domain", etc.). */
export function isOpenAccessLabel(label: string | null | undefined): boolean {
  if (!label) return false;
  return OPEN_ACCESS_LABEL.test(label.trim());
}

/**
 * Id numérico estable (hash FNV-1a de 32 bits) para ítems cuyo id original es texto.
 * Se usa como key de React y como `id` numérico de ArtWork.
 */
export function stableNumericId(value: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}
