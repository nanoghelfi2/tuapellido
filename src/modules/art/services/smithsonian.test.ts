import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { parseSurname } from "@/lib/rules/surname";
import { searchSmithsonianArt } from "./smithsonian";

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const CC0_ROW = {
  id: "edanmdm:nmaahc_1",
  title: "Borges en el museo",
  content: {
    descriptiveNonRepeating: {
      record_link: "https://collections.si.edu/search/detail/edanmdm:nmaahc_1",
      online_media: {
        media: [
          {
            type: "Images",
            content: "https://ids.si.edu/ids/deliveryService?id=1",
            usage: { access: "CC0" },
          },
        ],
      },
    },
    freetext: {
      name: [{ content: "Autor Borges" }],
      date: [{ content: "1950" }],
    },
  },
};

beforeEach(() => {
  process.env.SMITHSONIAN_API_KEY = "test-key";
});

afterEach(() => {
  delete process.env.SMITHSONIAN_API_KEY;
  vi.unstubAllGlobals();
});

describe("searchSmithsonianArt", () => {
  it("degrada en silencio sin SMITHSONIAN_API_KEY y no llama a la red", async () => {
    delete process.env.SMITHSONIAN_API_KEY;
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    expect(await searchSmithsonianArt(parseSurname("Borges")!)).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("solo acepta imágenes CC0 y coincidencias exactas", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse(200, {
          response: {
            rows: [
              CC0_ROW,
              {
                ...CC0_ROW,
                id: "edanmdm:restringida",
                content: {
                  ...CC0_ROW.content,
                  descriptiveNonRepeating: {
                    ...CC0_ROW.content.descriptiveNonRepeating,
                    online_media: {
                      media: [
                        {
                          type: "Images",
                          content: "https://ids.si.edu/x",
                          usage: { access: "Usage Conditions Apply" },
                        },
                      ],
                    },
                  },
                },
              },
            ],
          },
        })
      )
    );

    const res = await searchSmithsonianArt(parseSurname("Borges")!);

    expect(res).toHaveLength(1);
    expect(res[0].origin).toBe("smithsonian");
    expect(res[0].artist).toBe("Autor Borges");
    expect(res[0].date).toBe("1950");
  });

  it("lanza error ante HTTP 404", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(404, {})));

    await expect(searchSmithsonianArt(parseSurname("Borges")!)).rejects.toThrow(
      /HTTP 404/
    );
  });

  it("propaga el timeout del complemento", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new DOMException("timeout", "TimeoutError"))
    );

    await expect(searchSmithsonianArt(parseSurname("Borges")!)).rejects.toThrow();
  });
});
