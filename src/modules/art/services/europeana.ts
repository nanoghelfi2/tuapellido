import { fetchJson } from "@/lib/http";
import { COMPLEMENT_TIMEOUT_MS } from "@/lib/rules/config";
import { matchesExactSurname } from "@/lib/rules/filters";
import { isOpenLicenseUrl, stableNumericId } from "@/lib/rules/licenses";
import type { ArtWork, ParsedSurname } from "@/types/dossier";

interface EuropeanaItem {
  id?: string;
  guid?: string;
  title?: string[];
  dcCreator?: string[];
  year?: string[];
  edmPreview?: string[];
  rights?: string[];
}

interface EuropeanaResponse {
  success?: boolean;
  items?: EuropeanaItem[];
}

const MAX_RESULTS = 5;

/**
 * Complemento de Arte (D-035). Solo se consulta cuando AIC queda por debajo del umbral.
 * Sin `EUROPEANA_API_KEY` devuelve lista vacía sin llamar a la red.
 */
export async function searchEuropeanaArt(
  surname: ParsedSurname
): Promise<ArtWork[]> {
  const apiKey = process.env.EUROPEANA_API_KEY;
  if (!apiKey) return [];

  const url = `https://api.europeana.eu/record/v2/search.json?wskey=${encodeURIComponent(apiKey)}&query=${encodeURIComponent(surname.queryExactPhrase)}&qf=TYPE:IMAGE&media=true&rows=20&profile=standard`;
  const res = await fetchJson<EuropeanaResponse>(url, {
    timeoutMs: COMPLEMENT_TIMEOUT_MS,
  });
  if (!res.ok) {
    throw new Error(`Europeana API failed with HTTP ${res.status}`);
  }

  const items = res.data?.items ?? [];

  return items
    .filter((item) => isOpenLicenseUrl(item.rights?.[0]))
    .filter((item) => Boolean(item.edmPreview?.[0]))
    .filter(
      (item) =>
        matchesExactSurname(item.title?.[0], surname.exactRegex) ||
        (item.dcCreator ?? []).some((creator) =>
          matchesExactSurname(creator, surname.exactRegex)
        )
    )
    .slice(0, MAX_RESULTS)
    .map((item) => {
      const id = item.id ?? item.guid ?? "";
      return {
        id: stableNumericId(`europeana:${id}`),
        title: item.title?.[0] || "Sin título",
        artist: item.dcCreator?.[0] || "Artista desconocido",
        date: item.year?.[0] || "s/f",
        type: "Obra",
        imageUrl: item.edmPreview?.[0] ?? null,
        url: `https://www.europeana.eu/item${id}`,
        origin: "europeana" as const,
      };
    });
}
