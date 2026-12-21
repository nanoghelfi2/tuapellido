import type { SourceOrigin } from "@/types/dossier";

export const RULES_VERSION = 5;

export const USER_AGENT = "TuApellidoFun/1.0 (+https://tuapellido.fun)";

export const SERVICE_TIMEOUT_MS = 6000;

/** Timeout de los conectores complementarios (Europeana, Smithsonian, IA, iTunes, nombres GBIF). D-035 a D-037 */
export const COMPLEMENT_TIMEOUT_MS = 4000;

/** Si AIC devuelve menos obras que esto, se consultan Europeana y Smithsonian (D-035). */
export const ART_FALLBACK_THRESHOLD = 3;
export const ART_MAX_ITEMS = 6;

/** Tope final de libros combinados Open Library + Internet Archive (D-036). */
export const BOOKS_MAX_ITEMS = 6;

/** Si Deezer aporta menos pistas que esto, se consulta iTunes como complemento (D-037). */
export const MUSIC_COMPLEMENT_THRESHOLD = 3;
export const MUSIC_MAX_ITEMS = 8;

/** Etiquetas legibles por fuente, usadas para rotular el origen de cada ítem. */
export const SOURCE_LABELS: Record<SourceOrigin, string> = {
  aic: "Art Institute of Chicago",
  europeana: "Europeana",
  smithsonian: "Smithsonian",
  openlibrary: "Open Library",
  "internet-archive": "Internet Archive",
  deezer: "Deezer",
  itunes: "iTunes",
  gbif: "GBIF",
  crossref: "Crossref",
};

export const MODERATION_TIMEOUT_MS = 2500;

export const SURNAME_MIN_LENGTH = 2;
export const SURNAME_MAX_LENGTH = 30;
export const SURNAME_MAX_WORDS = 3;

export const SURNAME_PARTICLES = new Set([
  "de",
  "del",
  "la",
  "las",
  "los",
  "di",
  "da",
  "van",
  "von",
  "y",
]);

/**
 * Q-IDs de Wikidata a ignorar:
 * - Q101352: apellido
 * - Q4167410: página de desambiguación
 * - Q3863, Q386724, Q6999: asteroides / objetos astronómicos (van por NASA SBDB)
 */
export const WIKIDATA_IGNORED_QIDS = new Set([
  "Q101352",
  "Q4167410",
  "Q3863",
  "Q386724",
  "Q6999",
]);

export const OSM_KEY_LABELS: Record<string, string> = {
  highway: "🛣️ Calle / Camino",
  place: "🏘️ Pueblo / Localidad",
  amenity: "☕ Lugar público",
  shop: "🏪 Comercio",
  leisure: "🌳 Plaza / Parque",
  tourism: "🏨 Turismo",
  natural: "⛰️ Geografía",
  railway: "🚉 Estación",
  building: "🏛️ Edificio",
};

export const OSM_VALUE_LABELS: Record<string, string> = {
  bakery: "Panadería",
  restaurant: "Restaurante",
  cafe: "Cafetería",
  bar: "Bar",
  clothes: "Indumentaria",
  jewellery: "Joyería",
  jewelry: "Joyería",
  shoes: "Zapatería",
  supermarket: "Supermercado",
  convenience: "Kiosco / Almacén",
  hairdresser: "Peluquería",
  car_repair: "Taller mecánico",
  pharmacy: "Farmacia",
  hotel: "Hotel",
  village: "Pueblo",
  hamlet: "Aldea / Paraje",
  isolated_dwelling: "Caserío / Paraje",
  town: "Ciudad pequeña",
  suburb: "Barrio",
  residential: "Calle residencial",
  park: "Parque",
  bus_stop: "Parada de colectivo",
  halt: "Estación / Apeadero",
};

export const OSM_IGNORED_VALUES = new Set([
  "yes",
  "unclassified",
  "road",
  "unknown",
]);

export const GBIF_BACKBONE_DATASET_KEY =
  "d7dddbf4-2cf0-4f39-9b2a-bb099caae36c";

export const GBIF_KINGDOM_LABELS: Record<string, string> = {
  Animalia: "🐾 Animal",
  Plantae: "🌿 Planta",
  Fungi: "🍄 Hongo",
  Bacteria: "🦠 Bacteria",
  Chromista: "🌊 Alga / Cromista",
  Protozoa: "🔬 Protozoo",
};

export const TOP_SCIENCE_JOURNALS = [
  "Nature",
  "Science",
  "PNAS",
  "Proceedings of the National Academy of Sciences",
  "The Lancet",
  "Lancet",
  "Cell",
  "NEJM",
  "New England Journal of Medicine",
] as const;

export const MAX_ITEMS_PER_AUTHOR = 2;
export const MERGE_PLACES_MAX_DISTANCE_KM = 1;
