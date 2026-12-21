import { ImageResponse } from "next/og";
import { getOrCreateDossier } from "@/lib/dossier";
import { buildStoryPackPlan, isStorySlideId } from "@/lib/rules/storyPack";
import {
  collectSlideImageUrls,
  renderStorySlideElement,
} from "@/modules/share/components/storySlides";
import { loadStoryImages } from "@/modules/share/services/storyImageLoader";
import type { DossierHighlights } from "@/types/dossier";

const CACHE_CONTROL = "public, s-maxage=86400, stale-while-revalidate=604800";

function buildCardStats(
  highlights: DossierHighlights
): Array<{ label: string; value: string }> {
  const stats: Array<{ label: string; value: string }> = [];

  if (highlights.placesCount > 0) {
    stats.push({
      label:
        highlights.countries.length > 0
          ? `Lugares (${highlights.countries.length} países)`
          : "Lugares",
      value: String(highlights.placesCount),
    });
  }
  if (highlights.hasAsteroid) {
    stats.push({ label: "Asteroide NASA", value: "Sí" });
  }
  if (highlights.peopleCount > 0) {
    stats.push({ label: "Personas", value: String(highlights.peopleCount) });
  }
  if (highlights.papersCount > 0) {
    stats.push({
      label: "Papers",
      value:
        highlights.totalCitations > 0
          ? `${highlights.papersCount} (${highlights.totalCitations} citas)`
          : String(highlights.papersCount),
    });
  }
  if (highlights.speciesCount > 0) {
    stats.push({ label: "Especies", value: String(highlights.speciesCount) });
  }
  if (highlights.artworksCount > 0) {
    stats.push({
      label: "Obras de arte",
      value: String(highlights.artworksCount),
    });
  }
  if (highlights.booksCount > 0) {
    stats.push({ label: "Libros", value: String(highlights.booksCount) });
  }
  if (highlights.tracksCount > 0) {
    stats.push({
      label: "Temas musicales",
      value: String(highlights.tracksCount),
    });
  }
  if (highlights.tvCount > 0) {
    stats.push({ label: "TV y Series", value: String(highlights.tvCount) });
  }

  return stats.slice(0, 6);
}

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const { searchParams } = new URL(request.url);
  const rawSlide = searchParams.get("slide");
  const isStory = searchParams.get("format") === "story" || rawSlide !== null;

  const result = await getOrCreateDossier(slug);
  if (result.status !== "ok") {
    return new Response("Expediente no encontrado", { status: 404 });
  }

  const { displayName, payload, highlights } = result;

  if (isStory) {
    const slideId = rawSlide === null ? "cover" : rawSlide;
    if (!isStorySlideId(slideId)) {
      return new Response("Slide de Story inválido", { status: 404 });
    }

    const plan = buildStoryPackPlan(displayName, payload, highlights);
    const hasSlide = plan.slides.some((slide) => slide.id === slideId);
    if (!hasSlide) {
      return new Response("Slide sin datos suficientes", { status: 404 });
    }

    const imageUrls = collectSlideImageUrls(plan, slideId);
    const loadedImages = await loadStoryImages(imageUrls);
    const element = renderStorySlideElement(plan, slideId, loadedImages);

    if (!element) {
      return new Response("Slide no disponible", { status: 404 });
    }

    return new ImageResponse(element, {
      width: 1080,
      height: 1920,
      headers: {
        "Cache-Control": CACHE_CONTROL,
        "X-Robots-Tag": "noindex, noimageindex",
      },
    });
  }

  // Formato OG (1200x630)
  const stats = buildCardStats(highlights);
  const headline =
    highlights.headlineFact ??
    (highlights.totalHits > 0
      ? `${highlights.totalHits} hallazgos globales en 9 fuentes abiertas.`
      : "Territorio virgen en las 9 bases globales.");

  const ogImageResponse = new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0B0C0F",
          color: "#FFFFFF",
          padding: "56px 64px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", fontSize: "34px", fontWeight: 800 }}>
            <span style={{ color: "#FFFFFF" }}>tuapellido</span>
            <span style={{ color: "#A5B4FC" }}>.fun</span>
          </div>
          <div
            style={{
              display: "flex",
              padding: "8px 18px",
              borderRadius: "9999px",
              backgroundColor: "#15171C",
              border: "1px solid #27272A",
              color: "#A5B4FC",
              fontSize: "20px",
              fontWeight: 600,
            }}
          >
            Expediente global
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "18px",
            backgroundColor: "#15171C",
            border: "1px solid #27272A",
            borderRadius: "28px",
            padding: "36px 40px",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: "76px",
              fontWeight: 800,
              lineHeight: 1.05,
              color: "#FFFFFF",
            }}
          >
            {displayName}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "28px",
              lineHeight: 1.35,
              color: "#E2E8F0",
            }}
          >
            {headline}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: "16px",
          }}
        >
          {stats.slice(0, 4).map((item) => (
            <div
              key={item.label}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                backgroundColor: "#15171C",
                border: "1px solid #27272A",
                borderRadius: "16px",
                padding: "12px 20px",
                fontSize: "22px",
              }}
            >
              <span style={{ fontWeight: 800, color: "#38BDF8" }}>
                {item.value}
              </span>
              <span style={{ color: "#CBD5E1" }}>{item.label}</span>
            </div>
          ))}
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );

  const ogBuffer = await ogImageResponse.arrayBuffer();
  return new Response(ogBuffer, {
    status: 200,
    headers: {
      "Content-Type": "image/png",
      "Content-Length": String(ogBuffer.byteLength),
      "Cache-Control": CACHE_CONTROL,
    },
  });
}
