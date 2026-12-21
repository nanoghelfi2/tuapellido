import { USER_AGENT } from "@/lib/rules/config";

const IMAGE_TIMEOUT_MS = 3000;
const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

function normalizeMimeType(contentType: string | null): string | null {
  if (!contentType) return null;
  const rawMime = contentType.split(";")[0]?.trim().toLowerCase() ?? "";
  if (!ALLOWED_MIME_TYPES.has(rawMime)) return null;
  return rawMime === "image/jpg" ? "image/jpeg" : rawMime;
}

function isAllowedImageUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * Descarga una imagen externa en servidor con User-Agent y timeout corto,
 * convirtiéndola a data URL base64 para Satori/next-og.
 * Si falla por red, CORS/403, timeout, tamaño o formato no soportado, devuelve null.
 */
export async function fetchImageAsDataUrl(
  url: string | null | undefined,
  timeoutMs = IMAGE_TIMEOUT_MS
): Promise<string | null> {
  if (!url || !isAllowedImageUrl(url)) return null;

  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "image/jpeg, image/png, image/webp;q=0.9",
      },
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!response.ok) return null;

    const mime = normalizeMimeType(response.headers.get("content-type"));
    if (!mime) return null;

    const contentLengthHeader = response.headers.get("content-length");
    if (contentLengthHeader) {
      const declaredBytes = Number(contentLengthHeader);
      if (Number.isFinite(declaredBytes) && declaredBytes > MAX_IMAGE_BYTES) {
        return null;
      }
    }

    const arrayBuffer = await response.arrayBuffer();
    if (
      arrayBuffer.byteLength === 0 ||
      arrayBuffer.byteLength > MAX_IMAGE_BYTES
    ) {
      return null;
    }

    const base64 = Buffer.from(arrayBuffer).toString("base64");
    return `data:${mime};base64,${base64}`;
  } catch {
    return null;
  }
}

/**
 * Pre-fetchea en paralelo un listado deduplicado de URLs externas para un slide.
 */
export async function loadStoryImages(
  urls: Array<string | null | undefined>,
  timeoutMs = IMAGE_TIMEOUT_MS
): Promise<Record<string, string | null>> {
  const uniqueUrls = Array.from(
    new Set(urls.filter((u): u is string => Boolean(u && isAllowedImageUrl(u))))
  );

  if (uniqueUrls.length === 0) return {};

  const entries = await Promise.all(
    uniqueUrls.map(async (url) => {
      const dataUrl = await fetchImageAsDataUrl(url, timeoutMs);
      return [url, dataUrl] as const;
    })
  );

  return Object.fromEntries(entries);
}
