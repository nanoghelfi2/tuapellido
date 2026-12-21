import { afterEach, describe, expect, it, vi } from "vitest";
import { USER_AGENT } from "@/lib/rules/config";
import {
  fetchImageAsDataUrl,
  loadStoryImages,
} from "@/modules/share/services/storyImageLoader";

describe("storyImageLoader", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("convierte una imagen externa válida a data URL enviando el User-Agent del proyecto", async () => {
    const bytes = new Uint8Array([137, 80, 78, 71]); // cabecera PNG mínima
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      headers: new Headers({
        "content-type": "image/png; charset=binary",
        "content-length": String(bytes.byteLength),
      }),
      arrayBuffer: async () => bytes.buffer,
    });
    vi.stubGlobal("fetch", fetchMock);

    const dataUrl = await fetchImageAsDataUrl(
      "https://upload.wikimedia.org/sample.png"
    );

    expect(dataUrl).toBe(
      `data:image/png;base64,${Buffer.from(bytes).toString("base64")}`
    );
    expect(fetchMock).toHaveBeenCalledWith(
      "https://upload.wikimedia.org/sample.png",
      expect.objectContaining({
        headers: expect.objectContaining({
          "User-Agent": USER_AGENT,
        }),
      })
    );
  });

  it("devuelve null cuando la imagen externa falla con 404, MIME inválido o error de red", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce({
          ok: false,
          status: 404,
          headers: new Headers({ "content-type": "text/plain" }),
        })
        .mockResolvedValueOnce({
          ok: true,
          headers: new Headers({ "content-type": "image/svg+xml" }),
          arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer,
        })
        .mockRejectedValueOnce(new Error("Timeout"))
    );

    expect(
      await fetchImageAsDataUrl("https://example.com/missing.jpg")
    ).toBeNull();
    expect(
      await fetchImageAsDataUrl("https://example.com/vector.svg")
    ).toBeNull();
    expect(
      await fetchImageAsDataUrl("https://example.com/slow.jpg")
    ).toBeNull();
    expect(await fetchImageAsDataUrl("javascript:alert(1)")).toBeNull();
  });

  it("deduplica URLs y carga imágenes en paralelo conservando null en las fallidas", async () => {
    const bytes = new Uint8Array([255, 216, 255]);
    const fetchMock = vi.fn().mockImplementation(async (url: string) => {
      if (url.includes("ok")) {
        return {
          ok: true,
          headers: new Headers({ "content-type": "image/jpeg" }),
          arrayBuffer: async () => bytes.buffer,
        };
      }
      return { ok: false, status: 403, headers: new Headers() };
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await loadStoryImages([
      "https://example.com/ok.jpg",
      "https://example.com/ok.jpg",
      "https://example.com/blocked.jpg",
      null,
    ]);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result["https://example.com/ok.jpg"]).toMatch(
      /^data:image\/jpeg;base64,/
    );
    expect(result["https://example.com/blocked.jpg"]).toBeNull();
  });
});
