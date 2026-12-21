import { fetchJson } from "@/lib/http";
import { USER_AGENT } from "@/lib/rules/config";
import { matchesExactSurname } from "@/lib/rules/filters";
import type { ArtWork, ParsedSurname } from "@/types/dossier";

interface ArticResponse {
  data?: Array<{
    id: number;
    title?: string;
    artist_display?: string;
    date_display?: string;
    image_id?: string | null;
    artwork_type_title?: string;
  }>;
}

export async function searchArtInstitute(
  surname: ParsedSurname
): Promise<ArtWork[]> {
  const url = `https://api.artic.edu/api/v1/artworks/search?q=${encodeURIComponent(surname.queryPlain)}&query[term][is_public_domain]=true&fields=id,title,artist_display,date_display,image_id,artwork_type_title&limit=20`;
  const res = await fetchJson<ArticResponse>(url, {
    headers: { "AIC-User-Agent": USER_AGENT },
  });

  if (!res.ok) {
    throw new Error(`Art Institute API failed with HTTP ${res.status}`);
  }

  const works = res.data?.data ?? [];

  return works
    .filter(
      (work) =>
        matchesExactSurname(work.title, surname.exactRegex) ||
        matchesExactSurname(work.artist_display, surname.exactRegex)
    )
    .slice(0, 5)
    .map((work) => ({
      id: work.id,
      title: work.title || "Sin título",
      artist: (work.artist_display || "Artista desconocido").split("\n")[0],
      date: work.date_display || "s/f",
      type: work.artwork_type_title || "Obra",
      imageUrl: work.image_id
        ? `https://www.artic.edu/iiif/2/${work.image_id}/full/843,/0/default.jpg`
        : null,
      url: `https://www.artic.edu/artworks/${work.id}`,
      origin: "aic" as const,
    }));
}
