import { beforeEach, describe, expect, it, vi } from "vitest";
import type { DossierHighlights, DossierPayload } from "@/types/dossier";

const mocks = vi.hoisted(() => ({
  rows: [] as Array<Record<string, unknown>>,
  shouldThrow: false,
}));

vi.mock("@/lib/db", () => ({
  dossiers: {
    slug: "slug",
    payload: "payload",
    highlights: "highlights",
    updatedAt: "updated_at",
    createdAt: "created_at",
    totalHits: "total_hits",
    expiresAt: "expires_at",
  },
  getDb: () => ({
    select: () => ({
      from: () => ({
        where: () => ({
          orderBy: () => ({
            limit: async () => {
              if (mocks.shouldThrow) throw new Error("db down");
              return mocks.rows;
            },
          }),
        }),
      }),
    }),
  }),
}));

import sitemap from "./sitemap";

const BASE_PAYLOAD = {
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
} as unknown as DossierPayload;

const INDEXABLE_PAYLOAD = {
  ...BASE_PAYLOAD,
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
} as unknown as DossierPayload;

const INDEXABLE_HIGHLIGHTS: DossierHighlights = {
  totalHits: 2,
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
  booksCount: 1,
  tracksCount: 1,
  pendingMissions: [],
  headlineFact: null,
};

const NON_INDEXABLE_HIGHLIGHTS: DossierHighlights = {
  ...INDEXABLE_HIGHLIGHTS,
  totalHits: 1,
  tracksCount: 0,
  booksCount: 0,
};

const UPDATED_AT = new Date("2026-12-18T10:00:00.000Z");

function row(overrides: Record<string, unknown>) {
  return {
    slug: "borges",
    payload: INDEXABLE_PAYLOAD,
    highlights: INDEXABLE_HIGHLIGHTS,
    totalHits: 2,
    expiresAt: new Date(Date.now() + 86_400_000),
    updatedAt: UPDATED_AT,
    createdAt: new Date("2026-12-01T00:00:00.000Z"),
    ...overrides,
  };
}

describe("sitemap", () => {
  beforeEach(() => {
    mocks.rows = [];
    mocks.shouldThrow = false;
  });

  it("incluye la home y /apellidos aunque no haya expedientes", async () => {
    const entries = await sitemap();
    const urls = entries.map((entry) => entry.url);

    expect(urls).toContain("https://tuapellido.fun");
    expect(urls).toContain("https://tuapellido.fun/apellidos");
  });

  it("incluye solo expedientes indexables y excluye los que dependen de fallbacks o no tienen señal", async () => {
    mocks.rows = [
      row({ slug: "borges" }),
      row({
        slug: "fantasma",
        payload: BASE_PAYLOAD,
        highlights: NON_INDEXABLE_HIGHLIGHTS,
      }),
    ];

    const urls = (await sitemap()).map((entry) => entry.url);

    expect(urls).toContain("https://tuapellido.fun/borges");
    expect(urls).not.toContain("https://tuapellido.fun/fantasma");
  });

  it("deduplica slugs repetidos", async () => {
    mocks.rows = [row({ slug: "borges" }), row({ slug: "borges" })];

    const urls = (await sitemap()).map((entry) => entry.url);
    const dossierUrls = urls.filter((url) => url.endsWith("/borges"));

    expect(dossierUrls).toHaveLength(1);
  });

  it("usa updatedAt real como lastModified en lugar de createdAt", async () => {
    mocks.rows = [row({ slug: "borges" })];

    const entry = (await sitemap()).find((e) =>
      e.url.endsWith("/borges")
    );

    expect(entry?.lastModified).toEqual(UPDATED_AT);
  });

  it("codifica slugs con ñ en la URL canónica", async () => {
    mocks.rows = [row({ slug: "muñoz" })];

    const urls = (await sitemap()).map((entry) => entry.url);

    expect(urls).toContain("https://tuapellido.fun/mu%C3%B1oz");
  });

  it("excluye slugs bloqueados por la blocklist, reservados o inválidos", async () => {
    mocks.rows = [
      row({ slug: "borges" }),
      row({ slug: "hitler" }),
      row({ slug: "porno" }),
      row({ slug: "apellidos" }),
      row({ slug: "12345" }),
      row({ slug: "a" }),
    ];

    const urls = (await sitemap()).map((entry) => entry.url);

    expect(urls).toContain("https://tuapellido.fun/borges");
    expect(urls).not.toContain("https://tuapellido.fun/hitler");
    expect(urls).not.toContain("https://tuapellido.fun/porno");
    expect(urls).not.toContain("https://tuapellido.fun/12345");
    expect(urls).not.toContain("https://tuapellido.fun/a");
    expect(urls.filter((u) => u === "https://tuapellido.fun/apellidos")).toHaveLength(1);
  });

  it("excluye rutas de scanners y filas vencidas aunque tengan contenido", async () => {
    mocks.rows = [
      row({ slug: "munoz" }),
      row({ slug: "muñoz" }),
      row({ slug: "tokenomics" }),
      row({ slug: "how-to-buy" }),
      row({ slug: "borges", expiresAt: new Date(Date.now() - 1000) }),
    ];

    const urls = (await sitemap()).map((entry) => entry.url);

    expect(urls).toEqual([
      "https://tuapellido.fun",
      "https://tuapellido.fun/apellidos",
      "https://tuapellido.fun/munoz",
      "https://tuapellido.fun/mu%C3%B1oz",
    ]);
  });

  it("devuelve al menos home y /apellidos si la DB falla", async () => {
    mocks.shouldThrow = true;

    const urls = (await sitemap()).map((entry) => entry.url);

    expect(urls).toEqual([
      "https://tuapellido.fun",
      "https://tuapellido.fun/apellidos",
    ]);
  });
});
