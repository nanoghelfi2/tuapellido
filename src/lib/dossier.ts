import { and, desc, eq, gt, inArray, ne, sql } from "drizzle-orm";
import { cache } from "react";
import { moderateSurname } from "@/lib/ai/moderation";
import { translateFieldsBatch } from "@/lib/ai/translate";
import { dossiers, getDb } from "@/lib/db";
import {
  ART_MAX_ITEMS,
  BOOKS_MAX_ITEMS,
  MUSIC_COMPLEMENT_THRESHOLD,
  MUSIC_MAX_ITEMS,
  RULES_VERSION,
} from "@/lib/rules/config";
import {
  computeDossierHighlights,
  mergeNearbyPlaces,
} from "@/lib/rules/filters";
import {
  mergeWithComplement,
  normalizeMergeKey,
  shouldRunArtFallback,
} from "@/lib/rules/merge";
import { isIndexableDossier } from "@/lib/rules/seo";
import { resolveDossierSlots } from "@/lib/rules/slots";
import {
  buildEnieVariants,
  parseSurname,
  safeDecodeSlugSegment,
} from "@/lib/rules/surname";
import { searchArtInstitute } from "@/modules/art/services/artic";
import { searchEuropeanaArt } from "@/modules/art/services/europeana";
import { searchSmithsonianArt } from "@/modules/art/services/smithsonian";
import { searchNasaAsteroids } from "@/modules/asteroid/services/nasa";
import { searchInternetArchiveBooks } from "@/modules/books/services/internetArchive";
import { searchOpenLibraryBooks } from "@/modules/books/services/openLibrary";
import { searchDeezerMusic } from "@/modules/music/services/deezer";
import { searchItunesMusic } from "@/modules/music/services/itunes";
import { searchWikidata } from "@/modules/people/services/wikidata";
import { searchWorldPlaces } from "@/modules/places/services/photon";
import { searchCrossrefPapers } from "@/modules/science/services/crossref";
import { searchGbifSpecies } from "@/modules/species/services/gbif";
import { searchTvMaze } from "@/modules/tv/services/tvmaze";
import type {
  ArtWork,
  BookItem,
  DossierHighlights,
  DossierPayload,
  GbifSpecies,
  MusicTrack,
  SciencePaper,
} from "@/types/dossier";

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;
const MAX_FAILED_APIS_FOR_CACHE = 4;
/** Cantidad de fuentes primarias. Solo ellas cuentan para el umbral de APIs caídas (D-038). */
const PRIMARY_API_COUNT = 9;

export type DossierResult =
  | { status: "invalid" }
  | { status: "blocked"; displayName: string }
  | {
      status: "ok";
      slug: string;
      displayName: string;
      payload: DossierPayload;
      highlights: DossierHighlights;
      updatedAt: string;
      cached: boolean;
      partial: boolean;
    };

export interface DossierLinkItem {
  slug: string;
  displayName: string;
}

export async function resolveDossier(rawSlug: string): Promise<DossierResult> {
  const decoded = safeDecodeSlugSegment(rawSlug);
  const parsed = parseSurname(decoded.replace(/-/g, " "));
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

      const updatedAtDate = record.updatedAt ?? record.createdAt;
      const updatedAt =
        updatedAtDate instanceof Date
          ? updatedAtDate.toISOString()
          : record.payload.meta?.generatedAt ?? now.toISOString();

      return {
        status: "ok",
        slug: record.slug,
        displayName: record.displayName,
        payload: record.payload,
        highlights: record.highlights,
        updatedAt,
        cached: true,
        partial: false,
      };
    }
  } catch {
    // Si falla la lectura de DB, continuamos consultando las APIs
  }

  // 2. Moderación antes de consultar las APIs
  const moderation = await moderateSurname(parsed.displayName);
  if (!moderation.allowed) {
    return { status: "blocked", displayName: parsed.displayName };
  }

  // 3. Ejecutar las 9 fuentes primarias y el complemento de Libros (Internet Archive) en paralelo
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
    searchInternetArchiveBooks(parsed),
  ]);

  const primarySettled = settled.slice(0, PRIMARY_API_COUNT);
  const failedCount = primarySettled.filter(
    (r) => r.status === "rejected"
  ).length;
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
    internetArchiveRes,
  ] = settled;

  const wikidata =
    wikidataRes.status === "fulfilled"
      ? wikidataRes.value
      : { people: [], places: [], descriptionsToTranslate: {} };

  // 4. Complementos condicionales (sumatoria acotada, D-035 y D-037)

  // Arte: solo si AIC queda por debajo del umbral
  const artPrimary: ArtWork[] = artRes.status === "fulfilled" ? artRes.value : [];
  let artComplement: ArtWork[] = [];
  if (shouldRunArtFallback(artPrimary.length)) {
    const artFallbackSettled = await Promise.allSettled([
      searchEuropeanaArt(parsed),
      searchSmithsonianArt(parsed),
    ]);
    artComplement = artFallbackSettled.flatMap((r) =>
      r.status === "fulfilled" ? r.value : []
    );
  }
  const art = mergeWithComplement<ArtWork>({
    primary: artPrimary,
    complement: artComplement,
    getKey: (work) => normalizeMergeKey(work.title, work.artist, work.date),
    max: ART_MAX_ITEMS,
  });

  // Música: iTunes solo si Deezer aporta pocas pistas
  const musicPrimary: MusicTrack[] =
    musicRes.status === "fulfilled" ? musicRes.value : [];
  let musicComplement: MusicTrack[] = [];
  if (musicPrimary.length < MUSIC_COMPLEMENT_THRESHOLD) {
    const itunesSettled = await Promise.allSettled([searchItunesMusic(parsed)]);
    musicComplement = itunesSettled.flatMap((r) =>
      r.status === "fulfilled" ? r.value : []
    );
  }
  const music = mergeWithComplement<MusicTrack>({
    primary: musicPrimary,
    complement: musicComplement,
    getKey: (track) => normalizeMergeKey(track.title, track.artist),
    max: MUSIC_MAX_ITEMS,
  });

  // Libros: Open Library + Internet Archive (ya ejecutados en paralelo)
  const booksPrimary: BookItem[] = booksRes.status === "fulfilled" ? booksRes.value : [];
  const booksComplement: BookItem[] =
    internetArchiveRes.status === "fulfilled" ? internetArchiveRes.value : [];
  const books = mergeWithComplement<BookItem>({
    primary: booksPrimary,
    complement: booksComplement,
    getKey: (book) => normalizeMergeKey(book.title, book.author, book.year),
    max: BOOKS_MAX_ITEMS,
  });

  const species: GbifSpecies[] =
    gbifRes.status === "fulfilled" ? gbifRes.value : [];
  const science: DossierPayload["science"] =
    scienceRes.status === "fulfilled"
      ? scienceRes.value
      : { totalCitations: 0, topJournals: [], papers: [] };

  // 5. Traducir en un solo batch (D-034): descripciones de Wikidata, títulos de papers y nombres comunes de GBIF
  const translationInput: Record<string, string> = {};
  for (const [qid, text] of Object.entries(wikidata.descriptionsToTranslate)) {
    translationInput[`wd:${qid}`] = text;
  }
  for (const paper of science.papers) {
    translationInput[`cr:${paper.doi}`] = paper.titleOriginal;
  }
  for (const item of species) {
    if (!item.commonNameEs && item.commonNameOriginal && item.key) {
      translationInput[`gbif:${item.key}`] = item.commonNameOriginal;
    }
  }

  const { translations, provider } = await translateFieldsBatch(translationInput);
  const tr = (key: string): string | undefined => translations[key];

  const translatedPeople = wikidata.people.map((person) => ({
    ...person,
    description: tr(`wd:${person.id}`) ?? person.description,
  }));

  const translatedWikidataPlaces = wikidata.places.map((place) => {
    const qid = place.id.replace(/^wd-/, "");
    return {
      ...place,
      location: tr(`wd:${qid}`) ?? place.location,
    };
  });

  const photonPlaces =
    photonRes.status === "fulfilled" ? photonRes.value : [];

  // 6. Fusionar lugares OSM + Wikidata (Haversine < 1 km)
  const mergedPlaces = mergeNearbyPlaces([
    ...photonPlaces,
    ...translatedWikidataPlaces,
  ]);

  const nasaValue =
    nasaRes.status === "fulfilled"
      ? nasaRes.value
      : { total: 0, featured: null, others: [], usedAsciiFallback: false };

  const translatedScience: DossierPayload["science"] = {
    ...science,
    papers: science.papers.map(
      (paper: SciencePaper): SciencePaper => ({
        ...paper,
        title: tr(`cr:${paper.doi}`) ?? paper.titleOriginal,
      })
    ),
  };

  const speciesWithNames: GbifSpecies[] = species.map((item) => ({
    ...item,
    commonNameEs:
      item.commonNameEs ??
      (item.commonNameOriginal && item.key
        ? tr(`gbif:${item.key}`) ?? null
        : null),
  }));

  const basePayload: Omit<DossierPayload, "slots"> = {
    people: translatedPeople,
    places: mergedPlaces,
    nasa: {
      total: nasaValue.total,
      featured: nasaValue.featured,
      others: nasaValue.others,
    },
    species: speciesWithNames,
    art,
    science: translatedScience,
    tv:
      tvRes.status === "fulfilled"
        ? tvRes.value
        : { shows: [], people: [] },
    books,
    music,
    meta: {
      generatedAt: now.toISOString(),
      rulesVersion: RULES_VERSION,
      translationProvider: provider,
    },
  };

  const payload: DossierPayload = {
    ...basePayload,
    slots: resolveDossierSlots(basePayload, {
      nasaUsedAsciiFallback: Boolean(nasaValue.usedAsciiFallback),
    }),
  };

  const highlights = computeDossierHighlights(payload);

  // 7. Persistir en Neon salvo que hayan fallado 4 o más fuentes primarias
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
          updatedAt: now,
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
            updatedAt: now,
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
    updatedAt: now.toISOString(),
    cached: false,
    partial,
  };
}

/**
 * Envuelto en React.cache() para evitar doble ejecución entre generateMetadata y page.tsx.
 */
export const getOrCreateDossier = cache(resolveDossier);

/**
 * Si un usuario busca un slug sin ñ (ej. "munoz") y existe una variante con ñ
 * en Neon (ej. "muñoz"), devuelve una sugerencia discreta sin fusionar expedientes.
 */
export async function findEnieSuggestion(
  slug: string
): Promise<DossierLinkItem | null> {
  const variants = buildEnieVariants(slug);
  if (variants.length === 0) return null;

  try {
    const db = getDb();
    const rows = await db
      .select({
        slug: dossiers.slug,
        displayName: dossiers.displayName,
        totalHits: dossiers.totalHits,
      })
      .from(dossiers)
      .where(
        and(inArray(dossiers.slug, variants), gt(dossiers.totalHits, 0))
      )
      .orderBy(desc(dossiers.totalHits))
      .limit(1);

    if (rows.length > 0) {
      return { slug: rows[0].slug, displayName: rows[0].displayName };
    }
  } catch {
    // Best-effort: nunca bloquear el render
  }

  return null;
}

/**
 * Devuelve expedientes recientemente indexados reales en Neon que pasan isIndexableDossier.
 */
export async function getRecentlyIndexedDossiers(
  limit = 8
): Promise<DossierLinkItem[]> {
  try {
    const db = getDb();
    const now = new Date();
    const rows = await db
      .select({
        slug: dossiers.slug,
        displayName: dossiers.displayName,
        payload: dossiers.payload,
        highlights: dossiers.highlights,
      })
      .from(dossiers)
      .where(and(gt(dossiers.totalHits, 0), gt(dossiers.expiresAt, now)))
      .orderBy(desc(dossiers.updatedAt))
      .limit(limit * 3);

    const result: DossierLinkItem[] = [];
    const seen = new Set<string>();
    for (const row of rows) {
      if (seen.has(row.slug)) continue;
      if (!isIndexableDossier(row.payload, row.highlights)) continue;
      seen.add(row.slug);
      result.push({ slug: row.slug, displayName: row.displayName });
      if (result.length >= limit) break;
    }
    return result;
  } catch {
    return [];
  }
}

/**
 * Devuelve todos los expedientes indexables (isIndexableDossier) ordenados por slug.
 * Usado por la página /apellidos. Límite alineado con el sitemap.
 */
export async function getIndexableDossiers(
  limit = 10000
): Promise<DossierLinkItem[]> {
  try {
    const db = getDb();
    const now = new Date();
    const rows = await db
      .select({
        slug: dossiers.slug,
        displayName: dossiers.displayName,
        payload: dossiers.payload,
        highlights: dossiers.highlights,
      })
      .from(dossiers)
      .where(and(gt(dossiers.totalHits, 0), gt(dossiers.expiresAt, now)))
      .orderBy(dossiers.slug)
      .limit(limit);

    const seen = new Set<string>();
    const result: DossierLinkItem[] = [];
    for (const row of rows) {
      if (seen.has(row.slug)) continue;
      if (!isIndexableDossier(row.payload, row.highlights)) continue;
      seen.add(row.slug);
      result.push({ slug: row.slug, displayName: row.displayName });
    }
    return result;
  } catch {
    return [];
  }
}

/**
 * Devuelve otros expedientes indexables reales para enlazado interno al pie de [slug].
 * Prioriza apellidos que comparten la misma letra inicial y completa con recientes.
 */
export async function getRelatedIndexableDossiers(
  currentSlug: string,
  limit = 8
): Promise<DossierLinkItem[]> {
  try {
    const db = getDb();
    const now = new Date();
    const rows = await db
      .select({
        slug: dossiers.slug,
        displayName: dossiers.displayName,
        payload: dossiers.payload,
        highlights: dossiers.highlights,
      })
      .from(dossiers)
      .where(
        and(
          ne(dossiers.slug, currentSlug),
          gt(dossiers.totalHits, 0),
          gt(dossiers.expiresAt, now)
        )
      )
      .orderBy(desc(dossiers.updatedAt))
      .limit(60);

    const initial = currentSlug.charAt(0).toLocaleLowerCase("es");
    const sameLetter: DossierLinkItem[] = [];
    const others: DossierLinkItem[] = [];
    const seen = new Set<string>();

    for (const row of rows) {
      if (seen.has(row.slug)) continue;
      if (!isIndexableDossier(row.payload, row.highlights)) continue;
      seen.add(row.slug);
      const item = { slug: row.slug, displayName: row.displayName };
      if (row.slug.charAt(0).toLocaleLowerCase("es") === initial) {
        sameLetter.push(item);
      } else {
        others.push(item);
      }
    }

    return [...sameLetter, ...others].slice(0, limit);
  } catch {
    return [];
  }
}
