import { beforeEach, describe, expect, it, vi } from "vitest";
import { RULES_VERSION } from "@/lib/rules/config";

const mocks = vi.hoisted(() => ({
  selectLimit: vi.fn(),
  updateCatch: vi.fn(),
  insertValues: vi.fn(),
  onConflictDoUpdate: vi.fn(),
  moderateSurname: vi.fn(),
  translateFieldsBatch: vi.fn(),
  searchWikidata: vi.fn(),
  searchWorldPlaces: vi.fn(),
  searchNasaAsteroids: vi.fn(),
  searchGbifSpecies: vi.fn(),
  searchArtInstitute: vi.fn(),
  searchEuropeanaArt: vi.fn(),
  searchSmithsonianArt: vi.fn(),
  searchCrossrefPapers: vi.fn(),
  searchTvMaze: vi.fn(),
  searchOpenLibraryBooks: vi.fn(),
  searchInternetArchiveBooks: vi.fn(),
  searchDeezerMusic: vi.fn(),
  searchItunesMusic: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  dossiers: {
    slug: "slug",
    expiresAt: "expires_at",
    rulesVersion: "rules_version",
    views: "views",
  },
  getDb: () => ({
    select: () => ({
      from: () => ({
        where: () => ({
          limit: mocks.selectLimit,
        }),
      }),
    }),
    update: () => ({
      set: () => ({
        where: () => ({
          catch: mocks.updateCatch,
        }),
      }),
    }),
    insert: () => ({
      values: (vals: unknown) => {
        mocks.insertValues(vals);
        return {
          onConflictDoUpdate: mocks.onConflictDoUpdate,
        };
      },
    }),
  }),
}));

vi.mock("@/lib/ai/moderation", () => ({
  moderateSurname: mocks.moderateSurname,
}));

vi.mock("@/lib/ai/translate", () => ({
  translateFieldsBatch: mocks.translateFieldsBatch,
}));

vi.mock("@/modules/people/services/wikidata", () => ({
  searchWikidata: mocks.searchWikidata,
}));
vi.mock("@/modules/places/services/photon", () => ({
  searchWorldPlaces: mocks.searchWorldPlaces,
}));
vi.mock("@/modules/asteroid/services/nasa", () => ({
  searchNasaAsteroids: mocks.searchNasaAsteroids,
}));
vi.mock("@/modules/species/services/gbif", () => ({
  searchGbifSpecies: mocks.searchGbifSpecies,
}));
vi.mock("@/modules/art/services/artic", () => ({
  searchArtInstitute: mocks.searchArtInstitute,
}));
vi.mock("@/modules/art/services/europeana", () => ({
  searchEuropeanaArt: mocks.searchEuropeanaArt,
}));
vi.mock("@/modules/art/services/smithsonian", () => ({
  searchSmithsonianArt: mocks.searchSmithsonianArt,
}));
vi.mock("@/modules/science/services/crossref", () => ({
  searchCrossrefPapers: mocks.searchCrossrefPapers,
}));
vi.mock("@/modules/tv/services/tvmaze", () => ({
  searchTvMaze: mocks.searchTvMaze,
}));
vi.mock("@/modules/books/services/openLibrary", () => ({
  searchOpenLibraryBooks: mocks.searchOpenLibraryBooks,
}));
vi.mock("@/modules/books/services/internetArchive", () => ({
  searchInternetArchiveBooks: mocks.searchInternetArchiveBooks,
}));
vi.mock("@/modules/music/services/deezer", () => ({
  searchDeezerMusic: mocks.searchDeezerMusic,
}));
vi.mock("@/modules/music/services/itunes", () => ({
  searchItunesMusic: mocks.searchItunesMusic,
}));

import { resolveDossier } from "./dossier";

const ART_AIC = (id: number) => ({
  id,
  title: `Obra AIC ${id}`,
  artist: "Artista AIC",
  date: `19${id}0`,
  type: "Pintura",
  imageUrl: null,
  url: `https://www.artic.edu/artworks/${id}`,
  origin: "aic" as const,
});

const ART_EUROPEANA = (id: number) => ({
  id: 1000 + id,
  title: `Obra Europeana ${id}`,
  artist: "Artista EU",
  date: `18${id}0`,
  type: "Obra",
  imageUrl: null,
  url: `https://www.europeana.eu/item/${id}`,
  origin: "europeana" as const,
});

const TRACK_DEEZER = (id: number) => ({
  trackId: id,
  title: `Tema Deezer ${id}`,
  artist: `Artista ${id}`,
  album: "Álbum",
  coverUrl: null,
  hasPreview: true,
  origin: "deezer" as const,
  storeUrl: null,
});

const TRACK_ITUNES = (id: number) => ({
  trackId: 9000 + id,
  title: `Tema iTunes ${id}`,
  artist: `Artista iTunes ${id}`,
  album: "Álbum",
  coverUrl: null,
  hasPreview: false,
  origin: "itunes" as const,
  storeUrl: `https://music.apple.com/track/${id}`,
});

function setupEmptyServices() {
  mocks.searchWikidata.mockResolvedValue({
    people: [],
    places: [],
    descriptionsToTranslate: {},
  });
  mocks.searchWorldPlaces.mockResolvedValue([]);
  mocks.searchNasaAsteroids.mockResolvedValue({
    total: 0,
    featured: null,
    others: [],
  });
  mocks.searchGbifSpecies.mockResolvedValue([]);
  mocks.searchArtInstitute.mockResolvedValue([]);
  mocks.searchEuropeanaArt.mockResolvedValue([]);
  mocks.searchSmithsonianArt.mockResolvedValue([]);
  mocks.searchCrossrefPapers.mockResolvedValue({
    totalCitations: 0,
    topJournals: [],
    papers: [],
  });
  mocks.searchTvMaze.mockResolvedValue({ shows: [], people: [] });
  mocks.searchOpenLibraryBooks.mockResolvedValue([]);
  mocks.searchInternetArchiveBooks.mockResolvedValue([]);
  mocks.searchDeezerMusic.mockResolvedValue([]);
  mocks.searchItunesMusic.mockResolvedValue([]);
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.selectLimit.mockResolvedValue([]);
  mocks.onConflictDoUpdate.mockResolvedValue(undefined);
  mocks.moderateSurname.mockResolvedValue({ allowed: true, reason: "ok" });
  mocks.translateFieldsBatch.mockResolvedValue({
    translations: {},
    provider: "none",
  });
  setupEmptyServices();
});

describe("resolveDossier", () => {
  it("devuelve status invalid para slugs inválidos", async () => {
    const res = await resolveDossier("12345");
    expect(res).toEqual({ status: "invalid" });
    expect(mocks.selectLimit).not.toHaveBeenCalled();
  });

  it("devuelve resultado desde caché de Neon cuando existe y es válido", async () => {
    mocks.selectLimit.mockResolvedValue([
      {
        slug: "ghelfi",
        displayName: "Ghelfi",
        rulesVersion: RULES_VERSION,
        payload: { meta: { rulesVersion: RULES_VERSION } },
        highlights: { totalHits: 3 },
      },
    ]);

    const res = await resolveDossier("ghelfi");
    expect(res.status).toBe("ok");
    if (res.status === "ok") {
      expect(res.cached).toBe(true);
      expect(res.slug).toBe("ghelfi");
    }
    expect(mocks.searchWikidata).not.toHaveBeenCalled();
  });

  it("un expediente cacheado no vuelve a consultar fuentes ni a traducir", async () => {
    mocks.selectLimit.mockResolvedValue([
      {
        slug: "ghelfi",
        displayName: "Ghelfi",
        rulesVersion: RULES_VERSION,
        payload: { meta: { rulesVersion: RULES_VERSION } },
        highlights: { totalHits: 3 },
      },
    ]);

    await resolveDossier("ghelfi");

    expect(mocks.translateFieldsBatch).not.toHaveBeenCalled();
    expect(mocks.searchCrossrefPapers).not.toHaveBeenCalled();
    expect(mocks.searchGbifSpecies).not.toHaveBeenCalled();
  });

  it("bloquea por moderación sin llamar a las APIs ni persistir en Neon", async () => {
    mocks.moderateSurname.mockResolvedValue({
      allowed: false,
      reason: "openai_flagged",
    });

    const res = await resolveDossier("ghelfi");
    expect(res).toEqual({ status: "blocked", displayName: "Ghelfi" });
    expect(mocks.searchWikidata).not.toHaveBeenCalled();
    expect(mocks.insertValues).not.toHaveBeenCalled();
  });

  it("NO persiste en Neon si fallan 4 o más fuentes primarias simultáneamente", async () => {
    mocks.searchWikidata.mockRejectedValue(new Error("fail 1"));
    mocks.searchWorldPlaces.mockRejectedValue(new Error("fail 2"));
    mocks.searchNasaAsteroids.mockRejectedValue(new Error("fail 3"));
    mocks.searchGbifSpecies.mockRejectedValue(new Error("fail 4"));

    const res = await resolveDossier("ghelfi");
    expect(res.status).toBe("ok");
    if (res.status === "ok") {
      expect(res.partial).toBe(true);
      expect(res.cached).toBe(false);
    }
    expect(mocks.insertValues).not.toHaveBeenCalled();
  });

  it("los complementos fallidos no cuentan para el umbral de APIs caídas", async () => {
    mocks.searchEuropeanaArt.mockRejectedValue(new Error("timeout 4s"));
    mocks.searchSmithsonianArt.mockRejectedValue(new Error("timeout 4s"));
    mocks.searchInternetArchiveBooks.mockRejectedValue(new Error("timeout 4s"));
    mocks.searchItunesMusic.mockRejectedValue(new Error("timeout 4s"));
    mocks.searchArtInstitute.mockResolvedValue([]);

    const res = await resolveDossier("ghelfi");

    expect(res.status).toBe("ok");
    if (res.status === "ok") {
      expect(res.partial).toBe(false);
    }
    expect(mocks.insertValues).toHaveBeenCalledTimes(1);
  });

  it("persiste con TTL de 24h cuando totalHits === 0", async () => {
    const res = await resolveDossier("ghelfi");
    expect(res.status).toBe("ok");
    expect(mocks.insertValues).toHaveBeenCalledTimes(1);

    const inserted = mocks.insertValues.mock.calls[0][0] as {
      createdAt: Date;
      expiresAt: Date;
      totalHits: number;
    };
    expect(inserted.totalHits).toBe(0);
    const diffHours =
      (inserted.expiresAt.getTime() - inserted.createdAt.getTime()) /
      (1000 * 60 * 60);
    expect(diffHours).toBe(24);
  });

  it("persiste con TTL de 30 días cuando hay resultados y menos de 4 fallos", async () => {
    mocks.searchDeezerMusic.mockResolvedValue([TRACK_DEEZER(1)]);
    mocks.searchItunesMusic.mockResolvedValue([]);

    const res = await resolveDossier("ghelfi");
    expect(res.status).toBe("ok");
    expect(mocks.insertValues).toHaveBeenCalledTimes(1);

    const inserted = mocks.insertValues.mock.calls[0][0] as {
      createdAt: Date;
      expiresAt: Date;
      totalHits: number;
    };
    expect(inserted.totalHits).toBe(1);
    const diffDays =
      (inserted.expiresAt.getTime() - inserted.createdAt.getTime()) /
      (1000 * 60 * 60 * 24);
    expect(diffDays).toBe(30);
  });
});

describe("cascada de Arte (sumatoria acotada)", () => {
  it("NO consulta Europeana ni Smithsonian cuando AIC alcanza el umbral", async () => {
    mocks.searchArtInstitute.mockResolvedValue([ART_AIC(1), ART_AIC(2), ART_AIC(3)]);

    const res = await resolveDossier("ghelfi");

    expect(mocks.searchEuropeanaArt).not.toHaveBeenCalled();
    expect(mocks.searchSmithsonianArt).not.toHaveBeenCalled();
    expect(res.status === "ok" && res.payload.art).toHaveLength(3);
    if (res.status === "ok") {
      expect(res.payload.slots?.art.mode).toBe("primary");
    }
  });

  it("consulta complementos cuando AIC queda por debajo del umbral y los combina (merged)", async () => {
    mocks.searchArtInstitute.mockResolvedValue([ART_AIC(1)]);
    mocks.searchEuropeanaArt.mockResolvedValue([ART_EUROPEANA(1), ART_EUROPEANA(2)]);
    mocks.searchSmithsonianArt.mockRejectedValue(new Error("timeout 4s"));

    const res = await resolveDossier("ghelfi");

    expect(mocks.searchEuropeanaArt).toHaveBeenCalledTimes(1);
    expect(mocks.searchSmithsonianArt).toHaveBeenCalledTimes(1);
    expect(res.status).toBe("ok");
    if (res.status === "ok") {
      expect(res.payload.art).toHaveLength(3);
      expect(res.payload.slots?.art.mode).toBe("merged");
      expect(res.payload.slots?.art.status).toBe("exact");
    }
  });

  it("si AIC no tiene obras, el slot de Arte queda en fallback con origen etiquetado", async () => {
    mocks.searchArtInstitute.mockResolvedValue([]);
    mocks.searchEuropeanaArt.mockResolvedValue([ART_EUROPEANA(1)]);

    const res = await resolveDossier("ghelfi");

    if (res.status === "ok") {
      expect(res.payload.slots?.art.status).toBe("fallback");
      expect(res.payload.slots?.art.mode).toBe("fallback");
      expect(res.payload.slots?.art.sources).toEqual(["Europeana"]);
    } else {
      throw new Error("se esperaba status ok");
    }
  });

  it("respeta el tope de ítems aunque los complementos traigan más", async () => {
    mocks.searchArtInstitute.mockResolvedValue([ART_AIC(1)]);
    mocks.searchEuropeanaArt.mockResolvedValue(
      Array.from({ length: 5 }, (_, i) => ART_EUROPEANA(i + 1))
    );
    mocks.searchSmithsonianArt.mockResolvedValue(
      Array.from({ length: 5 }, (_, i) => ({
        ...ART_EUROPEANA(i + 50),
        origin: "smithsonian" as const,
      }))
    );

    const res = await resolveDossier("ghelfi");

    if (res.status === "ok") {
      expect(res.payload.art.length).toBeLessThanOrEqual(6);
    }
  });
});

describe("música: iTunes como complemento de Deezer", () => {
  it("NO consulta iTunes cuando Deezer aporta 3 o más pistas", async () => {
    mocks.searchDeezerMusic.mockResolvedValue([
      TRACK_DEEZER(1),
      TRACK_DEEZER(2),
      TRACK_DEEZER(3),
    ]);

    await resolveDossier("ghelfi");

    expect(mocks.searchItunesMusic).not.toHaveBeenCalled();
  });

  it("consulta iTunes cuando Deezer aporta menos de 3 pistas y las combina", async () => {
    mocks.searchDeezerMusic.mockResolvedValue([TRACK_DEEZER(1)]);
    mocks.searchItunesMusic.mockResolvedValue([TRACK_ITUNES(1)]);

    const res = await resolveDossier("ghelfi");

    expect(mocks.searchItunesMusic).toHaveBeenCalledTimes(1);
    if (res.status === "ok") {
      expect(res.payload.music).toHaveLength(2);
      expect(res.payload.slots?.music.mode).toBe("merged");
    }
  });
});

describe("libros: Open Library con Internet Archive en paralelo", () => {
  it("combina ambas fuentes y deduplica por título, autor y año", async () => {
    mocks.searchOpenLibraryBooks.mockResolvedValue([
      {
        key: "/works/OL1W",
        title: "Ficciones",
        author: "Jorge Luis Borges",
        year: 1944,
        editions: 3,
        coverUrl: null,
        origin: "openlibrary",
      },
    ]);
    mocks.searchInternetArchiveBooks.mockResolvedValue([
      {
        key: "ia:ficciones",
        title: "ficciones",
        author: "Jorge Luis Borges",
        year: 1944,
        editions: 1,
        coverUrl: null,
        origin: "internet-archive",
      },
      {
        key: "ia:otro",
        title: "El Aleph",
        author: "Jorge Luis Borges",
        year: 1949,
        editions: 1,
        coverUrl: null,
        origin: "internet-archive",
      },
    ]);

    const res = await resolveDossier("ghelfi");

    if (res.status === "ok") {
      expect(res.payload.books.map((b) => b.title)).toEqual(["Ficciones", "El Aleph"]);
      expect(res.payload.slots?.books.mode).toBe("merged");
    }
  });
});

describe("traducción cacheada en un solo batch (D-034)", () => {
  it("envía en un solo batch las descripciones, los títulos de papers y los nombres de GBIF", async () => {
    mocks.searchWikidata.mockResolvedValue({
      people: [],
      places: [],
      descriptionsToTranslate: { Q909: "Argentine writer" },
    });
    mocks.searchCrossrefPapers.mockResolvedValue({
      totalCitations: 10,
      topJournals: [],
      papers: [
        {
          doi: "10.1000/x",
          title: "Treatment effects",
          titleOriginal: "Treatment effects",
          author: "Ghelfi A",
          year: 2020,
          journal: "Revista",
          citations: 10,
          url: "https://doi.org/10.1000/x",
        },
      ],
    });
    mocks.searchGbifSpecies.mockResolvedValue([
      {
        key: 99,
        scientificName: "Carabus ghelfii",
        kingdomLabel: "Animal",
        taxonomy: "Insecta",
        url: "https://www.gbif.org/species/99",
        matchedVariant: "ghelfii",
        commonNameOriginal: "Beetle",
        commonNameEs: null,
      },
    ]);

    await resolveDossier("ghelfi");

    expect(mocks.translateFieldsBatch).toHaveBeenCalledTimes(1);
    const input = mocks.translateFieldsBatch.mock.calls[0][0] as Record<string, string>;
    expect(input).toEqual({
      "wd:Q909": "Argentine writer",
      "cr:10.1000/x": "Treatment effects",
      "gbif:99": "Beetle",
    });
  });

  it("aplica las traducciones y conserva el título original de los papers", async () => {
    mocks.searchCrossrefPapers.mockResolvedValue({
      totalCitations: 10,
      topJournals: [],
      papers: [
        {
          doi: "10.1000/x",
          title: "Treatment effects",
          titleOriginal: "Treatment effects",
          author: "Ghelfi A",
          year: 2020,
          journal: "Revista",
          citations: 10,
          url: "https://doi.org/10.1000/x",
        },
      ],
    });
    mocks.searchGbifSpecies.mockResolvedValue([
      {
        key: 99,
        scientificName: "Carabus ghelfii",
        kingdomLabel: "Animal",
        taxonomy: "Insecta",
        url: "https://www.gbif.org/species/99",
        matchedVariant: "ghelfii",
        commonNameOriginal: "Beetle",
        commonNameEs: null,
      },
    ]);
    mocks.translateFieldsBatch.mockResolvedValue({
      translations: {
        "cr:10.1000/x": "Efectos del tratamiento",
        "gbif:99": "Escarabajo",
      },
      provider: "groq",
    });

    const res = await resolveDossier("ghelfi");

    if (res.status === "ok") {
      const paper = res.payload.science.papers[0];
      expect(paper.title).toBe("Efectos del tratamiento");
      expect(paper.titleOriginal).toBe("Treatment effects");
      expect(res.payload.species[0].commonNameEs).toBe("Escarabajo");
      expect(res.payload.species[0].scientificName).toBe("Carabus ghelfii");
      expect(res.payload.meta.translationProvider).toBe("groq");
    }
  });

  it("si la traducción falla, conserva el texto original (fallback silencioso)", async () => {
    mocks.searchCrossrefPapers.mockResolvedValue({
      totalCitations: 10,
      topJournals: [],
      papers: [
        {
          doi: "10.1000/x",
          title: "Treatment effects",
          titleOriginal: "Treatment effects",
          author: "Ghelfi A",
          year: 2020,
          journal: "Revista",
          citations: 10,
          url: "https://doi.org/10.1000/x",
        },
      ],
    });
    mocks.translateFieldsBatch.mockResolvedValue({
      translations: {},
      provider: "none",
    });

    const res = await resolveDossier("ghelfi");

    if (res.status === "ok") {
      expect(res.payload.science.papers[0].title).toBe("Treatment effects");
      expect(res.payload.meta.translationProvider).toBe("none");
    }
  });
});
