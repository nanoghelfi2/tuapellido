import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ShareBar } from "@/modules/share/main/ShareBar";
import type { DossierHighlights } from "@/types/dossier";

const HIGHLIGHTS: DossierHighlights = {
  totalHits: 5,
  placesCount: 2,
  countries: ["Italia"],
  peopleCount: 2,
  topPerson: "Persona Ejemplo",
  hasAsteroid: false,
  asteroidName: null,
  speciesCount: 0,
  topSpecies: null,
  artworksCount: 0,
  papersCount: 1,
  totalCitations: 10,
  topJournal: null,
  tvCount: 0,
  booksCount: 0,
  tracksCount: 0,
  pendingMissions: ["asteroid", "species", "art", "books", "music", "tv"],
  headlineFact: "Aparece en 2 lugares del mundo.",
};

describe("ShareBar", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("genera el enlace de WhatsApp con el resumen y copia el link al portapapeles", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    render(
      <ShareBar
        displayName="Ghelfi"
        slug="ghelfi"
        highlights={HIGHLIGHTS}
        siteUrl="https://tuapellido.fun"
      />
    );

    const waLink = screen.getByRole("link", { name: /whatsapp/i });
    expect(waLink.getAttribute("href")).toContain("https://wa.me/?text=");
    expect(waLink.getAttribute("href")).toContain("ghelfi");

    const copyButton = screen.getByRole("button", { name: /copiar link/i });
    await user.click(copyButton);
    expect(writeText).toHaveBeenCalledWith("https://tuapellido.fun/ghelfi");
  });

  it("usa Web Share API cuando el navegador soporta compartir archivos", async () => {
    const user = userEvent.setup();
    const shareMock = vi.fn().mockResolvedValue(undefined);
    const canShareMock = vi.fn().mockReturnValue(true);

    Object.defineProperty(navigator, "share", {
      value: shareMock,
      configurable: true,
    });
    Object.defineProperty(navigator, "canShare", {
      value: canShareMock,
      configurable: true,
    });

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        blob: async () => new Blob(["png"], { type: "image/png" }),
      })
    );

    render(
      <ShareBar
        displayName="Ghelfi"
        slug="ghelfi"
        highlights={HIGHLIGHTS}
        siteUrl="https://tuapellido.fun"
      />
    );

    await user.click(screen.getByRole("button", { name: /story/i }));

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith("/api/card/ghelfi?format=story");
      expect(shareMock).toHaveBeenCalledTimes(1);
    });
  });
});
