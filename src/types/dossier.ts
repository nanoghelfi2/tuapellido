export interface ParsedSurname {
  raw: string;
  slug: string;
  displayName: string;
  queryPlain: string;
  queryExactPhrase: string;
  queryCompact: string;
  isCompound: boolean;
  tokens: string[];
  coreTokens: string[];
  exactRegex: RegExp;
}

export interface Coords {
  lat: number;
  lon: number;
}

export interface WikidataEntity {
  id: string;
  name: string;
  description: string;
  type: "person" | "place" | "entity";
  sitelinks: number;
  imageUrl: string | null;
  coords: Coords | null;
  url: string;
}

export interface WorldPlace {
  id: string;
  name: string;
  category: string;
  location: string;
  country: string;
  coords: Coords;
  streetViewUrl: string;
  source: "osm" | "wikidata";
}

export interface NasaAsteroid {
  name: string;
  pdes: string;
  semiMajorAxisAu: number;
  eccentricity: number;
  periodYears: number;
  diameterKm: number | null;
  jplUrl: string;
}

export interface GbifSpecies {
  key: number;
  scientificName: string;
  kingdomLabel: string;
  taxonomy: string;
  url: string;
}

export interface ArtWork {
  id: number;
  title: string;
  artist: string;
  date: string;
  type: string;
  imageUrl: string | null;
  url: string;
}

export interface SciencePaper {
  doi: string;
  title: string;
  author: string;
  year: string | number;
  journal: string;
  citations: number;
  url: string;
}

export interface TvShow {
  name: string;
  year: string;
  language: string;
  posterUrl: string | null;
  url: string;
}

export interface TvPerson {
  name: string;
  country: string;
  imageUrl: string | null;
  url: string;
}

export interface BookItem {
  key: string;
  title: string;
  author: string;
  year: string | number;
  editions: number;
  coverUrl: string | null;
}

export interface MusicTrack {
  trackId: number;
  title: string;
  artist: string;
  album: string;
  coverUrl: string | null;
  hasPreview: boolean;
}

export type ModuleKey =
  | "places"
  | "asteroid"
  | "people"
  | "music"
  | "science"
  | "species"
  | "art"
  | "books"
  | "tv";

export interface DossierPayload {
  people: WikidataEntity[];
  places: WorldPlace[];
  nasa: {
    total: number;
    featured: NasaAsteroid | null;
    others: Array<{ name: string; pdes: string }>;
  };
  species: GbifSpecies[];
  art: ArtWork[];
  science: {
    totalCitations: number;
    topJournals: string[];
    papers: SciencePaper[];
  };
  tv: {
    shows: TvShow[];
    people: TvPerson[];
  };
  books: BookItem[];
  music: MusicTrack[];
  meta: {
    generatedAt: string;
    rulesVersion: number;
    translationProvider: "gemini" | "groq" | "openrouter" | "none";
  };
}

export interface DossierHighlights {
  totalHits: number;
  placesCount: number;
  countries: string[];
  peopleCount: number;
  topPerson: string | null;
  hasAsteroid: boolean;
  asteroidName: string | null;
  speciesCount: number;
  topSpecies: string | null;
  artworksCount: number;
  papersCount: number;
  totalCitations: number;
  topJournal: string | null;
  tvCount: number;
  booksCount: number;
  tracksCount: number;
  pendingMissions: ModuleKey[];
  headlineFact: string | null;
}
