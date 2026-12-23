import { describe, expect, it } from "vitest";
import { serializeJsonLd } from "@/components/seo/JsonLd";
import {
  buildCanonicalUrl,
  buildDossierJsonLd,
  buildDossierMetadata,
  buildDossierSeoDescription,
  buildDossierSeoTitle,
  buildHomeJsonLd,
  isIndexableDossier,
  isSitemapEligibleDossier,
} from "@/lib/rules/seo";
import { resolveDossierSlots } from "@/lib/rules/slots";
import type { DossierHighlights, DossierPayload } from "@/types/dossier";

function makeHighlights(
  overrides: Partial<DossierHighlights> = {}
): DossierHighlights {
  return {
    totalHits: 0,
    placesCount: 0,
    countries: [],
    peopleCount: 0,
    topPerson: null,
    hasAsteroid: false,
    asteroidName: null,
    speciesCount: 0,
    topSpecies: null,
    artworksCount: 0,
    papersCount: 0,
    totalCitations: 0,
    topJournal: null,
    tvCount: 0,
    booksCount: 0,
    tracksCount: 0,
    pendingMissions: [],
    headlineFact: null,
    ...overrides,
  };
}

function makePayload(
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
      rulesVersion: 3,
      translationProvider: "none",
    },
    ...overrides,
  };

  return {
    ...base,
    slots: resolveDossierSlots(base, options),
  };
}

describe("isIndexableDossier", () => {
  it("devuelve false para expedientes vacíos, nulos o con totalHits === 0", () => {
    expect(isIndexableDossier(null, null)).toBe(false);
    expect(isIndexableDossier(makePayload(), makeHighlights({ totalHits: 0 }))).toBe(
      false
    );
  });

  it("devuelve false cuando el expediente depende 100% de fallbacks sin ningún slot exact", () => {
    const payload = makePayload(
      {
        nasa: {
          total: 1,
          featured: {
            name: "1234 Munoz",
            pdes: "1234",
            semiMajorAxisAu: 2.5,
            eccentricity: 0.1,
            periodYears: 4,
            diameterKm: 3,
            jplUrl: "https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=1234",
          },
          others: [],
        },
      },
      { nasaUsedAsciiFallback: true }
    );
    const highlights = makeHighlights({
      totalHits: 1,
      hasAsteroid: true,
      asteroidName: "1234 Munoz",
    });

    expect(payload.slots?.asteroid.status).toBe("fallback");
    expect(isIndexableDossier(payload, highlights)).toBe(false);
  });

  it("devuelve false para thin content con un único hit menor (ej. 1 sola canción)", () => {
    const payload = makePayload({
      music: [
        {
          trackId: 1,
          title: "Track",
          artist: "Artist",
          album: "Album",
          coverUrl: null,
          hasPreview: true,
          origin: "deezer",
          storeUrl: null,
        },
      ],
    });
    const highlights = makeHighlights({ totalHits: 1, tracksCount: 1 });

    expect(isIndexableDossier(payload, highlights)).toBe(false);
  });

  it("devuelve true cuando tiene 2 o más módulos exactos", () => {
    const payload = makePayload({
      music: [
        {
          trackId: 1,
          title: "Track",
          artist: "Artist",
          album: "Album",
          coverUrl: null,
          hasPreview: true,
          origin: "deezer",
          storeUrl: null,
        },
      ],
      books: [
        {
          key: "/works/OL1W",
          title: "Libro",
          author: "Autor",
          year: 2020,
          editions: 1,
          origin: "openlibrary",
          coverUrl: null,
        },
      ],
    });
    const highlights = makeHighlights({
      totalHits: 2,
      tracksCount: 1,
      booksCount: 1,
    });

    expect(isIndexableDossier(payload, highlights)).toBe(true);
  });

  it("devuelve false con una sola sección aunque sea de alto valor (D-043)", () => {
    const payload = makePayload({
      people: [
        {
          id: "Q909",
          name: "Jorge Luis Borges",
          description: "Escritor argentino",
          type: "person",
          sitelinks: 120,
          imageUrl: null,
          coords: null,
          url: "https://es.wikipedia.org/wiki/Jorge_Luis_Borges",
        },
      ],
    });
    const highlights = makeHighlights({
      totalHits: 5,
      peopleCount: 1,
      topPerson: "Jorge Luis Borges",
    });

    expect(isIndexableDossier(payload, highlights)).toBe(false);
  });
});

describe("SEO builders y JSON-LD Fase 1", () => {
  it("construye URLs canónicas codificando slugs con ñ", () => {
    expect(buildCanonicalUrl("muñoz", "https://tuapellido.fun")).toBe(
      "https://tuapellido.fun/mu%C3%B1oz"
    );
    expect(buildCanonicalUrl("borges", "https://tuapellido.fun")).toBe(
      "https://tuapellido.fun/borges"
    );
  });

  it("genera title y description orientados a intención de búsqueda sin superar límites", () => {
    const payload = makePayload({
      places: [
        {
          id: "osm-1",
          name: "Calle Muñoz",
          category: "Calle",
          location: "Madrid",
          country: "España",
          coords: { lat: 40.4, lon: -3.7 },
          streetViewUrl: "https://maps.google.com",
          source: "osm",
        },
      ],
    });
    const highlights = makeHighlights({
      totalHits: 4,
      placesCount: 2,
      peopleCount: 2,
    });

    const title = buildDossierSeoTitle("Muñoz", highlights);
    const description = buildDossierSeoDescription("Muñoz", payload, highlights);

    expect(title).toContain("Apellido Muñoz");
    expect(title.length).toBeLessThanOrEqual(65);
    expect(description).toContain("Muñoz");
    expect(description.length).toBeLessThanOrEqual(160);
  });

  it("emite WebSite con SearchAction en Home y BreadcrumbList + CollectionPage (sin FAQPage) en expedientes", () => {
    const homeSchemas = buildHomeJsonLd("https://tuapellido.fun");
    expect(homeSchemas.map((s) => s["@type"])).toEqual([
      "WebSite",
      "Organization",
    ]);
    expect(homeSchemas[0].inLanguage).toBe("es");

    const dossierSchemas = buildDossierJsonLd({
      slug: "muñoz",
      displayName: "Muñoz",
      description: "Expediente del apellido Muñoz",
      payload: makePayload(),
      dateModified: "2026-12-19T12:00:00.000Z",
      siteUrl: "https://tuapellido.fun",
    });

    const types = dossierSchemas.map((s) => s["@type"]);
    expect(types).toEqual(["BreadcrumbList", "CollectionPage"]);
    expect(types).not.toContain("FAQPage");
  });

  it("escapa '<' al serializar JSON-LD para prevenir inyección HTML", () => {
    const serialized = serializeJsonLd({
      name: "</script><script>alert(1)</script>",
    });
    expect(serialized).not.toContain("</script>");
    expect(serialized).toContain("\\u003c/script>");
  });
});

describe("buildDossierMetadata", () => {
  const indexablePayload = () =>
    makePayload({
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
      books: [
        {
          key: "/works/OL1W",
          title: "Libro",
          author: "Autor",
          year: 2020,
          editions: 1,
          origin: "openlibrary",
          coverUrl: null,
        },
      ],
    });
  const indexableHighlights = () =>
    makeHighlights({ totalHits: 2, tracksCount: 1, booksCount: 1 });

  it("marca robots.index === false cuando el apellido es inválido", () => {
    const metadata = buildDossierMetadata({ status: "invalid" });
    expect(metadata.robots).toEqual({ index: false, follow: true });
  });

  it("marca robots.index === false cuando el expediente está bloqueado", () => {
    const metadata = buildDossierMetadata({ status: "blocked" });
    expect(metadata.robots).toEqual({ index: false, follow: true });
  });

  it("marca robots.index === false cuando totalHits es 0", () => {
    const metadata = buildDossierMetadata({
      status: "ok",
      slug: "borges",
      displayName: "Borges",
      payload: makePayload(),
      highlights: makeHighlights({ totalHits: 0 }),
    });
    expect(metadata.robots).toEqual({ index: false, follow: true });
  });

  it("marca robots.index === false cuando depende 100% de fallbacks", () => {
    const payload = makePayload(
      {
        nasa: {
          total: 1,
          featured: {
            name: "1234 Munoz",
            pdes: "1234",
            semiMajorAxisAu: 2.5,
            eccentricity: 0.1,
            periodYears: 4,
            diameterKm: 3,
            jplUrl: "https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=1234",
          },
          others: [],
        },
      },
      { nasaUsedAsciiFallback: true }
    );
    const metadata = buildDossierMetadata({
      status: "ok",
      slug: "muñoz",
      displayName: "Muñoz",
      payload,
      highlights: makeHighlights({ totalHits: 1, hasAsteroid: true }),
    });
    expect(metadata.robots).toEqual({ index: false, follow: true });
  });

  it("marca noindex y conserva el canonical propio si el slug está en la blocklist", () => {
    const metadata = buildDossierMetadata(
      {
        status: "ok",
        slug: "tokenomics",
        displayName: "Tokenomics",
        payload: indexablePayload(),
        highlights: indexableHighlights(),
      },
      "https://tuapellido.fun"
    );

    expect(metadata.robots).toEqual({ index: false, follow: true });
    expect(metadata.alternates?.canonical).toBe(
      "https://tuapellido.fun/tokenomics"
    );
  });

  it("isSitemapEligibleDossier exige totalHits > 0 y expiresAt futuro", () => {
    const now = new Date("2026-12-23T00:00:00.000Z");
    const row = {
      slug: "borges",
      payload: indexablePayload(),
      highlights: indexableHighlights(),
      totalHits: 2,
      expiresAt: new Date("2026-12-24T00:00:00.000Z"),
    };

    expect(isSitemapEligibleDossier(row, now)).toBe(true);
    expect(isSitemapEligibleDossier({ ...row, totalHits: 0 }, now)).toBe(false);
    expect(isSitemapEligibleDossier({ ...row, expiresAt: now }, now)).toBe(false);
    expect(isSitemapEligibleDossier({ ...row, slug: "auth" }, now)).toBe(false);
  });

  it("no marca noindex y expone OG/Twitter cuando el expediente es indexable", () => {
    const metadata = buildDossierMetadata(
      {
        status: "ok",
        slug: "muñoz",
        displayName: "Muñoz",
        payload: indexablePayload(),
        highlights: indexableHighlights(),
      },
      "https://tuapellido.fun"
    );

    expect(metadata.robots).toBeUndefined();
    expect(metadata.alternates?.canonical).toBe(
      "https://tuapellido.fun/mu%C3%B1oz"
    );
    expect(metadata.openGraph).toMatchObject({
      url: "https://tuapellido.fun/mu%C3%B1oz",
      locale: "es_AR",
    });
    expect(metadata.twitter).toMatchObject({ card: "summary_large_image" });
  });
});
