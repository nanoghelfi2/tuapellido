import { fetchJson } from "@/lib/http";
import {
  applyAuthorDiversity,
  matchesExactSurname,
} from "@/lib/rules/filters";
import type { MusicTrack, ParsedSurname } from "@/types/dossier";

interface DeezerTrackRaw {
  id: number;
  title?: string;
  rank?: number;
  preview?: string;
  artist?: { name?: string };
  album?: {
    title?: string;
    cover_medium?: string;
    cover?: string;
  };
}

interface DeezerResponse {
  data?: DeezerTrackRaw[];
}

/**
 * IMPORTANTE: Nunca guardar la URL temporal de audio (preview) de Deezer.
 * Solo se persiste `trackId`, metadata y `hasPreview: Boolean(preview)`.
 * El MP3 fresco se obtiene bajo demanda vía `/api/preview/[id]` al tocar Play.
 */
export async function searchDeezerMusic(
  surname: ParsedSurname
): Promise<MusicTrack[]> {
  const url = `https://api.deezer.com/search?q=${encodeURIComponent(surname.queryPlain)}&limit=25`;
  const res = await fetchJson<DeezerResponse>(url);
  if (!res.ok) {
    throw new Error(`Deezer API failed with HTTP ${res.status}`);
  }

  const tracks = res.data?.data ?? [];

  const matched = tracks
    .filter(
      (track) =>
        matchesExactSurname(track.title, surname.exactRegex) ||
        matchesExactSurname(track.artist?.name, surname.exactRegex) ||
        matchesExactSurname(track.album?.title, surname.exactRegex)
    )
    .sort((a, b) => (b.rank ?? 0) - (a.rank ?? 0));

  const diversified = applyAuthorDiversity(
    matched,
    (track) => track.artist?.name || "desconocido",
    2,
    5
  );

  return diversified.map((track) => ({
    trackId: track.id,
    title: track.title || "Sin título",
    artist: track.artist?.name || "Artista desconocido",
    album: track.album?.title || "",
    coverUrl: track.album?.cover_medium || track.album?.cover || null,
    hasPreview: Boolean(track.preview),
    origin: "deezer" as const,
    storeUrl: null,
  }));
}
