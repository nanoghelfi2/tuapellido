import type {
  Coords,
  DossierHighlights,
  DossierPayload,
  ModuleKey,
  WorldPlace,
} from "@/types/dossier";
import {
  MAX_ITEMS_PER_AUTHOR,
  MERGE_PLACES_MAX_DISTANCE_KM,
  TOP_SCIENCE_JOURNALS,
} from "./config";
import { normalizeText } from "./surname";

/**
 * Verifica coincidencia exacta del apellido sobre un texto cualquiera
 * normalizando primero en NFD sin tildes.
 */
export function matchesExactSurname(
  text: string | null | undefined,
  exactRegex: RegExp
): boolean {
  if (!text) return false;
  return exactRegex.test(normalizeText(text));
}

/**
 * Calcula la distancia en kilómetros entre dos coordenadas usando Haversine.
 */
export function haversineDistanceKm(a: Coords, b: Coords): number {
  const EARTH_RADIUS_KM = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);

  const h =
    sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon;

  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Fusiona lugares cercanos (por defecto < 1 km) para evitar pines duplicados
 * entre Photon/OSM y Wikidata. Prioriza el primer elemento (orden de entrada).
 */
export function mergeNearbyPlaces(
  places: WorldPlace[],
  maxDistanceKm: number = MERGE_PLACES_MAX_DISTANCE_KM
): WorldPlace[] {
  const merged: WorldPlace[] = [];

  for (const candidate of places) {
    const isDuplicate = merged.some(
      (existing) =>
        haversineDistanceKm(existing.coords, candidate.coords) < maxDistanceKm
    );
    if (!isDuplicate) {
      merged.push(candidate);
    }
  }

  return merged;
}

/**
 * Regla de diversidad para Open Library y Deezer:
 * En una primera pasada permite hasta `maxPerKey` (por defecto 2) ítems por autor/artista,
 * y luego rellena con los restantes hasta alcanzar `limit` (si se indica).
 */
export function applyAuthorDiversity<T>(
  items: T[],
  getKey: (item: T) => string,
  maxPerKey: number = MAX_ITEMS_PER_AUTHOR,
  limit?: number
): T[] {
  const counts = new Map<string, number>();
  const primary: T[] = [];
  const overflow: T[] = [];

  for (const item of items) {
    const normalizedKey = normalizeText(getKey(item) || "unknown");
    const current = counts.get(normalizedKey) ?? 0;

    if (current < maxPerKey) {
      counts.set(normalizedKey, current + 1);
      primary.push(item);
    } else {
      overflow.push(item);
    }
  }

  const combined = [...primary, ...overflow];
  return typeof limit === "number" ? combined.slice(0, limit) : combined;
}

export function isTopScienceJournal(journal: string): boolean {
  const normalized = normalizeText(journal);
  return TOP_SCIENCE_JOURNALS.some(
    (top) => normalizeText(top) === normalized
  );
}

/**
 * Calcula los highlights y el headlineFact determinístico del expediente.
 * Orden de impacto del headlineFact según spec:
 * 1. Asteroide NASA
 * 2. Especie biológica
 * 3. Paper en revista top / +500 citas
 * 4. Obra de museo
 * 5. Lugares en X países
 * 6. Libros / Música
 */
export function computeDossierHighlights(
  payload: DossierPayload
): DossierHighlights {
  const placesCount = payload.places.length;
  const countries = Array.from(
    new Set(payload.places.map((p) => p.country).filter(Boolean))
  );
  const peopleCount = payload.people.length;
  const topPerson = payload.people[0]?.name ?? null;
  const hasAsteroid = Boolean(payload.nasa.featured);
  const asteroidName = payload.nasa.featured?.name ?? null;
  const speciesCount = payload.species.length;
  const topSpecies = payload.species[0]?.scientificName ?? null;
  const artworksCount = payload.art.length;
  const papersCount = payload.science.papers.length;
  const totalCitations = payload.science.totalCitations;
  const topJournal = payload.science.topJournals[0] ?? null;
  const tvCount = payload.tv.shows.length + payload.tv.people.length;
  const booksCount = payload.books.length;
  const tracksCount = payload.music.length;

  const moduleCounts: Array<[ModuleKey, number]> = [
    ["places", placesCount],
    ["asteroid", hasAsteroid ? 1 : 0],
    ["people", peopleCount],
    ["music", tracksCount],
    ["science", papersCount],
    ["species", speciesCount],
    ["art", artworksCount],
    ["books", booksCount],
    ["tv", tvCount],
  ];

  const pendingMissions = moduleCounts
    .filter(([, count]) => count === 0)
    .map(([key]) => key);

  const totalHits =
    placesCount +
    (hasAsteroid ? 1 : 0) +
    peopleCount +
    tracksCount +
    papersCount +
    speciesCount +
    artworksCount +
    booksCount +
    tvCount;

  let headlineFact: string | null = null;

  if (hasAsteroid && asteroidName) {
    headlineFact = `Tiene un asteroide registrado en la NASA: ${asteroidName}`;
  } else if (speciesCount > 0 && topSpecies) {
    headlineFact = `Da nombre a una especie biológica: ${topSpecies}`;
  } else if (topJournal) {
    headlineFact = `Aparece en publicaciones de ${topJournal} (${totalCitations.toLocaleString("es-AR")} citas)`;
  } else if (totalCitations >= 500) {
    headlineFact = `Acumula ${totalCitations.toLocaleString("es-AR")} citas en papers científicos`;
  } else if (artworksCount > 0) {
    headlineFact = `${artworksCount} ${artworksCount === 1 ? "obra" : "obras"} en el Art Institute of Chicago`;
  } else if (placesCount > 0) {
    headlineFact =
      countries.length > 1
        ? `${placesCount} lugares en ${countries.length} países del mundo`
        : `${placesCount} ${placesCount === 1 ? "lugar" : "lugares"} en el mapa mundial`;
  } else if (booksCount > 0) {
    headlineFact = `${booksCount} ${booksCount === 1 ? "libro" : "libros"} en Open Library`;
  } else if (tracksCount > 0) {
    headlineFact = `${tracksCount} ${tracksCount === 1 ? "tema musical" : "temas musicales"} para escuchar`;
  }

  return {
    totalHits,
    placesCount,
    countries,
    peopleCount,
    topPerson,
    hasAsteroid,
    asteroidName,
    speciesCount,
    topSpecies,
    artworksCount,
    papersCount,
    totalCitations,
    topJournal,
    tvCount,
    booksCount,
    tracksCount,
    pendingMissions,
    headlineFact,
  };
}
