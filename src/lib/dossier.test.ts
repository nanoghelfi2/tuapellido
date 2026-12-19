import { beforeEach, describe, expect, it, vi } from "vitest";
import { RULES_VERSION } from "@/lib/rules/config";

const mocks = vi.hoisted(() => ({
  selectLimit: vi.fn(),
  updateCatch: vi.fn(),
  insertValues: vi.fn(),
  onConflictDoUpdate: vi.fn(),
  moderateSurname: vi.fn(),
  translateDescriptionsBatch: vi.fn(),
  searchWikidata: vi.fn(),
  searchWorldPlaces: vi.fn(),
  searchNasaAsteroids: vi.fn(),
  searchGbifSpecies: vi.fn(),
  searchArtInstitute: vi.fn(),
  searchCrossrefPapers: vi.fn(),
  searchTvMaze: vi.fn(),
  searchOpenLibraryBooks: vi.fn(),
  searchDeezerMusic: vi.fn(),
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
  translateDescriptionsBatch: mocks.translateDescriptionsBatch,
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
vi.mock("@/modules/science/services/crossref", () => ({
  searchCrossrefPapers: mocks.searchCrossrefPapers,
}));
vi.mock("@/modules/tv/services/tvmaze", () => ({
  searchTvMaze: mocks.searchTvMaze,
}));
vi.mock("@/modules/books/services/openLibrary", () => ({
  searchOpenLibraryBooks: mocks.searchOpenLibraryBooks,
}));
vi.mock("@/modules/music/services/deezer", () => ({
  searchDeezerMusic: mocks.searchDeezerMusic,
}));

import { resolveDossier } from "./dossier";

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
  mocks.searchCrossrefPapers.mockResolvedValue({
    totalCitations: 0,
    topJournals: [],
    papers: [],
  });
  mocks.searchTvMaze.mockResolvedValue({ shows: [], people: [] });
  mocks.searchOpenLibraryBooks.mockResolvedValue([]);
  mocks.searchDeezerMusic.mockResolvedValue([]);
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.selectLimit.mockResolvedValue([]);
  mocks.onConflictDoUpdate.mockResolvedValue(undefined);
  mocks.moderateSurname.mockResolvedValue({ allowed: true, reason: "ok" });
  mocks.translateDescriptionsBatch.mockResolvedValue({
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

  it("bloquea por moderación sin llamar a las 9 APIs ni persistir en Neon", async () => {
    mocks.moderateSurname.mockResolvedValue({
      allowed: false,
      reason: "openai_flagged",
    });

    const res = await resolveDossier("ghelfi");
    expect(res).toEqual({ status: "blocked", displayName: "Ghelfi" });
    expect(mocks.searchWikidata).not.toHaveBeenCalled();
    expect(mocks.insertValues).not.toHaveBeenCalled();
  });

  it("NO persiste en Neon si fallan 4 o más APIs simultáneamente", async () => {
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
    mocks.searchDeezerMusic.mockResolvedValue([
      {
        trackId: 1,
        title: "Ghelfi Song",
        artist: "Ghelfi",
        album: "Album",
        coverUrl: null,
        hasPreview: true,
      },
    ]);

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
