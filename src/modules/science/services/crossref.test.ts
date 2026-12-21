import { afterEach, describe, expect, it, vi } from "vitest";
import { parseSurname } from "@/lib/rules/surname";
import { searchCrossrefPapers } from "./crossref";

function mockJsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("searchCrossrefPapers", () => {
  it("no cuenta papers de apellidos compuestos con guion como si fueran del apellido", async () => {
    const surname = parseSurname("Sarmiento")!;
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        mockJsonResponse(200, {
          message: {
            items: [
              {
                DOI: "10.1000/gbd-2019",
                title: ["Global burden of 369 diseases"],
                author: [{ given: "Rodrigo", family: "Sarmiento-Suárez" }],
                published: { "date-parts": [[2020]] },
                "is-referenced-by-count": 17219,
                "container-title": ["The Lancet"],
              },
              {
                DOI: "10.1000/facundo",
                title: ["Estudio sobre la educación"],
                author: [{ given: "Domingo Faustino", family: "Sarmiento" }],
                published: { "date-parts": [[1868]] },
                "is-referenced-by-count": 42,
                "container-title": ["Revista Argentina"],
              },
            ],
          },
        })
      )
    );

    const res = await searchCrossrefPapers(surname);
    expect(res.papers).toHaveLength(1);
    expect(res.papers[0].author).toBe("Domingo Faustino Sarmiento");
    expect(res.papers[0].titleOriginal).toBe("Estudio sobre la educación");
    expect(res.papers[0].title).toBe(res.papers[0].titleOriginal);
    expect(res.totalCitations).toBe(42);
    expect(res.topJournals).toEqual([]);
  });
});
