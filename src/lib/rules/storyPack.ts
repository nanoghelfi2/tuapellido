import { resolveAsteroidSlot } from "@/lib/rules/slots";
import type {
  ArtWork,
  BookItem,
  DossierHighlights,
  DossierPayload,
  GbifSpecies,
  MusicTrack,
  NasaAsteroid,
  SciencePaper,
  SlotStatus,
  TvPerson,
  TvShow,
  WikidataEntity,
  WorldPlace,
} from "@/types/dossier";
import {
  STORY_SLIDE_IDS,
  type StoryContentSlide,
  type StoryContentSlideId,
  type StoryCoverData,
  type StoryPackPlan,
  type StorySection,
  type StorySlideDescriptor,
  type StorySlideId,
  type StoryStatItem,
} from "@/types/story";

const CONTENT_SLIDE_IDS: StoryContentSlideId[] = [
  "slide-2",
  "slide-3",
  "slide-4",
  "slide-5",
];

const MAX_SLIDE_WEIGHT = 1.05;

export function isStorySlideId(value: string | null): value is StorySlideId {
  return (
    value !== null &&
    (STORY_SLIDE_IDS as readonly string[]).includes(value)
  );
}

function truncateText(text: string, maxLength: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, maxLength - 1).trimEnd()}…`;
}

/**
 * Devuelve TODAS las placas de resultados encontrados (en el mismo orden que MetricsBar)
 * para mostrarlas una abajo de la otra en la portada de resumen.
 */
function selectCoverStats(highlights: DossierHighlights): StoryStatItem[] {
  const items: StoryStatItem[] = [];

  if (highlights.placesCount > 0) {
    items.push({
      module: "places",
      value: String(highlights.placesCount),
      label: highlights.placesCount === 1 ? "lugar" : "lugares",
    });
  }
  if (highlights.hasAsteroid) {
    items.push({
      module: "asteroid",
      value: "1",
      label: "asteroide",
    });
  }
  if (highlights.peopleCount > 0) {
    items.push({
      module: "people",
      value: String(highlights.peopleCount),
      label: highlights.peopleCount === 1 ? "persona" : "personas",
    });
  }
  if (highlights.tracksCount > 0) {
    items.push({
      module: "music",
      value: String(highlights.tracksCount),
      label: highlights.tracksCount === 1 ? "tema" : "temas",
    });
  }
  if (highlights.papersCount > 0) {
    items.push({
      module: "science",
      value: String(highlights.papersCount),
      label: highlights.papersCount === 1 ? "paper" : "papers",
    });
  }
  if (highlights.speciesCount > 0) {
    items.push({
      module: "species",
      value: String(highlights.speciesCount),
      label: highlights.speciesCount === 1 ? "especie" : "especies",
    });
  }
  if (highlights.artworksCount > 0) {
    items.push({
      module: "art",
      value: String(highlights.artworksCount),
      label: highlights.artworksCount === 1 ? "obra" : "obras",
    });
  }
  if (highlights.booksCount > 0) {
    items.push({
      module: "books",
      value: String(highlights.booksCount),
      label: highlights.booksCount === 1 ? "libro" : "libros",
    });
  }
  if (highlights.tvCount > 0) {
    items.push({
      module: "tv",
      value: String(highlights.tvCount),
      label: "TV",
    });
  }

  return items;
}

function selectPeopleForStory(
  people: WikidataEntity[],
  limit: number
): WikidataEntity[] {
  return [...people]
    .sort((a, b) => {
      const imgDiff = Number(Boolean(b.imageUrl)) - Number(Boolean(a.imageUrl));
      if (imgDiff !== 0) return imgDiff;
      return b.sitelinks - a.sitelinks;
    })
    .slice(0, limit)
    .map((person) => ({
      ...person,
      name: truncateText(person.name, 46),
      description: truncateText(
        person.description || "Registro en Wikipedia",
        78
      ),
    }));
}

function selectPlacesForStory(
  places: WorldPlace[],
  limit: number
): WorldPlace[] {
  const picked: WorldPlace[] = [];
  const usedCountries = new Set<string>();

  for (const place of places) {
    if (picked.length >= limit) break;
    const countryKey = place.country.toLowerCase();
    if (countryKey && !usedCountries.has(countryKey)) {
      usedCountries.add(countryKey);
      picked.push(place);
    }
  }

  for (const place of places) {
    if (picked.length >= limit) break;
    if (!picked.some((p) => p.id === place.id)) {
      picked.push(place);
    }
  }

  return picked.map((place) => ({
    ...place,
    name: truncateText(place.name, 40),
    location: truncateText(place.location || place.country, 48),
  }));
}

function selectMusicForStory(
  tracks: MusicTrack[],
  limit: number
): MusicTrack[] {
  return [...tracks]
    .sort((a, b) => {
      const complementDiff =
        Number(a.origin === "itunes") - Number(b.origin === "itunes");
      if (complementDiff !== 0) return complementDiff;
      return Number(Boolean(b.coverUrl)) - Number(Boolean(a.coverUrl));
    })
    .slice(0, limit)
    .map((track) => ({
      ...track,
      title: truncateText(track.title, 46),
      artist: truncateText(track.artist, 36),
      album: truncateText(track.album, 36),
    }));
}

/**
 * En la placa combinada de Libros y Arte, la fuente primaria tiene prioridad sobre
 * los complementos (D-035, D-036). El tope de ítems siempre se respeta con `limit`.
 */
function isComplementOrigin(origin: string | undefined): boolean {
  return origin !== undefined && origin !== "openlibrary" && origin !== "aic";
}

function selectBooksForStory(books: BookItem[], limit: number): BookItem[] {
  return [...books]
    .sort((a, b) => {
      const complementDiff =
        Number(isComplementOrigin(a.origin)) - Number(isComplementOrigin(b.origin));
      if (complementDiff !== 0) return complementDiff;
      const coverDiff =
        Number(Boolean(b.coverUrl)) - Number(Boolean(a.coverUrl));
      if (coverDiff !== 0) return coverDiff;
      return b.editions - a.editions;
    })
    .slice(0, limit)
    .map((book) => ({
      ...book,
      title: truncateText(book.title, 48),
      author: truncateText(book.author, 36),
    }));
}

function selectArtForStory(artworks: ArtWork[], limit: number): ArtWork[] {
  return [...artworks]
    .sort((a, b) => {
      const complementDiff =
        Number(isComplementOrigin(a.origin)) - Number(isComplementOrigin(b.origin));
      if (complementDiff !== 0) return complementDiff;
      return Number(Boolean(b.imageUrl)) - Number(Boolean(a.imageUrl));
    })
    .slice(0, limit)
    .map((art) => ({
      ...art,
      title: truncateText(art.title, 48),
      artist: truncateText(art.artist, 36),
      date: truncateText(art.date, 22),
    }));
}

function selectPapersForStory(
  papers: SciencePaper[],
  limit: number
): SciencePaper[] {
  return [...papers]
    .sort((a, b) => b.citations - a.citations)
    .slice(0, limit)
    .map((paper) => ({
      ...paper,
      title: truncateText(paper.title, 78),
      author: truncateText(paper.author, 38),
      journal: truncateText(paper.journal, 40),
    }));
}

function selectSpeciesForStory(
  species: GbifSpecies[],
  limit: number
): GbifSpecies[] {
  return species.slice(0, limit).map((item) => ({
    ...item,
    scientificName: truncateText(item.scientificName, 54),
    taxonomy: truncateText(item.taxonomy, 56),
  }));
}

function selectTvForStory(
  tv: DossierPayload["tv"],
  limit: number
): { shows: TvShow[]; people: TvPerson[] } {
  const shows = tv.shows.slice(0, limit).map((s) => ({
    ...s,
    name: truncateText(s.name, 44),
  }));
  const remaining = Math.max(0, limit - shows.length);
  const people = tv.people.slice(0, remaining).map((p) => ({
    ...p,
    name: truncateText(p.name, 44),
  }));
  return { shows, people };
}

interface CandidateSection {
  kind: StorySection["kind"];
  weight: number;
  build: (expanded: boolean) => StorySection;
}

const SECTION_SHORT_LABELS: Record<StorySection["kind"], string> = {
  people: "Personas",
  places: "Lugares",
  music: "Música",
  books: "Libros",
  art: "Arte",
  asteroid: "Cosmos",
  science: "Ciencia",
  species: "Especies",
  tv: "TV",
};

const SECTION_BADGES: Record<StorySection["kind"], string> = {
  people: "Personas",
  places: "Territorio",
  music: "Música",
  books: "Libros",
  art: "Museo & Arte",
  asteroid: "Cosmos",
  science: "Ciencia",
  species: "Biología",
  tv: "TV & Series",
};

function formatJoinLabels(labels: string[]): string {
  if (labels.length === 0) return "";
  if (labels.length === 1) return labels[0];
  if (labels.length === 2) return `${labels[0]} y ${labels[1]}`;
  return `${labels.slice(0, -1).join(", ")} y ${labels[labels.length - 1]}`;
}

function buildCandidates(
  payload: DossierPayload,
  highlights: DossierHighlights,
  asteroidSlot: SlotStatus<NasaAsteroid>
): CandidateSection[] {
  const candidates: CandidateSection[] = [];

  if (payload.people.length > 0) {
    candidates.push({
      kind: "people",
      weight: payload.people.length >= 3 ? 0.52 : 0.36,
      build: (expanded) => ({
        kind: "people",
        items: selectPeopleForStory(payload.people, expanded ? 4 : 2),
        total: payload.people.length,
        expanded,
      }),
    });
  }

  if (payload.places.length > 0) {
    candidates.push({
      kind: "places",
      weight: payload.places.length >= 3 ? 0.5 : 0.36,
      build: (expanded) => ({
        kind: "places",
        items: selectPlacesForStory(payload.places, expanded ? 6 : 4),
        mapPoints: payload.places.map((place) => place.coords),
        countries: highlights.countries.slice(0, 5),
        total: payload.places.length,
        expanded,
      }),
    });
  }

  if (payload.music.length > 0) {
    candidates.push({
      kind: "music",
      weight: payload.music.length >= 3 ? 0.48 : 0.32,
      build: (expanded) => ({
        kind: "music",
        items: selectMusicForStory(payload.music, expanded ? 5 : 3),
        total: payload.music.length,
        expanded,
      }),
    });
  }

  if (payload.books.length > 0) {
    candidates.push({
      kind: "books",
      weight: payload.books.length >= 3 ? 0.48 : 0.32,
      build: (expanded) => ({
        kind: "books",
        items: selectBooksForStory(payload.books, expanded ? 4 : 2),
        total: payload.books.length,
        expanded,
      }),
    });
  }

  if (payload.art.length > 0) {
    candidates.push({
      kind: "art",
      weight: payload.art.length >= 2 ? 0.5 : 0.36,
      build: (expanded) => ({
        kind: "art",
        items: selectArtForStory(payload.art, expanded ? 4 : 2),
        total: payload.art.length,
        expanded,
      }),
    });
  }

  if (asteroidSlot.status !== "empty" && asteroidSlot.data !== null) {
    candidates.push({
      kind: "asteroid",
      weight: 0.58,
      build: (expanded) => ({
        kind: "asteroid",
        slot: asteroidSlot,
        expanded,
      }),
    });
  }

  if (payload.science.papers.length > 0) {
    candidates.push({
      kind: "science",
      weight: payload.science.papers.length >= 3 ? 0.46 : 0.32,
      build: (expanded) => ({
        kind: "science",
        items: selectPapersForStory(payload.science.papers, expanded ? 5 : 2),
        totalPapers: payload.science.papers.length,
        totalCitations: payload.science.totalCitations,
        topJournals: payload.science.topJournals.slice(0, 3),
        expanded,
      }),
    });
  }

  if (payload.species.length > 0) {
    candidates.push({
      kind: "species",
      weight: payload.species.length >= 3 ? 0.4 : 0.28,
      build: (expanded) => ({
        kind: "species",
        items: selectSpeciesForStory(payload.species, expanded ? 5 : 2),
        total: payload.species.length,
        expanded,
      }),
    });
  }

  const tvTotal = payload.tv.shows.length + payload.tv.people.length;
  if (tvTotal > 0) {
    candidates.push({
      kind: "tv",
      weight: tvTotal >= 3 ? 0.44 : 0.3,
      build: (expanded) => {
        const picked = selectTvForStory(payload.tv, expanded ? 4 : 2);
        return {
          kind: "tv",
          shows: picked.shows,
          people: picked.people,
          total: tvTotal,
          expanded,
        };
      },
    });
  }

  return candidates;
}

/**
 * Empaqueta los candidatos en hasta 4 placas de contenido combinando secciones
 * cuando tienen pocos datos para evitar placas medio vacías.
 */
function packCandidatesIntoSlides(
  candidates: CandidateSection[]
): StoryContentSlide[] {
  const buckets: Array<{ items: CandidateSection[]; weight: number }> = [];

  for (const candidate of candidates) {
    const current = buckets[buckets.length - 1];
    const canJoinCurrent =
      current &&
      current.items.length < 3 &&
      current.weight + candidate.weight <= MAX_SLIDE_WEIGHT;

    if (canJoinCurrent) {
      current.items.push(candidate);
      current.weight += candidate.weight;
    } else if (buckets.length < CONTENT_SLIDE_IDS.length) {
      buckets.push({ items: [candidate], weight: candidate.weight });
    } else if (current && current.items.length < 3) {
      // Si ya llegamos al tope de placas de contenido, absorbemos en la última si hay espacio
      current.items.push(candidate);
      current.weight += candidate.weight;
    }
  }

  // Si la última placa quedó con 1 solo bloque liviano y la anterior tiene margen, combinarlas
  if (buckets.length >= 2) {
    const last = buckets[buckets.length - 1];
    const prev = buckets[buckets.length - 2];
    if (
      last.items.length === 1 &&
      last.weight <= 0.36 &&
      prev.items.length < 3 &&
      prev.weight + last.weight <= 1.12
    ) {
      prev.items.push(last.items[0]);
      prev.weight += last.weight;
      buckets.pop();
    }
  }

  return buckets.map((bucket, idx) => {
    const expanded = bucket.items.length === 1;
    return {
      id: CONTENT_SLIDE_IDS[idx],
      sections: bucket.items.map((item) => item.build(expanded)),
    };
  });
}

function describeContentSlide(
  slide: StoryContentSlide
): Omit<StorySlideDescriptor, "order"> {
  const labels = slide.sections.map((s) => SECTION_SHORT_LABELS[s.kind]);
  const title = formatJoinLabels(labels);
  const badge =
    slide.sections.length === 1
      ? SECTION_BADGES[slide.sections[0].kind]
      : slide.sections
          .slice(0, 2)
          .map((s) => SECTION_SHORT_LABELS[s.kind])
          .join(" & ");

  const subtitle =
    slide.sections.length === 1
      ? `Destacados de ${labels[0].toLowerCase()}`
      : `Combinado de ${title.toLowerCase()}`;

  return {
    id: slide.id,
    title,
    subtitle,
    badge,
  };
}

/**
 * Construye el plan determinista del pack de Stories:
 * - Placa 1 (cover): resumen únicamente (apellido grande + todas las placas de contadores).
 * - Placas 2..5: módulos reales empaquetados para maximizar pantalla y evitar vacíos.
 */
export function buildStoryPackPlan(
  displayName: string,
  payload: DossierPayload,
  highlights: DossierHighlights
): StoryPackPlan {
  const safeDisplayName = displayName.normalize("NFC");
  const asteroidSlot =
    payload.slots?.asteroid ?? resolveAsteroidSlot(payload);

  if (highlights.totalHits === 0) {
    return {
      displayName: safeDisplayName,
      slides: [],
      cover: null,
      contentSlides: [],
    };
  }

  const cover: StoryCoverData = {
    badge: "Expediente Global",
    stats: selectCoverStats(highlights),
  };

  const candidates = buildCandidates(payload, highlights, asteroidSlot);
  const contentSlides = packCandidatesIntoSlides(candidates);

  const rawDescriptors: Array<Omit<StorySlideDescriptor, "order">> = [
    {
      id: "cover",
      title: "Resumen",
      subtitle: "Cifras encontradas del apellido",
      badge: "Expediente Global",
    },
    ...contentSlides.map(describeContentSlide),
  ];

  const slides: StorySlideDescriptor[] = rawDescriptors.map((item, idx) => ({
    ...item,
    order: idx + 1,
  }));

  return {
    displayName: safeDisplayName,
    slides,
    cover,
    contentSlides,
  };
}
