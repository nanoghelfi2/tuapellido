import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AsteroidModule } from "@/modules/asteroid/main/AsteroidModule";
import type { DossierPayload, NasaAsteroid } from "@/types/dossier";

const FEATURED: NasaAsteroid = {
  name: "11510 Borges (1990 QE8)",
  pdes: "11510",
  semiMajorAxisAu: 2.85,
  eccentricity: 0.082,
  periodYears: 4.81,
  diameterKm: 6.4,
  jplUrl: "https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=11510",
};

const SECOND_ASTEROID: NasaAsteroid = {
  name: "20001 Borges-Dos",
  pdes: "20001",
  semiMajorAxisAu: 3.12,
  eccentricity: 0.145,
  periodYears: 5.51,
  diameterKm: 9.2,
  jplUrl: "https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=20001",
};

const NASA_DATA: DossierPayload["nasa"] = {
  total: 2,
  featured: FEATURED,
  others: [{ name: "20001 Borges-Dos", pdes: "20001" }],
};

describe("AsteroidModule", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("permite seleccionar otro asteroide desde los chips y cachea su resultado", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify(SECOND_ASTEROID), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    const user = userEvent.setup();
    render(<AsteroidModule nasa={NASA_DATA} />);

    expect(
      screen.getByRole("heading", { name: FEATURED.name })
    ).toBeInTheDocument();

    const secondChip = screen.getByRole("button", {
      name: SECOND_ASTEROID.name,
    });
    await user.click(secondChip);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: SECOND_ASTEROID.name })
      ).toBeInTheDocument();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/api/asteroid/20001");
    expect(secondChip).toHaveAttribute("aria-pressed", "true");

    // Volver al principal y luego al segundo no debe volver a llamar a fetch
    await user.click(screen.getByRole("button", { name: FEATURED.name }));
    expect(
      screen.getByRole("heading", { name: FEATURED.name })
    ).toBeInTheDocument();

    await user.click(secondChip);
    expect(
      screen.getByRole("heading", { name: SECOND_ASTEROID.name })
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("no renderiza nada cuando no hay asteroide destacado", () => {
    const { container } = render(
      <AsteroidModule nasa={{ total: 0, featured: null, others: [] }} />
    );
    expect(container).toBeEmptyDOMElement();
  });
});
