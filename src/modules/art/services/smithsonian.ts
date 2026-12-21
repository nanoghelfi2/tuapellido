import { fetchJson } from "@/lib/http";
import { COMPLEMENT_TIMEOUT_MS } from "@/lib/rules/config";
import { matchesExactSurname } from "@/lib/rules/filters";
import { isOpenAccessLabel, stableNumericId } from "@/lib/rules/licenses";
import type { ArtWork, ParsedSurname } from "@/types/dossier";

interface SmithsonianMedia {
  type?: string;
  content?: string;
  thumbnail?: string;
  usage?: { access?: string };
}

interface SmithsonianRow {
  id?: string;
  title?: string;
  content?: {
    descriptiveNonRepeating?: {
      record_link?: string;
      title?: { content?: string };
      online_media?: { media?: SmithsonianMedia[] };
    };
    freetext?: {
      name?: Array<{ content?: string }>;
      date?: Array<{ content?: string }>;
    };
  };
}

interface SmithsonianResponse {
  response?: { rows?: SmithsonianRow[] };
}

const MAX_RESULTS = 5;

/**
 * Complemento de Arte (D-035). Solo se consulta cuando AIC queda por debajo del umbral.
 * Sin `SMITHSONIAN_API_KEY` devuelve lista vacía sin llamar a la red.
 */
export async function searchSmithsonianArt(
  surname: ParsedSurname
): Promise<ArtWork[]> {
  const apiKey = process.env.SMITHSONIAN_API_KEY;
  if (!apiKey) return [];

  const url = `https://api.si.edu/openaccess/api/v1.0/search?q=${encodeURIComponent(surname.queryExactPhrase)}&rows=20&api_key=${encodeURIComponent(apiKey)}`;
  const res = await fetchJson<SmithsonianResponse>(url, {
    timeoutMs: COMPLEMENT_TIMEOUT_MS,
  });
  if (!res.ok) {
    throw new Error(`Smithsonian API failed with HTTP ${res.status}`);
  }

  const rows = res.data?.response?.rows ?? [];
  const works: ArtWork[] = [];

  for (const row of rows) {
    if (works.length >= MAX_RESULTS) break;

    const record = row.content?.descriptiveNonRepeating;
    const link = record?.record_link;
    if (!link || !link.startsWith("http")) continue;

    const title = row.title ?? record?.title?.content ?? "Sin título";
    const artist = row.content?.freetext?.name?.[0]?.content ?? "";
    if (
      !matchesExactSurname(title, surname.exactRegex) &&
      !matchesExactSurname(artist, surname.exactRegex)
    ) {
      continue;
    }

    // Solo imágenes con licencia abierta (CC0 o dominio público) y una URL usable.
    const media = (record?.online_media?.media ?? []).find(
      (m) =>
        m.type?.toLowerCase().includes("image") &&
        isOpenAccessLabel(m.usage?.access) &&
        Boolean(m.content || m.thumbnail)
    );
    if (!media) continue;

    works.push({
      id: stableNumericId(`smithsonian:${row.id ?? link}`),
      title,
      artist: artist || "Artista desconocido",
      date: row.content?.freetext?.date?.[0]?.content || "s/f",
      type: "Obra",
      imageUrl: media.content || media.thumbnail || null,
      url: link,
      origin: "smithsonian",
    });
  }

  return works;
}
