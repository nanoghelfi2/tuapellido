import type { DossierHighlights } from "@/types/dossier";

export interface WhatsAppSummaryInput {
  displayName: string;
  slug: string;
  highlights: DossierHighlights;
  siteUrl?: string;
}

export function buildWhatsAppSummary({
  displayName,
  slug,
  highlights,
  siteUrl = "https://tuapellido.fun",
}: WhatsAppSummaryInput): string {
  const cleanSiteUrl = siteUrl.replace(/\/+$/, "");
  const dossierUrl = `${cleanSiteUrl}/${slug}`;

  const lines: string[] = [`Expediente ${displayName} — tuapellido.fun`];

  if (highlights.headlineFact) {
    lines.push(highlights.headlineFact);
  }

  const grid: string[] = [];
  if (highlights.placesCount > 0) {
    grid.push(`🌍 Lugares: ${highlights.placesCount}`);
  }
  if (highlights.hasAsteroid) {
    grid.push(`☄️ Asteroide NASA: ${highlights.asteroidName ?? "Sí"}`);
  }
  if (highlights.peopleCount > 0) {
    grid.push(`👤 Personas: ${highlights.peopleCount}`);
  }
  if (highlights.papersCount > 0) {
    grid.push(`🔬 Papers: ${highlights.papersCount}`);
  }
  if (highlights.speciesCount > 0) {
    grid.push(`🌿 Especies: ${highlights.speciesCount}`);
  }
  if (highlights.artworksCount > 0) {
    grid.push(`🎨 Arte: ${highlights.artworksCount}`);
  }
  if (highlights.booksCount > 0) {
    grid.push(`📚 Libros: ${highlights.booksCount}`);
  }
  if (highlights.tracksCount > 0) {
    grid.push(`🎵 Música: ${highlights.tracksCount}`);
  }
  if (highlights.tvCount > 0) {
    grid.push(`📺 TV: ${highlights.tvCount}`);
  }

  if (grid.length > 0) {
    lines.push("", ...grid);
  }

  lines.push("", `Mirá el expediente completo: ${dossierUrl}`);
  return lines.join("\n");
}
