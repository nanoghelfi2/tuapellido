import { describe, expect, it } from "vitest";
import {
  distributeLowerModules,
  estimateLowerModuleWeight,
} from "@/lib/rules/masonry";
import type { DossierPayload } from "@/types/dossier";

function createEmptyPayload(): DossierPayload {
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
      generatedAt: "2026-12-20T00:00:00.000Z",
      rulesVersion: 5,
      translationProvider: "none",
    },
  };
}

describe("distributeLowerModules", () => {
  it("devuelve columnas vacías cuando no hay módulos con datos", () => {
    const plan = distributeLowerModules(createEmptyPayload());
    expect(plan).toEqual({ leftCol: [], rightCol: [], total: 0 });
  });

  it("coloca un único módulo en la columna izquierda", () => {
    const payload = createEmptyPayload();
    payload.music = [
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
    ];

    const plan = distributeLowerModules(payload);
    expect(plan).toEqual({ leftCol: ["music"], rightCol: [], total: 1 });
  });

  it("balancea 3 módulos (caso tipo Ghelfi) poniendo el 3.º debajo de la columna más liviana", () => {
    const payload = createEmptyPayload();
    payload.music = Array.from({ length: 3 }, (_, i) => ({
      trackId: i + 1,
      title: `Tema ${i + 1}`,
      artist: "Artista",
      album: "Álbum",
      coverUrl: null,
      hasPreview: true,
      origin: "deezer" as const,
      storeUrl: null,
    }));
    payload.science = {
      totalCitations: 100,
      topJournals: ["Nature"],
      papers: Array.from({ length: 5 }, (_, i) => ({
        doi: `10.1000/${i}`,
        title: `Paper ${i}`,
        titleOriginal: `Paper ${i}`,
        author: "Ghelfi",
        year: 2022,
        journal: "Nature",
        citations: 20,
        url: `https://doi.org/10.1000/${i}`,
      })),
    };
    payload.books = Array.from({ length: 4 }, (_, i) => ({
      key: `/works/${i}`,
      title: `Libro ${i}`,
      author: "Ghelfi",
      year: 2010,
      editions: 1,
      coverUrl: null,
      origin: "openlibrary" as const,
    }));

    const plan = distributeLowerModules(payload);
    expect(plan.total).toBe(3);
    expect(plan.leftCol).toEqual(["music", "books"]);
    expect(plan.rightCol).toEqual(["science"]);
  });

  it("balancea los 6 módulos (caso tipo Borges) manteniendo alturas similares entre columnas", () => {
    const payload = createEmptyPayload();
    payload.music = Array.from({ length: 5 }, (_, i) => ({
      trackId: i + 1,
      title: `Tema ${i + 1}`,
      artist: "Borges",
      album: "Álbum",
      coverUrl: null,
      hasPreview: true,
      origin: "deezer" as const,
      storeUrl: null,
    }));
    payload.science = {
      totalCitations: 500,
      topJournals: ["Nature", "Science"],
      papers: Array.from({ length: 6 }, (_, i) => ({
        doi: `10.1000/${i}`,
        title: `Paper ${i}`,
        titleOriginal: `Paper ${i}`,
        author: "Borges",
        year: 2020,
        journal: "Nature",
        citations: 50,
        url: `https://doi.org/10.1000/${i}`,
      })),
    };
    payload.species = Array.from({ length: 5 }, (_, i) => ({
      key: i + 1,
      scientificName: `Species borgesi ${i}`,
      kingdomLabel: "Animal",
      taxonomy: "Insecta",
      url: `https://gbif.org/species/${i + 1}`,
      matchedVariant: "borgesi",
      commonNameOriginal: null,
      commonNameEs: null,
    }));
    payload.art = Array.from({ length: 6 }, (_, i) => ({
      id: i + 1,
      title: `Obra ${i}`,
      artist: "Borges",
      date: "1950",
      type: "Pintura",
      imageUrl: null,
      url: `https://artic.edu/${i}`,
      origin: "aic" as const,
    }));
    payload.books = Array.from({ length: 6 }, (_, i) => ({
      key: `/works/${i}`,
      title: `Libro ${i}`,
      author: "Borges",
      year: 1960,
      editions: 3,
      coverUrl: null,
      origin: "openlibrary" as const,
    }));
    payload.tv = {
      shows: Array.from({ length: 2 }, (_, i) => ({
        name: `Serie ${i}`,
        year: "2020",
        language: "Spanish",
        posterUrl: null,
        url: `https://tvmaze.com/shows/${i}`,
      })),
      people: Array.from({ length: 2 }, (_, i) => ({
        name: `Actor ${i}`,
        country: "Argentina",
        imageUrl: null,
        url: `https://tvmaze.com/people/${i}`,
      })),
    };

    const plan = distributeLowerModules(payload);
    expect(plan.total).toBe(6);

    const leftTotal = plan.leftCol.reduce(
      (sum, k) => sum + estimateLowerModuleWeight(k, payload),
      0,
    );
    const rightTotal = plan.rightCol.reduce(
      (sum, k) => sum + estimateLowerModuleWeight(k, payload),
      0,
    );

    expect(Math.abs(leftTotal - rightTotal)).toBeLessThan(300);
  });

  it("acota el peso estimado de Libros a la cantidad inicial visible (3 + botón Ver más)", () => {
    const withFour = createEmptyPayload();
    withFour.books = Array.from({ length: 4 }, (_, i) => ({
      key: `/works/${i}`,
      title: `Libro ${i}`,
      author: "Autor",
      year: 2000,
      editions: 1,
      coverUrl: null,
      origin: "openlibrary" as const,
    }));

    const withTwelve = createEmptyPayload();
    withTwelve.books = Array.from({ length: 12 }, (_, i) => ({
      key: `/works/${i}`,
      title: `Libro ${i}`,
      author: "Autor",
      year: 2000,
      editions: 1,
      coverUrl: null,
      origin: "openlibrary" as const,
    }));

    expect(estimateLowerModuleWeight("books", withFour)).toBe(
      estimateLowerModuleWeight("books", withTwelve),
    );
  });
});
