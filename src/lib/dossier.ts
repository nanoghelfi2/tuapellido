import { and, eq, gt, sql } from "drizzle-orm";
import { cache } from "react";
import { moderateSurname } from "@/lib/ai/moderation";
import { translateDescriptionsBatch } from "@/lib/ai/translate";
import { dossiers, getDb } from "@/lib/db";
import { RULES_VERSION } from "@/lib/rules/config";
import {
  computeDossierHighlights,
  mergeNearbyPlaces,
} from "@/lib/rules/filters";
import { parseSurname } from "@/lib/rules/surname";
import { searchArtInstitute } from "@/modules/art/services/artic";
import { searchNasaAsteroids } from "@/modules/asteroid/services/nasa";
import { searchOpenLibraryBooks } from "@/modules/books/services/openLibrary";
import { searchDeezerMusic } from "@/modules/music/services/deezer";
import { searchWikidata } from "@/modules/people/services/wikidata";
import { searchWorldPlaces } from "@/modules/places/services/photon";
import { searchCrossrefPapers } from "@/modules/science/services/crossref";
import { searchGbifSpecies } from "@/modules/species/services/gbif";
import { searchTvMaze } from "@/modules/tv/services/tvmaze";
import type { DossierHighlights, DossierPayload } from "@/types/dossier";

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;
const MAX_FAILED_APIS_FOR_CACHE = 4;

export type DossierResult =
  | { status: "invalid" }
  | { status: "blocked"; displayName: string }
  | {
      status: "ok";
      slug: string;
      displayName: string;
      payload: DossierPayload;
      highlights: DossierHighlights;
      cached: boolean;
      partial: boolean;
    };

export async function resolveDossier(rawSlug: string): Promise<DossierResult> {
  const parsed = parseSurname(rawSlug.replace(/-/g, " "));
  if (!parsed) {
    return { status: "invalid" };
  }

  const db = getDb();
  const now = new Date();

  // 1. Revisar caché válido en Neon (expires_at > NOW() y rules_version === RULES_VERSION)
  try {
    const existing = await db
      .select()
      .from(dossiers)
      .where(
        and(
          eq(dossiers.slug, parsed.slug),
          gt(dossiers.expiresAt, now),
          eq(dossiers.rulesVersion, RULES_VERSION)
        )
      )
      .limit(1);

    if (existing.length > 0) {
      const record = existing[0];
      // Incremento de vistas best-effort sin bloquear la respuesta
      db.update(dossiers)
        .set({ views: sql`${dossiers.views} + 1` })
        .where(eq(dossiers.slug, parsed.slug))
        .catch(() => {});

      return {
        status: "ok",
        slug: record.slug,
        displayName: record.displayName,
        payload: record.payload,
        highlights: record.highlights,
        cached: true,
        partial: false,
      };
    }
  } catch {
    // Si falla la lectura de DB, continuamos consultando las APIs
  }

  // 2. Moderación antes de consultar las 9 APIs
  const moderation = await moderateSurname(parsed.displayName);
  if (!moderation.allowed) {
    return { status: "blocked", displayName: parsed.displayName };
  }

  // 3. Ejecutar las 9 APIs en paralelo con Promise.allSettled
  const settled = await Promise.allSettled([
    searchWikidata(parsed),
    searchWorldPlaces(parsed),
    searchNasaAsteroids(parsed),
    searchGbifSpecies(parsed),
    searchArtInstitute(parsed),
    searchCrossrefPapers(parsed),
    searchTvMaze(parsed),
    searchOpenLibraryBooks(parsed),
    searchDeezerMusic(parsed),
  ]);

  const failedCount = settled.filter((r) => r.status === "rejected").length;
  const partial = failedCount >= MAX_FAILED_APIS_FOR_CACHE;

  const [
    wikidataRes,
    photonRes,
    nasaRes,
    gbifRes,
    artRes,
    scienceRes,
    tvRes,
    booksRes,
    musicRes,
  ] = settled;

  const wikidata =
    wikidataRes.status === "fulfilled"
      ? wikidataRes.value
      : { people: [], places: [], descriptionsToTranslate: {} };

  // 4. Traducir en un solo batch las descripciones de Wikidata que faltan en español
  const { translations, provider } = await translateDescriptionsBatch(
    wikidata.descriptionsToTranslate
  );

  const translatedPeople = wikidata.people.map((person) => ({
    ...person,
    description: translations[person.id] ?? person.description,
  }));

  const translatedWikidataPlaces = wikidata.places.map((place) => {
    const qid = place.id.replace(/^wd-/, "");
    return {
      ...place,
      location: translations[qid] ?? place.location,
    };
  });

  const photonPlaces =
    photonRes.status === "fulfilled" ? photonRes.value : [];

  // 5. Fusionar lugares OSM + Wikidata (Haversine < 1 km)
  const mergedPlaces = mergeNearbyPlaces([
    ...photonPlaces,
    ...translatedWikidataPlaces,
  ]);

  const payload: DossierPayload = {
    people: translatedPeople,
    places: mergedPlaces,
    nasa:
      nasaRes.status === "fulfilled"
        ? nasaRes.value
        : { total: 0, featured: null, others: [] },
    species: gbifRes.status === "fulfilled" ? gbifRes.value : [],
    art: artRes.status === "fulfilled" ? artRes.value : [],
    science:
      scienceRes.status === "fulfilled"
        ? scienceRes.value
        : { totalCitations: 0, topJournals: [], papers: [] },
    tv:
      tvRes.status === "fulfilled"
        ? tvRes.value
        : { shows: [], people: [] },
    books: booksRes.status === "fulfilled" ? booksRes.value : [],
    music: musicRes.status === "fulfilled" ? musicRes.value : [],
    meta: {
      generatedAt: now.toISOString(),
      rulesVersion: RULES_VERSION,
      translationProvider: provider,
    },
  };

  const highlights = computeDossierHighlights(payload);

  // 6. Persistir en Neon salvo que hayan fallado 4 o más APIs
  if (!partial) {
    const ttlMs =
      highlights.totalHits === 0 ? TWENTY_FOUR_HOURS_MS : THIRTY_DAYS_MS;
    const expiresAt = new Date(now.getTime() + ttlMs);

    try {
      await db
        .insert(dossiers)
        .values({
          slug: parsed.slug,
          displayName: parsed.displayName,
          rulesVersion: RULES_VERSION,
          payload,
          highlights,
          totalHits: highlights.totalHits,
          views: 1,
          createdAt: now,
          expiresAt,
        })
        .onConflictDoUpdate({
          target: dossiers.slug,
          set: {
            displayName: parsed.displayName,
            rulesVersion: RULES_VERSION,
            payload,
            highlights,
            totalHits: highlights.totalHits,
            expiresAt,
          },
        });
    } catch {
      // No romper el render si falla la escritura en caché
    }
  }

  return {
    status: "ok",
    slug: parsed.slug,
    displayName: parsed.displayName,
    payload,
    highlights,
    cached: false,
    partial,
  };
}

/**
 * Envuelto en React.cache() para evitar doble ejecución entre generateMetadata y page.tsx.
 */
export const getOrCreateDossier = cache(resolveDossier);
