import { describe, expect, it } from "vitest";
import {
  resolveAsteroidSlot,
  resolveDossierSlots,
  resolveOriginSlot,
  resolveSlotFallback,
} from "@/lib/rules/slots";
import type { ArtWork, DossierPayload } from "@/types/dossier";

function makeBasePayload(
  overrides: Partial<Omit<DossierPayload, "slots">> = {}
): Omit<DossierPayload, "slots"> {
  return {
    people: [],
    places: [],
    nasa: { total: 0, featured: null, others: [] },
    species: [],
    art: [],
    science: { totalCitations: 0, topJournals: [], papers: [] },
    tv: { shows: [], people: [] },
    books: [],
    music: [],
    meta: {
      generatedAt: "2026-12-19T00:00:00.000Z",
      rulesVersion: 2,
      translationProvider: "none",
    },
    ...overrides,
  };
}

const BORGES_ASTEROID = {
  name: "11510 Borges (1990 VV8)",
  pdes: "11510",
  semiMajorAxisAu: 2.86,
  eccentricity: 0.07,
  periodYears: 4.84,
  diameterKm: 6.5,
  jplUrl: "https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=11510",
};

describe("resolveAsteroidSlot", () => {
  it("devuelve status='exact' cuando NASA tiene un asteroide con match exacto", () => {
    const slot = resolveAsteroidSlot(
      makeBasePayload({
        nasa: { total: 1, featured: BORGES_ASTEROID, others: [] },
      })
    );

    expect(slot.status).toBe("exact");
    expect(slot.source).toBe("NASA JPL SBDB");
    expect(slot.data).toEqual(BORGES_ASTEROID);
    expect(slot.note).toBeUndefined();
  });

  it("devuelve status='empty' sin indicador sustituto cuando NASA no tiene asteroide, aunque haya hallazgos en otras fuentes", () => {
    const slot = resolveAsteroidSlot(
      makeBasePayload({
        places: [
          {
            id: "osm-1",
            name: "Calle De la Cruz",
            category: "Calle",
            location: "Córdoba, Argentina",
            country: "Argentina",
            coords: { lat: -31.4, lon: -64.18 },
            streetViewUrl: "https://maps.google.com",
            source: "osm",
          },
        ],
        books: [
          {
            key: "/works/OL1W",
            title: "Libro ejemplo",
            author: "Autor De la Cruz",
            year: 2020,
            editions: 2,
            coverUrl: null,
            origin: "openlibrary",
          },
        ],
      })
    );

    expect(slot.status).toBe("empty");
    expect(slot.data).toBeNull();
    expect(slot.note).toBeUndefined();
  });
});

describe("resolveDossierSlots", () => {
  it("marca todos los slots como 'empty' cuando ninguna fuente tiene resultados", () => {
    const slots = resolveDossierSlots(makeBasePayload());

    expect(slots.asteroid.status).toBe("empty");
    expect(slots.asteroid.data).toBeNull();
    expect(slots.people.status).toBe("empty");
    expect(slots.music.status).toBe("empty");
    expect(slots.places.status).toBe("empty");
  });

  it("marca 'exact' los slots con datos y 'empty' los que no tienen", () => {
    const slots = resolveDossierSlots(
      makeBasePayload({
        music: [
          {
            trackId: 1,
            title: "Tema",
            artist: "Artista",
            album: "Álbum",
            coverUrl: null,
            hasPreview: true,
            origin: "deezer",
            storeUrl: null,
          },
        ],
      })
    );

    expect(slots.music.status).toBe("exact");
    expect(slots.music.mode).toBe("primary");
    expect(slots.books.status).toBe("empty");
  });
});

function makeArt(origin: ArtWork["origin"], id: number): ArtWork {
  return {
    id,
    title: `Obra ${id}`,
    artist: "Artista",
    date: "1900",
    type: "Pintura",
    imageUrl: null,
    url: "https://example.test/obra",
    origin,
  };
}

describe("resolveOriginSlot", () => {
  const base = {
    primaryOrigins: ["aic" as const],
    primarySource: "Art Institute of Chicago",
    exactLabel: "Museo y Arte",
  };

  it("usa mode 'primary' y status 'exact' cuando todos los ítems vienen de la primaria", () => {
    const slot = resolveOriginSlot({
      ...base,
      items: [makeArt("aic", 1), makeArt("aic", 2)],
    });

    expect(slot.status).toBe("exact");
    expect(slot.mode).toBe("primary");
    expect(slot.sources).toEqual(["Art Institute of Chicago"]);
  });

  it("usa mode 'merged' y mantiene 'exact' cuando primaria y complemento conviven", () => {
    const slot = resolveOriginSlot({
      ...base,
      items: [makeArt("aic", 1), makeArt("europeana", 2)],
    });

    expect(slot.status).toBe("exact");
    expect(slot.mode).toBe("merged");
    expect(slot.sources).toEqual(["Art Institute of Chicago", "Europeana"]);
    expect(slot.note).toBeUndefined();
  });

  it("usa mode 'fallback' y status 'fallback' con nota cuando solo hay complemento", () => {
    const slot = resolveOriginSlot({
      ...base,
      items: [makeArt("europeana", 1), makeArt("smithsonian", 2)],
    });

    expect(slot.status).toBe("fallback");
    expect(slot.mode).toBe("fallback");
    expect(slot.sources).toEqual(["Europeana", "Smithsonian"]);
    expect(slot.note).toBeTruthy();
  });

  it("devuelve status 'empty' sin datos", () => {
    const slot = resolveOriginSlot({ ...base, items: [] as ArtWork[] });

    expect(slot.status).toBe("empty");
    expect(slot.data).toBeNull();
    expect(slot.mode).toBe("primary");
  });
});

describe("resolveSlotFallback modes", () => {
  it("expone mode 'primary' y sources en el caso exacto", () => {
    const result = resolveSlotFallback({
      exactData: [1],
      hasExact: true,
      source: "Fuente X",
      exactLabel: "Etiqueta",
    });

    expect(result.mode).toBe("primary");
    expect(result.sources).toEqual(["Fuente X"]);
  });

  it("expone mode 'fallback' y la fuente alternativa cuando se usa el fallback", () => {
    const result = resolveSlotFallback({
      exactData: null,
      hasExact: false,
      source: "Fuente X",
      exactLabel: "Etiqueta",
      fallback: () => ({
        data: "alt",
        source: "Fuente Y",
        label: "Alternativa",
      }),
    });

    expect(result.mode).toBe("fallback");
    expect(result.sources).toEqual(["Fuente Y"]);
  });
});

describe("resolveSlotFallback", () => {
  it("devuelve 'empty' cuando no hay match exacto ni fallback", () => {
    const empty = resolveSlotFallback({
      exactData: null,
      hasExact: false,
      source: "Fuente X",
      exactLabel: "Etiqueta",
    });

    expect(empty.status).toBe("empty");
    expect(empty.data).toBeNull();
  });

  it("usa el fallback genérico con status='fallback' y nota cuando no hay match exacto", () => {
    const result = resolveSlotFallback({
      exactData: null,
      hasExact: false,
      source: "Fuente X",
      exactLabel: "Etiqueta",
      fallback: () => ({
        data: "alternativo",
        source: "Fuente Y",
        label: "Alternativa",
        note: "Indicador alternativo",
      }),
    });

    expect(result.status).toBe("fallback");
    expect(result.data).toBe("alternativo");
    expect(result.note).toBe("Indicador alternativo");
  });
});
