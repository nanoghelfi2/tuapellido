import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { parseSurname } from "@/lib/rules/surname";
import { searchEuropeanaArt } from "./europeana";

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const OPEN_ITEM = {
  id: "/9200/abc",
  title: ["Retrato de Borges"],
  dcCreator: ["Artista Uno"],
  year: ["1920"],
  edmPreview: ["https://api.europeana.eu/thumbnail/abc.jpg"],
  rights: ["http://creativecommons.org/publicdomain/zero/1.0/"],
};

beforeEach(() => {
  process.env.EUROPEANA_API_KEY = "test-key";
});

afterEach(() => {
  delete process.env.EUROPEANA_API_KEY;
  vi.unstubAllGlobals();
});

describe("searchEuropeanaArt", () => {
  it("degrada en silencio sin EUROPEANA_API_KEY y no llama a la red", async () => {
    delete process.env.EUROPEANA_API_KEY;
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const res = await searchEuropeanaArt(parseSurname("Borges")!);

    expect(res).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("devuelve solo obras CC0 o dominio público que matcheen el apellido", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse(200, {
          success: true,
          items: [
            OPEN_ITEM,
            {
              ...OPEN_ITEM,
              id: "/9200/restringida",
              rights: ["http://creativecommons.org/licenses/by-nc/4.0/"],
            },
            {
              ...OPEN_ITEM,
              id: "/9200/otro",
              title: ["Paisaje sin relación"],
              dcCreator: ["Nadie"],
            },
          ],
        })
      )
    );

    const res = await searchEuropeanaArt(parseSurname("Borges")!);

    expect(res).toHaveLength(1);
    expect(res[0].origin).toBe("europeana");
    expect(res[0].url).toBe("https://www.europeana.eu/item/9200/abc");
    expect(res[0].imageUrl).toBe("https://api.europeana.eu/thumbnail/abc.jpg");
  });

  it("lanza error ante HTTP 404 para que el orquestador lo cuente como complemento fallido", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(404, {})));

    await expect(searchEuropeanaArt(parseSurname("Borges")!)).rejects.toThrow(
      /HTTP 404/
    );
  });

  it("propaga el timeout del complemento", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new DOMException("timeout", "TimeoutError"))
    );

    await expect(searchEuropeanaArt(parseSurname("Borges")!)).rejects.toThrow();
  });
});
