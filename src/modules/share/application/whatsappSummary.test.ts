import { describe, expect, it } from "vitest";
import { buildWhatsAppSummary } from "@/modules/share/application/whatsappSummary";
import type { DossierHighlights } from "@/types/dossier";

const BASE_HIGHLIGHTS: DossierHighlights = {
  totalHits: 12,
  placesCount: 4,
  countries: ["Italia", "Argentina"],
  peopleCount: 3,
  topPerson: "Jorge Luis Borges",
  hasAsteroid: true,
  asteroidName: "11510 Borges",
  speciesCount: 1,
  topSpecies: "Carabus borgesi",
  artworksCount: 1,
  papersCount: 2,
  totalCitations: 150,
  topJournal: "Nature",
  tvCount: 0,
  booksCount: 1,
  tracksCount: 0,
  pendingMissions: ["music", "tv"],
  headlineFact: "Tiene el asteroide 11510 Borges orbitando el Sol.",
};

describe("buildWhatsAppSummary", () => {
  it("incluye apellido, conteos y URL del expediente sin headlineFact", () => {
    const text = buildWhatsAppSummary({
      displayName: "Borges",
      slug: "borges",
      highlights: BASE_HIGHLIGHTS,
      siteUrl: "https://tuapellido.fun/",
    });

    expect(text).toContain("Expediente Borges — tuapellido.fun");
    expect(text).not.toContain(BASE_HIGHLIGHTS.headlineFact);
    expect(text).toContain("Lugares: 4");
    expect(text).toContain("Asteroide NASA: 11510 Borges");
    expect(text).toContain("Personas: 3");
    expect(text).toContain("Mirá el expediente completo: https://tuapellido.fun/borges");
    expect(text).not.toContain("TV:");
  });
});
