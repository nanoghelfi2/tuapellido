import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DeezerPlayer } from "@/modules/music/components/DeezerPlayer";
import type { MusicTrack } from "@/types/dossier";

const TRACKS: MusicTrack[] = [
  {
    trackId: 101,
    title: "Tema Uno",
    artist: "Artista A",
    album: "Álbum A",
    coverUrl: null,
    hasPreview: true,
  },
  {
    trackId: 202,
    title: "Tema Dos",
    artist: "Artista B",
    album: "Álbum B",
    coverUrl: null,
    hasPreview: true,
  },
];

describe("DeezerPlayer", () => {
  const playMock = vi.fn().mockResolvedValue(undefined);
  const pauseMock = vi.fn();
  const loadMock = vi.fn();

  beforeEach(() => {
    playMock.mockClear();
    pauseMock.mockClear();
    loadMock.mockClear();

    vi.stubGlobal(
      "Audio",
      vi.fn().mockImplementation(function MockAudio() {
        return {
          src: "",
          duration: 30,
          currentTime: 0,
          play: playMock,
          pause: pauseMock,
          load: loadMock,
          removeAttribute: vi.fn(),
        };
      })
    );

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ previewUrl: "https://cdn.deezer.test/preview.mp3" }),
      })
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("pide el preview fresco a /api/preview/[id] al tocar Play y pausa al volver a tocar", async () => {
    const user = userEvent.setup();
    render(<DeezerPlayer tracks={TRACKS} />);

    const playButtons = screen.getAllByRole("button", {
      name: /reproducir tema uno/i,
    });
    await user.click(playButtons[0]);

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith("/api/preview/101");
      expect(playMock).toHaveBeenCalledTimes(1);
    });

    const pauseButtons = screen.getAllByRole("button", {
      name: /pausar tema uno/i,
    });
    await user.click(pauseButtons[0]);
    expect(pauseMock).toHaveBeenCalled();
  });

  it("detiene la pista anterior al cambiar a otro tema", async () => {
    const user = userEvent.setup();
    render(<DeezerPlayer tracks={TRACKS} />);

    await user.click(
      screen.getAllByRole("button", { name: /reproducir tema uno/i })[0]
    );
    await waitFor(() => expect(fetch).toHaveBeenCalledWith("/api/preview/101"));

    await user.click(
      screen.getByRole("button", { name: /reproducir tema dos/i })
    );
    await waitFor(() => expect(fetch).toHaveBeenCalledWith("/api/preview/202"));
    expect(pauseMock).toHaveBeenCalled();
  });
});
