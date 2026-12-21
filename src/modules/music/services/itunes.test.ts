import { afterEach, describe, expect, it, vi } from "vitest";
import { parseSurname } from "@/lib/rules/surname";
import { searchItunesMusic } from "./itunes";

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("searchItunesMusic", () => {
  it("mapea pistas con enlace a tienda y nunca expone la URL de preview", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse(200, {
          results: [
            {
              trackId: 555,
              trackName: "Milonga de Borges",
              artistName: "Artista Borges",
              collectionName: "Álbum",
              artworkUrl100: "https://is1.mzstatic.com/x/100x100bb.jpg",
              trackViewUrl: "https://music.apple.com/track/555",
              previewUrl: "https://audio-ssl.itunes.apple.com/temp-token.m4a",
            },
            {
              trackId: 556,
              trackName: "Sin relación",
              artistName: "Otro",
              trackViewUrl: "https://music.apple.com/track/556",
            },
          ],
        })
      )
    );

    const tracks = await searchItunesMusic(parseSurname("Borges")!);

    expect(tracks).toHaveLength(1);
    expect(tracks[0]).toMatchObject({
      title: "Milonga de Borges",
      origin: "itunes",
      hasPreview: true,
      itunesTrackId: 555,
      storeUrl: "https://music.apple.com/track/555",
      coverUrl: "https://is1.mzstatic.com/x/300x300bb.jpg",
    });
    for (const track of tracks) {
      expect(JSON.stringify(track)).not.toContain("temp-token");
      expect(track).not.toHaveProperty("previewUrl");
    }
  });

  it("lanza error ante HTTP 404", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(404, {})));

    await expect(searchItunesMusic(parseSurname("Borges")!)).rejects.toThrow(
      /HTTP 404/
    );
  });

  it("propaga el timeout de 4 s del complemento", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new DOMException("timeout", "TimeoutError"))
    );

    await expect(searchItunesMusic(parseSurname("Borges")!)).rejects.toThrow();
  });
});
