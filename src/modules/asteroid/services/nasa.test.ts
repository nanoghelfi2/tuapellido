import { afterEach, describe, expect, it, vi } from "vitest";
import { parseSurname } from "@/lib/rules/surname";
import { searchNasaAsteroids } from "./nasa";

function mockJsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("searchNasaAsteroids", () => {
  it("maneja HTTP 200 con parámetros orbitales y diámetro", async () => {
    const surname = parseSurname("Borges")!;
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        mockJsonResponse(200, {
          object: { fullname: "11510 Borges (1990 VV8)", des: "11510" },
          orbit: {
            elements: [
              { name: "a", value: "2.6512" },
              { name: "e", value: "0.1234" },
              { name: "per", value: "1570.575" },
            ],
          },
          phys_par: [{ name: "diameter", value: "5.4" }],
        })
      )
    );

    const res = await searchNasaAsteroids(surname);
    expect(res.total).toBe(1);
    expect(res.featured).toMatchObject({
      name: "11510 Borges (1990 VV8)",
      pdes: "11510",
      semiMajorAxisAu: 2.651,
      eccentricity: 0.123,
      periodYears: 4.3,
      diameterKm: 5.4,
    });
  });

  it("maneja HTTP 300 haciendo un segundo fetch por pdes del mejor match", async () => {
    const surname = parseSurname("Borges")!;
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        mockJsonResponse(300, {
          count: 2,
          list: [
            { name: "99999 Otherborges", pdes: "99999" },
            { name: "11510 Borges", pdes: "11510" },
          ],
        })
      )
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          object: { fullname: "11510 Borges (1990 VV8)", des: "11510" },
          orbit: {
            elements: [
              { name: "a", value: "2.65" },
              { name: "e", value: "0.12" },
              { name: "per", value: "1570.575" },
            ],
          },
          phys_par: [],
        })
      );

    vi.stubGlobal("fetch", fetchMock);

    const res = await searchNasaAsteroids(surname);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(res.total).toBe(2);
    expect(res.featured?.pdes).toBe("11510");
    expect(res.featured?.diameterKm).toBeNull();
    expect(res.others).toEqual([{ name: "99999 Otherborges", pdes: "99999" }]);
  });

  it("devuelve resultado vacío ante HTTP 404", async () => {
    const surname = parseSurname("Ghelfi")!;
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(mockJsonResponse(404, { message: "not found" }))
    );

    const res = await searchNasaAsteroids(surname);
    expect(res).toEqual({ total: 0, featured: null, others: [] });
  });
});
