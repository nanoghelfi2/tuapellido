import { afterEach, describe, expect, it, vi } from "vitest";
import { parseSurname } from "@/lib/rules/surname";
import { searchInternetArchiveBooks } from "./internetArchive";

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("searchInternetArchiveBooks", () => {
  it("mapea libros con creador que matchea el apellido y descarta el resto", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse(200, {
          response: {
            docs: [
              {
                identifier: "libro-borges",
                title: "Ficciones",
                creator: ["Jorge Luis Borges"],
                year: "1944",
                downloads: 900,
              },
              {
                identifier: "libro-otro",
                title: "Otro libro",
                creator: "Nadie",
                year: 1990,
                downloads: 5,
              },
            ],
          },
        })
      )
    );

    const res = await searchInternetArchiveBooks(parseSurname("Borges")!);

    expect(res).toHaveLength(1);
    expect(res[0]).toMatchObject({
      key: "ia:libro-borges",
      title: "Ficciones",
      author: "Jorge Luis Borges",
      year: "1944",
      origin: "internet-archive",
      coverUrl: "https://archive.org/services/img/libro-borges",
    });
  });

  it("lanza error ante HTTP 404", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(404, {})));

    await expect(
      searchInternetArchiveBooks(parseSurname("Borges")!)
    ).rejects.toThrow(/HTTP 404/);
  });

  it("propaga el timeout de 4 s del complemento", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new DOMException("timeout", "TimeoutError"))
    );

    await expect(
      searchInternetArchiveBooks(parseSurname("Borges")!)
    ).rejects.toThrow();
  });
});
