import { ImageResponse } from "next/og";
import { getOrCreateDossier } from "@/lib/dossier";
import type { DossierHighlights } from "@/types/dossier";

const CACHE_CONTROL = "public, s-maxage=86400, stale-while-revalidate=604800";

function buildCardStats(highlights: DossierHighlights): Array<{ label: string; value: string }> {
  const stats: Array<{ label: string; value: string }> = [];

  if (highlights.placesCount > 0) {
    stats.push({
      label: highlights.countries.length > 0 ? `Lugares (${highlights.countries.length} países)` : "Lugares",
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
    stats.push({ label: "Obras de arte", value: String(highlights.artworksCount) });
  }
  if (highlights.booksCount > 0) {
    stats.push({ label: "Libros", value: String(highlights.booksCount) });
  }
  if (highlights.tracksCount > 0) {
    stats.push({ label: "Temas musicales", value: String(highlights.tracksCount) });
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
  const format = searchParams.get("format") === "story" ? "story" : "og";

  const result = await getOrCreateDossier(slug);
  if (result.status !== "ok") {
    return new Response("Expediente no encontrado", { status: 404 });
  }

  const { displayName, highlights } = result;
  const stats = buildCardStats(highlights);
  const headline =
    highlights.headlineFact ??
    (highlights.totalHits > 0
      ? `${highlights.totalHits} hallazgos globales en 9 fuentes abiertas.`
      : "Territorio virgen en las 9 bases globales.");

  if (format === "story") {
    return new ImageResponse(
      (
        <div
          style={{
            width: "1080px",
            height: "1920px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            backgroundColor: "#0B0C0F",
            color: "#FFFFFF",
            paddingTop: "260px",
            paddingBottom: "260px",
            paddingLeft: "72px",
            paddingRight: "72px",
            fontFamily: "sans-serif",
          }}
        >
          {/* Header */}
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                fontSize: "28px",
                fontWeight: 700,
                color: "#A5B4FC",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}
            >
              <span>Expediente Global</span>
            </div>

            <div
              style={{
                display: "flex",
                fontSize: "108px",
                fontWeight: 800,
                lineHeight: 1.02,
                color: "#FFFFFF",
              }}
            >
              {displayName}
            </div>
          </div>

          {/* Tarjeta principal */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "36px",
              backgroundColor: "#15171C",
              border: "2px solid #27272A",
              borderRadius: "36px",
              padding: "48px",
            }}
          >
            <div
              style={{
                display: "flex",
                fontSize: "38px",
                lineHeight: 1.35,
                color: "#E2E8F0",
                fontWeight: 600,
              }}
            >
              {headline}
            </div>

            {stats.length > 0 ? (
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "20px",
                }}
              >
                {stats.map((item) => (
                  <div
                    key={item.label}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "6px",
                      backgroundColor: "#1B1E26",
                      border: "1px solid #27272A",
                      borderRadius: "20px",
                      padding: "22px 26px",
                      width: "410px",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "22px",
                        color: "#CBD5E1",
                      }}
                    >
                      {item.label}
                    </span>
                    <span
                      style={{
                        fontSize: "40px",
                        fontWeight: 800,
                        color: "#38BDF8",
                      }}
                    >
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          {/* Footer wordmark */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              borderTop: "2px solid #27272A",
              paddingTop: "32px",
            }}
          >
            <div style={{ display: "flex", fontSize: "44px", fontWeight: 800 }}>
              <span style={{ color: "#FFFFFF" }}>tuapellido</span>
              <span style={{ color: "#A5B4FC" }}>.fun</span>
            </div>
            <div style={{ display: "flex", fontSize: "26px", color: "#CBD5E1" }}>
              Probá el tuyo gratis
            </div>
          </div>
        </div>
      ),
      {
        width: 1080,
        height: 1920,
        headers: {
          "Cache-Control": CACHE_CONTROL,
        },
      }
    );
  }

  // Formato OG (1200x630)
  return new ImageResponse(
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
      headers: {
        "Cache-Control": CACHE_CONTROL,
      },
    }
  );
}
