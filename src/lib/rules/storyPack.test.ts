import { describe, expect, it } from "vitest";
import { computeDossierHighlights } from "@/lib/rules/filters";
import { resolveDossierSlots } from "@/lib/rules/slots";
import { buildStoryPackPlan, isStorySlideId } from "@/lib/rules/storyPack";
import type { DossierPayload } from "@/types/dossier";

function createBasePayload(
  overrides: Partial<Omit<DossierPayload, "slots">> = {},
  options: { nasaUsedAsciiFallback?: boolean } = {}
): DossierPayload {
  const base: Omit<DossierPayload, "slots"> = {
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
      rulesVersion: 4,
      translationProvider: "none",
    },
    ...overrides,
  };

  return {
    ...base,
    slots: resolveDossierSlots(base, options),
  };
}

describe("buildStoryPackPlan", () => {
  it("omite todos los slides cuando el expediente no tiene hallazgos", () => {
    const payload = createBasePayload();
    const highlights = computeDossierHighlights(payload);

    const plan = buildStoryPackPlan("SinDatos", payload, highlights);

    expect(plan.slides).toHaveLength(0);
    expect(plan.cover).toBeNull();
    expect(plan.contentSlides).toHaveLength(0);
  });

  it("arma portada de solo resumen con todas las placas y empaqueta Ghelfi incluyendo música sin vacíos", () => {
    const payload = createBasePayload({
      places: Array.from({ length: 5 }, (_, i) => ({
        id: `osm-${i}`,
        name: `Lugar Ghelfi ${i + 1}`,
        category: "Calle",
        location: "Italia",
        country: "Italia",
        coords: { lat: 44 + i * 0.1, lon: 11 + i * 0.1 },
        streetViewUrl: "https://maps.google.com",
        source: "osm",
      })),
      people: Array.from({ length: 7 }, (_, i) => ({
        id: `Q${i + 1}`,
        name: `Persona Ghelfi ${i + 1}`,
        description: "Figura histórica",
        type: "person",
        sitelinks: 10 - i,
        imageUrl: i < 2 ? `https://upload.wikimedia.org/p${i}.jpg` : null,
        coords: null,
        url: `https://es.wikipedia.org/wiki/P${i}`,
      })),
      music: Array.from({ length: 3 }, (_, i) => ({
        trackId: i + 1,
        title: `Tema Ghelfi ${i + 1}`,
        artist: "Artista",
        album: "Álbum",
        coverUrl: `https://e-cdns-images.dzcdn.net/cover${i}.jpg`,
        hasPreview: true,
        origin: "deezer",
        storeUrl: null,
      })),
      science: {
        totalCitations: 90,
        topJournals: ["Nature"],
        papers: Array.from({ length: 5 }, (_, i) => ({
          doi: `10.1000/g${i}`,
          title: `Paper Ghelfi ${i + 1}`,
          titleOriginal: `Paper Ghelfi ${i + 1}`,
          author: "Ghelfi",
          year: 2020 + i,
          journal: "Journal",
          citations: 20 - i,
          url: `https://doi.org/10.1000/g${i}`,
        })),
      },
      books: Array.from({ length: 5 }, (_, i) => ({
        key: `/works/OL${i}`,
        title: `Libro Ghelfi ${i + 1}`,
        author: "Autor Ghelfi",
        year: 1990 + i,
        editions: 3,
        origin: "openlibrary",
        coverUrl: `https://covers.openlibrary.org/b/id/${i}-M.jpg`,
      })),
    });

    const highlights = computeDossierHighlights(payload);
    const plan = buildStoryPackPlan("Ghelfi", payload, highlights);

    // Portada: solo resumen con las 5 placas de resultados
    expect(plan.cover?.stats).toEqual([
      { module: "places", value: "5", label: "lugares" },
      { module: "people", value: "7", label: "personas" },
      { module: "music", value: "3", label: "temas" },
      { module: "science", value: "5", label: "papers" },
      { module: "books", value: "5", label: "libros" },
    ]);

    // Incluye música y agrupa en placas llenas
    const allKinds = plan.contentSlides.flatMap((s) =>
      s.sections.map((sec) => sec.kind)
    );
    expect(allKinds).toContain("music");
    expect(allKinds).toEqual(["people", "places", "music", "books", "science"]);

    // Personas + Lugares juntos, Música + Libros juntos, Ciencia expandida con 5 papers
    expect(plan.contentSlides).toHaveLength(3);
    expect(plan.contentSlides[0].sections.map((s) => s.kind)).toEqual([
      "people",
      "places",
    ]);
    expect(plan.contentSlides[1].sections.map((s) => s.kind)).toEqual([
      "music",
      "books",
    ]);
    expect(plan.contentSlides[2].sections.map((s) => s.kind)).toEqual([
      "science",
    ]);
    const scienceSec = plan.contentSlides[2].sections[0];
    expect(scienceSec.expanded).toBe(true);
    if (scienceSec.kind === "science") {
      expect(scienceSec.items).toHaveLength(5);
    }
  });

  it("junta múltiples módulos con pocos datos en una misma placa para evitar vacíos", () => {
    const payload = createBasePayload({
      places: [
        {
          id: "osm-1",
          name: "Calle Ejemplo",
          category: "Calle",
          location: "Córdoba",
          country: "Argentina",
          coords: { lat: -31.4, lon: -64.1 },
          streetViewUrl: "https://maps.google.com",
          source: "osm",
        },
      ],
      music: [
        {
          trackId: 10,
          title: "Canción única",
          artist: "Artista",
          album: "Single",
          coverUrl: null,
          hasPreview: false,
          origin: "deezer",
          storeUrl: null,
        },
      ],
      science: {
        totalCitations: 5,
        topJournals: [],
        papers: [
          {
            doi: "10.1000/single",
            title: "Paper único",
            titleOriginal: "Paper único",
            author: "Autor",
            year: 2023,
            journal: "Rev",
            citations: 5,
            url: "https://doi.org/10.1000/single",
          },
        ],
      },
    });

    const highlights = computeDossierHighlights(payload);
    const plan = buildStoryPackPlan("Ejemplo", payload, highlights);

    // En lugar de 3 placas casi vacías, empaqueta todo en 1 placa de contenido (+ cover)
    expect(plan.contentSlides).toHaveLength(1);
    expect(plan.contentSlides[0].sections.map((s) => s.kind)).toEqual([
      "places",
      "music",
      "science",
    ]);
    expect(plan.slides.map((s) => s.order)).toEqual([1, 2]);
  });

  it("preserva ñ/tildes y conserva el estado fallback honesto del asteroide", () => {
    const payload = createBasePayload(
      {
        nasa: {
          total: 1,
          featured: {
            name: "12345 Munoz",
            pdes: "12345",
            semiMajorAxisAu: 2.6,
            eccentricity: 0.14,
            periodYears: 4.2,
            diameterKm: 6.4,
            jplUrl: "https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=12345",
          },
          others: [],
        },
      },
      { nasaUsedAsciiFallback: true }
    );

    const highlights = computeDossierHighlights(payload);
    const plan = buildStoryPackPlan("Muñoz", payload, highlights);

    expect(plan.displayName).toBe("Muñoz");
    expect(plan.contentSlides).toHaveLength(1);
    const asteroidSec = plan.contentSlides[0].sections[0];
    expect(asteroidSec.kind).toBe("asteroid");
    if (asteroidSec.kind === "asteroid") {
      expect(asteroidSec.slot.status).toBe("fallback");
      expect(asteroidSec.slot.note).toBeTruthy();
    }
  });

  it("valida correctamente los IDs de slides soportados", () => {
    expect(isStorySlideId("cover")).toBe(true);
    expect(isStorySlideId("slide-2")).toBe(true);
    expect(isStorySlideId("slide-3")).toBe(true);
    expect(isStorySlideId("slide-4")).toBe(true);
    expect(isStorySlideId("slide-5")).toBe(true);
    expect(isStorySlideId("unknown")).toBe(false);
    expect(isStorySlideId(null)).toBe(false);
  });
});
