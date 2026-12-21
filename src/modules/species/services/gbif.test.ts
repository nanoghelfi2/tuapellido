import { afterEach, describe, expect, it, vi } from "vitest";
import { parseSurname } from "@/lib/rules/surname";
import { searchGbifSpecies } from "./gbif";

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const SEARCH_RESULT = {
  results: [
    {
      key: 99,
      canonicalName: "Carabus borgesi",
      kingdom: "Animalia",
      class: "Insecta",
      order: "Coleoptera",
      family: "Carabidae",
    },
  ],
};

afterEach(() => {
  vi.unstubAllGlobals();
});

function stubGbif(vernacular: Array<{ vernacularName: string; language: string }>) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockImplementation(async (input: string) => {
      if (input.includes("/vernacularNames")) {
        return jsonResponse(200, { results: vernacular });
      }
      return jsonResponse(200, SEARCH_RESULT);
    })
  );
}

describe("searchGbifSpecies", () => {
  it("rotula la variante latina que matcheó y toma el nombre común en español", async () => {
    stubGbif([
      { vernacularName: "Beetle", language: "eng" },
      { vernacularName: "Escarabajo", language: "spa" },
    ]);

    const res = await searchGbifSpecies(parseSurname("Borges")!);

    expect(res).toHaveLength(1);
    expect(res[0]).toMatchObject({
      scientificName: "Carabus borgesi",
      matchedVariant: "borgesi",
      commonNameEs: "Escarabajo",
      commonNameOriginal: "Beetle",
    });
  });

  it("deja commonNameEs en null cuando solo hay nombre en inglés (se traduce después)", async () => {
    stubGbif([{ vernacularName: "Beetle", language: "eng" }]);

    const res = await searchGbifSpecies(parseSurname("Borges")!);

    expect(res[0].commonNameEs).toBeNull();
    expect(res[0].commonNameOriginal).toBe("Beetle");
  });

  it("nunca modifica el nombre científico al enriquecer", async () => {
    stubGbif([{ vernacularName: "Escarabajo", language: "spa" }]);

    const res = await searchGbifSpecies(parseSurname("Borges")!);

    expect(res[0].scientificName).toBe("Carabus borgesi");
  });

  it("si falla el enriquecimiento, conserva la especie sin nombres comunes", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(async (input: string) => {
        if (input.includes("/vernacularNames")) {
          return jsonResponse(404, {});
        }
        return jsonResponse(200, SEARCH_RESULT);
      })
    );

    const res = await searchGbifSpecies(parseSurname("Borges")!);

    expect(res).toHaveLength(1);
    expect(res[0].commonNameEs).toBeNull();
    expect(res[0].commonNameOriginal).toBeNull();
  });
});
