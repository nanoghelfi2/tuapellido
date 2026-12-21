import { describe, expect, it } from "vitest";
import type { DossierPayload, WorldPlace } from "@/types/dossier";
import {
  applyAuthorDiversity,
  computeDossierHighlights,
  haversineDistanceKm,
  mergeNearbyPlaces,
} from "./filters";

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
      generatedAt: "2026-12-19T00:00:00.000Z",
      rulesVersion: 1,
      translationProvider: "none",
    },
  };
}

describe("haversineDistanceKm & mergeNearbyPlaces", () => {
  it("fusiona lugares a menos de 1 km y conserva los más lejanos", () => {
    const places: WorldPlace[] = [
      {
        id: "osm-1",
        name: "Villa Borges",
        category: "Pueblo",
        location: "Italia",
        country: "Italia",
        coords: { lat: 44.3167, lon: 9.8833 },
        streetViewUrl: "https://maps.google.com/?q=44.3167,9.8833",
        source: "osm",
      },
      {
        id: "wd-1",
        name: "Villa Borges (Wikidata)",
        category: "Localidad",
        location: "Italia",
        country: "Italia",
        coords: { lat: 44.317, lon: 9.8835 },
        streetViewUrl: "https://maps.google.com/?q=44.317,9.8835",
        source: "wikidata",
      },
      {
        id: "osm-2",
        name: "Plaza Borges",
        category: "Plaza",
        location: "Buenos Aires, Argentina",
        country: "Argentina",
        coords: { lat: -34.6037, lon: -58.3816 },
        streetViewUrl: "https://maps.google.com/?q=-34.6037,-58.3816",
        source: "osm",
      },
    ];

    expect(haversineDistanceKm(places[0].coords, places[1].coords)).toBeLessThan(
      1
    );
    const merged = mergeNearbyPlaces(places, 1);
    expect(merged).toHaveLength(2);
    expect(merged.map((p) => p.id)).toEqual(["osm-1", "osm-2"]);
  });
});

describe("applyAuthorDiversity", () => {
  it("limita a máximo 2 ítems por autor en la primera pasada", () => {
    const items = [
      { id: 1, author: "Jorge Luis Borges" },
      { id: 2, author: "Jorge Luis Borges" },
      { id: 3, author: "Jorge Luis Borges" },
      { id: 4, author: "Norah Borges" },
      { id: 5, author: "Celso Borges" },
    ];

    const diversified = applyAuthorDiversity(items, (i) => i.author, 2, 4);
    expect(diversified.map((i) => i.id)).toEqual([1, 2, 4, 5]);
  });
});

describe("computeDossierHighlights", () => {
  it("prioriza Asteroide NASA sobre Especie y Papers en headlineFact", () => {
    const payload = createEmptyPayload();
    payload.nasa = {
      total: 1,
      featured: {
        name: "11510 Borges (1990 VV8)",
        pdes: "11510",
        semiMajorAxisAu: 2.65,
        eccentricity: 0.12,
        periodYears: 4.3,
        diameterKm: 5.4,
        jplUrl: "https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=11510",
      },
      others: [],
    };
    payload.species = [
      {
        key: 1,
        scientificName: "Carabus borgesi",
        kingdomLabel: "🐾 Animal",
        taxonomy: "Insecta",
        url: "https://www.gbif.org/species/1",
        matchedVariant: "borgesi",
        commonNameOriginal: null,
        commonNameEs: null,
      },
    ];

    const highlights = computeDossierHighlights(payload);
    expect(highlights.hasAsteroid).toBe(true);
    expect(highlights.headlineFact).toContain("11510 Borges");
    expect(highlights.totalHits).toBe(2);
    expect(highlights.pendingMissions).not.toContain("asteroid");
    expect(highlights.pendingMissions).not.toContain("species");
    expect(highlights.pendingMissions).toContain("music");
  });
});
