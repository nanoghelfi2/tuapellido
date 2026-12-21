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

/**
 * Fuente real de cada ítem. Permite rotular el origen en la UI y en las Stories
 * y calcular el `mode` de cada slot (D-038).
 */
export type SourceOrigin =
  | "aic"
  | "europeana"
  | "smithsonian"
  | "openlibrary"
  | "internet-archive"
  | "deezer"
  | "itunes"
  | "gbif"
  | "crossref";

export interface GbifSpecies {
  key: number;
  scientificName: string;
  kingdomLabel: string;
  taxonomy: string;
  url: string;
  /** Variante latina que matcheó (ej. "borgesii"). Rotula el origen del match. */
  matchedVariant: string | null;
  /** Nombre común original en inglés (GBIF), si existe. */
  commonNameOriginal: string | null;
  /** Nombre común en español: nativo de GBIF (spa) o traducido. */
  commonNameEs: string | null;
}

export interface ArtWork {
  id: number;
  title: string;
  artist: string;
  date: string;
  type: string;
  imageUrl: string | null;
  url: string;
  origin: SourceOrigin;
}

export interface SciencePaper {
  doi: string;
  /** Título en español (traducido cuando corresponde). */
  title: string;
  /** Título original tal como lo publicó Crossref (D-034). */
  titleOriginal: string;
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
  origin: SourceOrigin;
}

export interface MusicTrack {
  trackId: number;
  title: string;
  artist: string;
  album: string;
  coverUrl: string | null;
  /**
   * Indica si la pista ofrece vista previa bajo demanda (Deezer vía `/api/preview/[id]`
   * o iTunes vía `/api/preview/itunes/[id]`, D-040). Nunca se persiste la URL del audio.
   */
  hasPreview: boolean;
  origin: SourceOrigin;
  /** Enlace a tienda (iTunes `trackViewUrl`). Null en Deezer. */
  storeUrl: string | null;
  /** ID numérico original de iTunes para pedir el preview fresco bajo demanda (D-040). */
  itunesTrackId?: number | null;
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

export type SlotState = "exact" | "fallback" | "empty";

/**
 * - primary: todos los ítems vienen de la fuente primaria del módulo.
 * - merged: primaria más complemento (todos los ítems matchean el apellido).
 * - fallback: la primaria no aportó nada y el dato viene de un complemento etiquetado.
 */
export type SlotMode = "primary" | "fallback" | "merged";

export interface SlotStatus<T> {
  data: T | null;
  status: SlotState;
  mode: SlotMode;
  /** Etiquetas de las fuentes que aportaron datos al slot. */
  sources: string[];
  source: string;
  label: string;
  note?: string;
}

export interface DossierSlots {
  places: SlotStatus<WorldPlace[]>;
  asteroid: SlotStatus<NasaAsteroid>;
  people: SlotStatus<WikidataEntity[]>;
  music: SlotStatus<MusicTrack[]>;
  science: SlotStatus<DossierPayload["science"]>;
  species: SlotStatus<GbifSpecies[]>;
  art: SlotStatus<ArtWork[]>;
  books: SlotStatus<BookItem[]>;
  tv: SlotStatus<DossierPayload["tv"]>;
}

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
  slots?: DossierSlots;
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
