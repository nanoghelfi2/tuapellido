import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ShareBar } from "@/modules/share/main/ShareBar";
import type { DossierHighlights } from "@/types/dossier";
import type { StorySlideDescriptor } from "@/types/story";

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

const STORY_SLIDES: StorySlideDescriptor[] = [
  {
    id: "cover",
    order: 1,
    title: "Resumen",
    subtitle: "Cifras encontradas del apellido",
    badge: "Expediente Global",
  },
  {
    id: "slide-2",
    order: 2,
    title: "Personas y Lugares",
    subtitle: "Combinado de personas y lugares",
    badge: "Personas & Lugares",
  },
  {
    id: "slide-3",
    order: 3,
    title: "Ciencia",
    subtitle: "Destacados de ciencia",
    badge: "Ciencia",
  },
];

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
        storySlides={STORY_SLIDES}
        siteUrl="https://tuapellido.fun"
      />
    );

    const waLink = screen.getByRole("link", { name: /whatsapp/i });
    expect(waLink.getAttribute("href")).toContain(
      "https://api.whatsapp.com/send?text="
    );
    expect(waLink.getAttribute("href")).toContain("ghelfi");

    const copyButton = screen.getByRole("button", { name: /copiar link/i });
    await user.click(copyButton);
    expect(writeText).toHaveBeenCalledWith("https://tuapellido.fun/ghelfi");
  });

  it("abre el modal de pack de Stories, muestra las placas y comparte múltiples archivos vía Web Share API", async () => {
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

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      blob: async () => new Blob(["png"], { type: "image/png" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <ShareBar
        displayName="Muñoz"
        slug="muñoz"
        highlights={HIGHLIGHTS}
        storySlides={STORY_SLIDES}
        siteUrl="https://tuapellido.fun"
      />
    );

    await user.click(screen.getByRole("button", { name: /stories \(3\)/i }));

    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();

    const previews = screen.getAllByRole("img");
    expect(previews).toHaveLength(3);
    expect(previews[0].getAttribute("src")).toBe(
      "/api/card/mu%C3%B1oz?format=story&slide=cover"
    );
    expect(previews[1].getAttribute("src")).toBe(
      "/api/card/mu%C3%B1oz?format=story&slide=slide-2"
    );

    await user.click(screen.getByRole("button", { name: /compartir pack/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(3);
      expect(canShareMock).toHaveBeenCalledTimes(1);
      expect(shareMock).toHaveBeenCalledTimes(1);
    });

    const sharePayload = shareMock.mock.calls[0][0] as { files: File[] };
    expect(sharePayload.files).toHaveLength(3);
    expect(sharePayload.files[0].type).toBe("image/png");

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("descarga secuencialmente todas las placas cuando se toca Descargar todas", async () => {
    const user = userEvent.setup();
    const createObjectURL = vi.fn().mockReturnValue("blob:story");
    const revokeObjectURL = vi.fn();
    vi.stubGlobal("URL", {
      ...URL,
      createObjectURL,
      revokeObjectURL,
    });

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      blob: async () => new Blob(["png"], { type: "image/png" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <ShareBar
        displayName="Ghelfi"
        slug="ghelfi"
        highlights={HIGHLIGHTS}
        storySlides={STORY_SLIDES.slice(0, 2)}
        siteUrl="https://tuapellido.fun"
      />
    );

    await user.click(screen.getByRole("button", { name: /stories \(2\)/i }));
    await user.click(screen.getByRole("button", { name: /descargar todas/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(createObjectURL).toHaveBeenCalledTimes(2);
      expect(revokeObjectURL).toHaveBeenCalledTimes(2);
    });
  });

  it("abre y cierra el menú de compartir en mobile con las 3 opciones", async () => {
    const user = userEvent.setup();

    render(
      <ShareBar
        displayName="Ghelfi"
        slug="ghelfi"
        highlights={HIGHLIGHTS}
        storySlides={STORY_SLIDES}
        siteUrl="https://tuapellido.fun"
      />
    );

    const toggleButton = screen.getByRole("button", {
      name: /compartir expediente/i,
    });
    expect(toggleButton).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();

    await user.click(toggleButton);

    expect(toggleButton).toHaveAttribute("aria-expanded", "true");
    const menu = screen.getByRole("menu");
    expect(menu).toBeInTheDocument();
    expect(screen.getAllByRole("menuitem")).toHaveLength(3);

    await user.click(toggleButton);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });
});
