import { fetchJson } from "@/lib/http";
import { matchesExactSurname } from "@/lib/rules/filters";
import type { ParsedSurname, TvPerson, TvShow } from "@/types/dossier";

interface TvMazeShowHit {
  show?: {
    name?: string;
    premiered?: string | null;
    language?: string | null;
    image?: { medium?: string | null } | null;
    url?: string;
  };
}

interface TvMazePersonHit {
  person?: {
    name?: string;
    country?: { name?: string | null } | null;
    image?: { medium?: string | null } | null;
    url?: string;
  };
}

export interface TvMazeServiceResult {
  shows: TvShow[];
  people: TvPerson[];
}

export async function searchTvMaze(
  surname: ParsedSurname
): Promise<TvMazeServiceResult> {
  const [showsRes, peopleRes] = await Promise.all([
    fetchJson<TvMazeShowHit[]>(
      `https://api.tvmaze.com/search/shows?q=${encodeURIComponent(surname.queryPlain)}`
    ),
    fetchJson<TvMazePersonHit[]>(
      `https://api.tvmaze.com/search/people?q=${encodeURIComponent(surname.queryPlain)}`
    ),
  ]);

  if (!showsRes.ok && !peopleRes.ok) {
    throw new Error(
      `TVMaze API failed with HTTP ${showsRes.status} / ${peopleRes.status}`
    );
  }

  const shows: TvShow[] = (showsRes.data ?? [])
    .map((hit) => hit.show)
    .filter((show): show is NonNullable<TvMazeShowHit["show"]> =>
      Boolean(show && matchesExactSurname(show.name, surname.exactRegex))
    )
    .slice(0, 4)
    .map((show) => ({
      name: show.name || "",
      year: show.premiered ? show.premiered.slice(0, 4) : "s/f",
      language: show.language || "",
      posterUrl: show.image?.medium ?? null,
      url: show.url || "https://www.tvmaze.com",
    }));

  const people: TvPerson[] = (peopleRes.data ?? [])
    .map((hit) => hit.person)
    .filter((person): person is NonNullable<TvMazePersonHit["person"]> =>
      Boolean(person && matchesExactSurname(person.name, surname.exactRegex))
    )
    .slice(0, 5)
    .map((person) => ({
      name: person.name || "",
      country: person.country?.name || "País desconocido",
      imageUrl: person.image?.medium ?? null,
      url: person.url || "https://www.tvmaze.com",
    }));

  return { shows, people };
}
