import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { AsteroidOrbitSvg } from "@/modules/asteroid/components/AsteroidOrbitSvg";
import { AsteroidModule } from "@/modules/asteroid/main/AsteroidModule";
import type { NasaAsteroid } from "@/types/dossier";

const ASTEROID: NasaAsteroid = {
  name: "11510 Borges (1990 VV8)",
  pdes: "11510",
  semiMajorAxisAu: 2.86,
  eccentricity: 0.07,
  periodYears: 4.84,
  diameterKm: 6.5,
  jplUrl: "https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=11510",
};

describe("AsteroidOrbitSvg & AsteroidModule", () => {
  it("renderiza el SVG orbital y permite pausar y cambiar velocidad", async () => {
    const user = userEvent.setup();
    render(<AsteroidOrbitSvg asteroid={ASTEROID} />);

    expect(screen.getByRole("img")).toBeInTheDocument();

    const toggleBtn = screen.getByRole("button", { pressed: false, name: /pausar/i });
    await user.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute("aria-pressed", "true");

    const speed5x = screen.getByRole("button", { name: "5x" });
    await user.click(speed5x);
    expect(speed5x).toHaveAttribute("aria-pressed", "true");
  });

  it("no renderiza AsteroidModule cuando no hay asteroide destacado", () => {
    const { container } = render(
      <AsteroidModule nasa={{ total: 0, featured: null, others: [] }} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("renderiza el enlace JPL cuando hay asteroide", () => {
    render(
      <AsteroidModule nasa={{ total: 1, featured: ASTEROID, others: [] }} />
    );
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", ASTEROID.jplUrl);
    expect(link).toHaveAttribute("target", "_blank");
  });

});
