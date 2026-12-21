import { SOURCE_LABELS } from "./config";
import type {
  DossierPayload,
  DossierSlots,
  NasaAsteroid,
  SlotMode,
  SlotState,
  SlotStatus,
  SourceOrigin,
} from "@/types/dossier";

export interface ResolveSlotFallbackOptions<TExact, TFallback = TExact> {
  exactData: TExact | null;
  hasExact: boolean;
  source: string;
  exactLabel: string;
  fallback?: () => {
    data: TFallback;
    source: string;
    label: string;
    note?: string;
  } | null;
}

/**
 * Resuelve en cascada un slot del expediente:
 * 1) Match exacto ("exact", modo "primary")
 * 2) Indicador alternativo honesto ("fallback", modo "fallback"), nunca marcado como exacto
 * 3) Vacío ("empty") para que el layout Bento se reacomode sin huecos
 */
export function resolveSlotFallback<TExact, TFallback = TExact>({
  exactData,
  hasExact,
  source,
  exactLabel,
  fallback,
}: ResolveSlotFallbackOptions<TExact, TFallback>): SlotStatus<
  TExact | TFallback
> {
  if (hasExact && exactData !== null) {
    return {
      data: exactData,
      status: "exact",
      mode: "primary",
      sources: [source],
      source,
      label: exactLabel,
    };
  }

  const fallbackResult = fallback ? fallback() : null;
  if (fallbackResult) {
    return {
      data: fallbackResult.data,
      status: "fallback",
      mode: "fallback",
      sources: [fallbackResult.source],
      source: fallbackResult.source,
      label: fallbackResult.label,
      note: fallbackResult.note,
    };
  }

  return {
    data: null,
    status: "empty",
    mode: "primary",
    sources: [source],
    source,
    label: exactLabel,
  };
}

export interface ResolveOriginSlotOptions<T extends { origin: SourceOrigin }> {
  items: T[];
  /** Orígenes que pertenecen a la fuente primaria del módulo (ej. ["aic"]). */
  primaryOrigins: SourceOrigin[];
  primarySource: string;
  exactLabel: string;
}

/**
 * Resuelve un slot de lista a partir del origen de cada ítem (D-038):
 * - Solo primaria -> mode "primary", status "exact".
 * - Primaria + complemento -> mode "merged", status "exact" (todos matchean el apellido).
 * - Solo complemento -> mode "fallback", status "fallback" con nota transparente.
 * - Sin ítems -> status "empty".
 */
export function resolveOriginSlot<T extends { origin: SourceOrigin }>({
  items,
  primaryOrigins,
  primarySource,
  exactLabel,
}: ResolveOriginSlotOptions<T>): SlotStatus<T[]> {
  if (items.length === 0) {
    return {
      data: null,
      status: "empty",
      mode: "primary",
      sources: [primarySource],
      source: primarySource,
      label: exactLabel,
    };
  }

  const primarySet = new Set<SourceOrigin>(primaryOrigins);
  const hasPrimary = items.some((item) => primarySet.has(item.origin));
  const hasComplement = items.some((item) => !primarySet.has(item.origin));

  const mode: SlotMode =
    hasPrimary && hasComplement
      ? "merged"
      : hasPrimary
        ? "primary"
        : "fallback";
  const status: SlotState = mode === "fallback" ? "fallback" : "exact";

  const sources = Array.from(
    new Set(items.map((item) => SOURCE_LABELS[item.origin]))
  );

  return {
    data: items,
    status,
    mode,
    sources,
    source: sources.join(" + "),
    label: exactLabel,
    note:
      mode === "fallback"
        ? "La fuente primaria no tuvo resultados para este apellido. Mostramos el complemento etiquetado con su origen."
        : undefined,
  };
}

export interface ResolveAsteroidSlotOptions {
  usedAsciiFallback?: boolean;
}

/**
 * Asteroide NASA/JPL:
 * - Match exacto -> status: "exact"
 * - Coincidencia únicamente mediante fallback ASCII (sin ñ) -> status: "fallback" con nota transparente
 * - Sin asteroide -> status: "empty" (sin indicador sustituto)
 */
export function resolveAsteroidSlot(
  payload: Pick<DossierPayload, "nasa">,
  options: ResolveAsteroidSlotOptions = {}
): SlotStatus<NasaAsteroid> {
  if (payload.nasa.featured && options.usedAsciiFallback) {
    return resolveSlotFallback<NasaAsteroid>({
      exactData: null,
      hasExact: false,
      source: "NASA JPL SBDB",
      exactLabel: "Asteroide con coincidencia exacta",
      fallback: () => ({
        data: payload.nasa.featured as NasaAsteroid,
        source: "NASA JPL SBDB (consulta ASCII)",
        label: "Asteroide por coincidencia ASCII",
        note: "La base de la NASA usa caracteres ASCII: mostramos el resultado encontrado sin ñ.",
      }),
    });
  }

  return resolveSlotFallback<NasaAsteroid>({
    exactData: payload.nasa.featured,
    hasExact: Boolean(payload.nasa.featured),
    source: "NASA JPL SBDB",
    exactLabel: "Asteroide con coincidencia exacta",
  });
}

export interface ResolveDossierSlotsOptions {
  nasaUsedAsciiFallback?: boolean;
}

export function resolveDossierSlots(
  payload: Omit<DossierPayload, "slots">,
  options: ResolveDossierSlotsOptions = {}
): DossierSlots {
  return {
    places: resolveSlotFallback({
      exactData: payload.places,
      hasExact: payload.places.length > 0,
      source: "OpenStreetMap + Wikidata",
      exactLabel: "Lugares en el mundo",
    }),
    asteroid: resolveAsteroidSlot(payload, {
      usedAsciiFallback: options.nasaUsedAsciiFallback,
    }),
    people: resolveSlotFallback({
      exactData: payload.people,
      hasExact: payload.people.length > 0,
      source: "Wikipedia / Wikidata",
      exactLabel: "Personas y Famosos",
    }),
    music: resolveOriginSlot({
      items: payload.music,
      primaryOrigins: ["deezer"],
      primarySource: SOURCE_LABELS.deezer,
      exactLabel: "Música",
    }),
    science: resolveSlotFallback({
      exactData: payload.science,
      hasExact: payload.science.papers.length > 0,
      source: "Crossref",
      exactLabel: "Ciencia y Papers",
    }),
    species: resolveSlotFallback({
      exactData: payload.species,
      hasExact: payload.species.length > 0,
      source: "GBIF",
      exactLabel: "Biología y Especies",
    }),
    art: resolveOriginSlot({
      items: payload.art,
      primaryOrigins: ["aic"],
      primarySource: SOURCE_LABELS.aic,
      exactLabel: "Museo y Arte",
    }),
    books: resolveOriginSlot({
      items: payload.books,
      primaryOrigins: ["openlibrary"],
      primarySource: SOURCE_LABELS.openlibrary,
      exactLabel: "Libros",
    }),
    tv: resolveSlotFallback({
      exactData: payload.tv,
      hasExact: payload.tv.shows.length + payload.tv.people.length > 0,
      source: "TVMaze",
      exactLabel: "TV y Series",
    }),
  };
}
