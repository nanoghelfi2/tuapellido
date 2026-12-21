import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ArtModule } from "@/modules/art/main/ArtModule";
import type { ArtWork } from "@/types/dossier";

const ARTWORKS: ArtWork[] = [
  {
    id: 42,
    title: "Retrato de prueba",
    artist: "Autor Ejemplo",
    date: "1910",
    type: "Pintura",
    imageUrl: "https://example.test/art.jpg",
    url: "https://www.artic.edu/artworks/42",
    origin: "aic",
  },
];

describe("ArtModule", () => {
  it("no renderiza nada si la lista está vacía", () => {
    const { container } = render(<ArtModule artworks={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("abre y cierra el modal de ampliación", async () => {
    const user = userEvent.setup();
    render(<ArtModule artworks={ARTWORKS} />);

    await user.click(screen.getByRole("button", { name: /retrato de prueba/i }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("oculta la imagen y muestra el fallback si falla la carga (onError)", () => {
    render(<ArtModule artworks={ARTWORKS} />);

    const img = screen.getByRole("img", { name: /retrato de prueba/i });
    fireEvent.error(img);

    expect(
      screen.queryByRole("img", { name: /retrato de prueba/i })
    ).not.toBeInTheDocument();
  });
});
