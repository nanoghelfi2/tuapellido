import { fetchJson } from "@/lib/http";
import { COMPLEMENT_TIMEOUT_MS } from "@/lib/rules/config";
import { matchesExactSurname } from "@/lib/rules/filters";
import { stableNumericId } from "@/lib/rules/licenses";
import type { MusicTrack, ParsedSurname } from "@/types/dossier";

interface ItunesTrackRaw {
  trackId?: number;
  trackName?: string;
  artistName?: string;
  collectionName?: string;
  artworkUrl100?: string;
  trackViewUrl?: string;
  /** Solo se usa como booleano (`hasPreview`); la URL NUNCA se persiste (D-040). */
  previewUrl?: string;
}

interface ItunesResponse {
  results?: ItunesTrackRaw[];
}

const MAX_RESULTS = 8;

/**
 * Complemento de Música (D-037). Se consulta solo si Deezer aporta pocas pistas.
 * Sin key. La acción principal es el enlace a tienda (`storeUrl`).
 * No se devuelve ninguna URL de preview.
 */
export async function searchItunesMusic(
  surname: ParsedSurname
): Promise<MusicTrack[]> {
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(surname.queryPlain)}&media=music&entity=song&limit=25`;
  const res = await fetchJson<ItunesResponse>(url, {
    timeoutMs: COMPLEMENT_TIMEOUT_MS,
  });
  if (!res.ok) {
    throw new Error(`iTunes Search API failed with HTTP ${res.status}`);
  }

  const results = res.data?.results ?? [];

  return results
    .filter((track) => Boolean(track.trackId && track.trackViewUrl))
    .filter(
      (track) =>
        matchesExactSurname(track.trackName, surname.exactRegex) ||
        matchesExactSurname(track.artistName, surname.exactRegex) ||
        matchesExactSurname(track.collectionName, surname.exactRegex)
    )
    .slice(0, MAX_RESULTS)
    .map((track) => ({
      // Id numérico derivado para no colisionar con los trackId de Deezer en el reproductor.
      trackId: stableNumericId(`itunes:${track.trackId}`),
      title: track.trackName || "Sin título",
      artist: track.artistName || "Artista desconocido",
      album: track.collectionName || "",
      coverUrl: track.artworkUrl100
        ? track.artworkUrl100.replace("100x100bb", "300x300bb")
        : null,
      hasPreview: Boolean(track.previewUrl),
      origin: "itunes" as const,
      storeUrl: track.trackViewUrl ?? null,
      itunesTrackId: track.trackId ?? null,
    }));
}
