import { afterEach, describe, expect, it, vi } from "vitest";
import { parseSurname } from "@/lib/rules/surname";
import { searchDeezerMusic } from "./deezer";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("searchDeezerMusic", () => {
  it("aplica diversidad por artista y nunca guarda URLs temporales de MP3", async () => {
    const surname = parseSurname("Borges")!;
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            data: [
              {
                id: 101,
                title: "Borges Blues",
                rank: 900,
                preview: "https://cdns-preview.dzcdn.net/temp-token-1.mp3",
                artist: { name: "Borges Band" },
                album: { title: "Album 1", cover_medium: "https://img/1.jpg" },
              },
              {
                id: 102,
                title: "Milonga de Borges",
                rank: 850,
                preview: "https://cdns-preview.dzcdn.net/temp-token-2.mp3",
                artist: { name: "Borges Band" },
                album: { title: "Album 1", cover_medium: "https://img/1.jpg" },
              },
              {
                id: 103,
                title: "Tercer tema Borges",
                rank: 800,
                preview: "https://cdns-preview.dzcdn.net/temp-token-3.mp3",
                artist: { name: "Borges Band" },
                album: { title: "Album 2", cover_medium: "https://img/2.jpg" },
              },
              {
                id: 201,
                title: "Poema de Borges",
                rank: 700,
                preview: "",
                artist: { name: "Otro Artista" },
                album: { title: "Album 3", cover_medium: "https://img/3.jpg" },
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      )
    );

    const tracks = await searchDeezerMusic(surname);

    expect(tracks.map((t) => t.trackId)).toEqual([101, 102, 201, 103]);
    expect(tracks[0].hasPreview).toBe(true);
    expect(tracks[2].hasPreview).toBe(false);

    // Verificar que ninguna propiedad contenga la URL temporal del MP3
    for (const track of tracks) {
      expect(JSON.stringify(track)).not.toContain(".mp3");
      expect(track).not.toHaveProperty("preview");
      expect(track).not.toHaveProperty("previewUrl");
    }
  });
});
