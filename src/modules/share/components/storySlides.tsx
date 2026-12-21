import type { ReactElement } from "react";
import type { ModuleKey, NasaAsteroid } from "@/types/dossier";
import type {
  StoryCoverData,
  StoryPackPlan,
  StorySection,
  StorySlideDescriptor,
  StorySlideId,
} from "@/types/story";

export type LoadedStoryImages = Record<string, string | null>;

const CANVAS_BG = "#0B0C0F";
const SURFACE_BG = "#15171C";
const SURFACE_ELEVATED = "#1B1E26";
const SPACE_BG = "#070B18";
const AUDIO_BG = "#0B1914";
const BORDER_SUBTLE = "#27272A";
const TEXT_PRIMARY = "#FFFFFF";
const TEXT_SECONDARY = "#E2E8F0";
const TEXT_MUTED = "#CBD5E1";
const ACCENT_INDIGO = "#A5B4FC";
const ACCENT_CYAN = "#38BDF8";
const ACCENT_CORAL = "#F43F5E";
const ACCENT_EMERALD = "#34D399";

/**
 * Replica fiel de `.hero-ambient` (src/styles/globals.css) compatible con Satori:
 * halo radial azul a la izquierda y rojo/coral a la derecha sobre #0B0C0F.
 */
const HERO_AMBIENT_GRADIENT = [
  "radial-gradient(circle at 26% 18%, rgba(37, 99, 235, 0.28) 0%, rgba(30, 64, 175, 0.12) 34%, rgba(11, 12, 15, 0) 68%)",
  "radial-gradient(circle at 74% 16%, rgba(241, 14, 14, 0.24) 0%, rgba(182, 33, 33, 0.10) 32%, rgba(11, 12, 15, 0) 66%)",
].join(", ");

const SPACE_CARD_GRADIENT =
  "radial-gradient(circle at 75% 25%, rgba(56, 189, 248, 0.16), rgba(99, 102, 241, 0.08) 42%, rgba(7, 11, 24, 0) 80%)";

const AUDIO_CARD_GRADIENT = [
  "radial-gradient(circle at 88% 12%, rgba(52, 211, 153, 0.22), rgba(16, 185, 129, 0.08) 42%, rgba(11, 25, 20, 0) 78%)",
  "radial-gradient(circle at 6% 96%, rgba(20, 184, 166, 0.14), rgba(11, 25, 20, 0) 68%)",
].join(", ");

export function collectSlideImageUrls(
  plan: StoryPackPlan,
  slideId: StorySlideId
): string[] {
  if (slideId === "cover") {
    return [];
  }

  const contentSlide = plan.contentSlides.find((s) => s.id === slideId);
  if (!contentSlide) return [];

  const urls: string[] = [];
  for (const section of contentSlide.sections) {
    if (section.kind === "people") {
      for (const person of section.items) {
        if (person.imageUrl) urls.push(person.imageUrl);
      }
    } else if (section.kind === "music") {
      for (const track of section.items) {
        if (track.coverUrl) urls.push(track.coverUrl);
      }
    } else if (section.kind === "books") {
      for (const book of section.items) {
        if (book.coverUrl) urls.push(book.coverUrl);
      }
    } else if (section.kind === "art") {
      for (const artwork of section.items) {
        if (artwork.imageUrl) urls.push(artwork.imageUrl);
      }
    } else if (section.kind === "tv") {
      for (const show of section.shows) {
        if (show.posterUrl) urls.push(show.posterUrl);
      }
      for (const person of section.people) {
        if (person.imageUrl) urls.push(person.imageUrl);
      }
    }
  }

  return urls;
}

function getHeroFontSize(displayName: string, base: number): number {
  if (displayName.length > 18) return Math.round(base * 0.64);
  if (displayName.length > 12) return Math.round(base * 0.8);
  return base;
}

function getInitials(label: string): string {
  const parts = label.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "•";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

const MODULE_ACCENT_COLOR: Record<ModuleKey, string> = {
  places: ACCENT_CORAL,
  asteroid: ACCENT_CYAN,
  people: ACCENT_INDIGO,
  music: ACCENT_EMERALD,
  science: ACCENT_INDIGO,
  species: ACCENT_EMERALD,
  art: ACCENT_INDIGO,
  books: ACCENT_CYAN,
  tv: ACCENT_CORAL,
};

function ModuleIconSvg({
  module,
  size = 34,
}: {
  module: ModuleKey;
  size?: number;
}) {
  const color = MODULE_ACCENT_COLOR[module];
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: color,
    strokeWidth: "2",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  if (module === "places") {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18" />
        <path d="M12 3a13 13 0 0 1 0 18" />
        <path d="M12 3a13 13 0 0 0 0 18" />
      </svg>
    );
  }
  if (module === "asteroid") {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="3" />
        <ellipse cx="12" cy="12" rx="9" ry="4" />
        <circle cx="19" cy="9" r="1.5" fill={color} />
      </svg>
    );
  }
  if (module === "people") {
    return (
      <svg {...common}>
        <circle cx="9" cy="8" r="3.5" />
        <path d="M3 19c0-3 2.5-5 6-5s6 2 6 5" />
        <circle cx="17" cy="9" r="2.5" />
        <path d="M16.5 14c2.5 0 4.5 1.5 4.5 4" />
      </svg>
    );
  }
  if (module === "music") {
    return (
      <svg {...common}>
        <path d="M9 18V6l11-2v12" />
        <circle cx="6.5" cy="18" r="2.5" />
        <circle cx="17.5" cy="16" r="2.5" />
      </svg>
    );
  }
  if (module === "science") {
    return (
      <svg {...common}>
        <path d="M9 3h6" />
        <path d="M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3" />
        <path d="M7.5 15h9" />
      </svg>
    );
  }
  if (module === "species") {
    return (
      <svg {...common}>
        <path d="M5 20C5 11 11 5 20 4c-1 9-7 15-15 16Z" />
        <path d="M5 20c4-4 8-7 12-10" />
      </svg>
    );
  }
  if (module === "art") {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="9" />
        <circle cx="8.5" cy="10" r="1.2" fill={color} />
        <circle cx="12" cy="8" r="1.2" fill={color} />
        <circle cx="15.5" cy="10.5" r="1.2" fill={color} />
        <circle cx="14.5" cy="15" r="1.6" fill={color} />
      </svg>
    );
  }
  if (module === "books") {
    return (
      <svg {...common}>
        <path d="M3 6h6a3 3 0 0 1 3 3v11a2 2 0 0 0-2-2H3V6Z" />
        <path d="M21 6h-6a3 3 0 0 0-3 3v11a2 2 0 0 1 2-2h7V6Z" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <rect x="3" y="7" width="18" height="12" rx="2" />
      <path d="M8 3l4 4 4-4" />
    </svg>
  );
}

function StoryFrame({
  displayName,
  descriptor,
  children,
}: {
  displayName: string;
  descriptor: StorySlideDescriptor;
  children: ReactElement;
}) {
  const isCover = descriptor.id === "cover";
  const titleSize = getHeroFontSize(displayName, 74);

  return (
    <div
      style={{
        width: "1080px",
        height: "1920px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        backgroundColor: CANVAS_BG,
        backgroundImage: HERO_AMBIENT_GRADIENT,
        color: TEXT_PRIMARY,
        paddingTop: "190px",
        paddingBottom: "170px",
        paddingLeft: "68px",
        paddingRight: "68px",
        fontFamily: "sans-serif",
      }}
    >
      {/* Header */}
      <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "10px 22px",
              borderRadius: "9999px",
              backgroundColor: SURFACE_BG,
              border: `1px solid ${BORDER_SUBTLE}`,
              fontSize: "24px",
              fontWeight: 700,
              color: ACCENT_INDIGO,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
            }}
          >
            {descriptor.badge}
          </div>
        </div>

        {!isCover ? (
          <div
            style={{
              display: "flex",
              fontSize: `${titleSize}px`,
              fontWeight: 800,
              lineHeight: 1.04,
              color: TEXT_PRIMARY,
              letterSpacing: "-0.02em",
            }}
          >
            {displayName}
          </div>
        ) : null}
      </div>

      {/* Contenido central */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          justifyContent: "center",
          paddingTop: "28px",
          paddingBottom: "28px",
        }}
      >
        {children}
      </div>

      {/* Footer discreto */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderTop: `1px solid ${BORDER_SUBTLE}`,
          paddingTop: "28px",
        }}
      >
        <div style={{ display: "flex", fontSize: "38px", fontWeight: 800 }}>
          <span style={{ color: TEXT_PRIMARY }}>tuapellido</span>
          <span style={{ color: ACCENT_INDIGO }}>.fun</span>
        </div>
        <div
          style={{
            display: "flex",
            fontSize: "24px",
            color: TEXT_MUTED,
          }}
        >
          {descriptor.title}
        </div>
      </div>
    </div>
  );
}

/**
 * Placa 1 (cover): resumen únicamente.
 * Apellido grande centrado en el medio + placas de resultados apiladas una abajo de la otra.
 */
function CoverSlideBody({
  displayName,
  data,
}: {
  displayName: string;
  data: StoryCoverData;
}) {
  const count = data.stats.length;
  const isDense = count >= 7;
  const isMedium = count >= 5 && count <= 6;

  const heroFontSize = getHeroFontSize(displayName, isDense ? 116 : 138);
  const cardPaddingY = isDense ? 20 : isMedium ? 28 : 34;
  const cardGap = isDense ? 16 : isMedium ? 22 : 26;
  const valueFontSize = isDense ? 44 : isMedium ? 52 : 58;
  const labelFontSize = isDense ? 32 : isMedium ? 36 : 40;
  const iconSize = isDense ? 34 : 40;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: isDense ? "44px" : "60px",
        width: "100%",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "18px",
          width: "100%",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: "30px",
            fontWeight: 600,
            color: TEXT_MUTED,
            letterSpacing: "0.02em",
            textAlign: "center",
          }}
        >
          Expediente para el apellido:
        </div>
        <div
          style={{
            display: "flex",
            fontSize: `${heroFontSize}px`,
            fontWeight: 800,
            lineHeight: 1.02,
            color: TEXT_PRIMARY,
            letterSpacing: "-0.03em",
            textAlign: "center",
          }}
        >
          {displayName}
        </div>
      </div>

      {/* Placas de resultados encontrados, una abajo de la otra */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: `${cardGap}px`,
          width: "100%",
        }}
      >
        {data.stats.map((stat) => (
          <div
            key={stat.module}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
              backgroundColor: SURFACE_BG,
              border: `1.5px solid ${BORDER_SUBTLE}`,
              borderRadius: "28px",
              paddingTop: `${cardPaddingY}px`,
              paddingBottom: `${cardPaddingY}px`,
              paddingLeft: "40px",
              paddingRight: "40px",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "24px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: `${iconSize + 24}px`,
                  height: `${iconSize + 24}px`,
                  borderRadius: "18px",
                  backgroundColor: SURFACE_ELEVATED,
                  border: `1px solid ${BORDER_SUBTLE}`,
                }}
              >
                <ModuleIconSvg module={stat.module} size={iconSize} />
              </div>
              <span
                style={{
                  fontSize: `${labelFontSize}px`,
                  fontWeight: 600,
                  color: TEXT_SECONDARY,
                }}
              >
                {stat.label}
              </span>
            </div>

            <span
              style={{
                fontSize: `${valueFontSize}px`,
                fontWeight: 800,
                color: TEXT_PRIMARY,
              }}
            >
              {stat.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function AsteroidOrbitGraphic({
  asteroid,
  width = 840,
  height = 290,
}: {
  asteroid: NasaAsteroid;
  width?: number;
  height?: number;
}) {
  const cx = width / 2;
  const cy = height / 2;
  const maxRx = Math.min(width * 0.42, 340);
  const maxRy = Math.min(height * 0.42, 122);
  const scale = Math.min(1, Math.max(0.45, asteroid.semiMajorAxisAu / 3.2));
  const rx = Math.round(maxRx * scale);
  const ry = Math.round(
    maxRy * scale * Math.max(0.55, 1 - asteroid.eccentricity * 0.7)
  );
  const focusOffset = Math.round(rx * Math.min(0.45, asteroid.eccentricity));

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ display: "flex" }}
    >
      <ellipse
        cx={cx}
        cy={cy}
        rx={Math.round(maxRx * 0.36)}
        ry={Math.round(maxRy * 0.36)}
        fill="none"
        stroke="#334155"
        strokeWidth="1.5"
        strokeDasharray="6 6"
      />
      <ellipse
        cx={cx}
        cy={cy}
        rx={Math.round(maxRx * 0.56)}
        ry={Math.round(maxRy * 0.56)}
        fill="none"
        stroke="#334155"
        strokeWidth="1.5"
        strokeDasharray="6 6"
      />
      <ellipse
        cx={cx + focusOffset}
        cy={cy}
        rx={rx}
        ry={ry}
        fill="none"
        stroke={ACCENT_CYAN}
        strokeWidth="3"
      />
      <circle cx={cx} cy={cy} r="10" fill="#FBBF24" />
      <circle cx={cx} cy={cy} r="20" fill="rgba(251, 191, 36, 0.2)" />
      <circle
        cx={cx + focusOffset + Math.round(rx * 0.72)}
        cy={cy - Math.round(ry * 0.69)}
        r="9"
        fill={ACCENT_CYAN}
      />
      <circle
        cx={cx + focusOffset + Math.round(rx * 0.72)}
        cy={cy - Math.round(ry * 0.69)}
        r="19"
        fill="rgba(56, 189, 248, 0.22)"
      />
    </svg>
  );
}

function PlacePinIcon({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={ACCENT_CORAL}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ display: "flex" }}
    >
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

function PeopleSectionCard({
  section,
  images,
}: {
  section: Extract<StorySection, { kind: "people" }>;
  images: LoadedStoryImages;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "20px",
        backgroundColor: SURFACE_BG,
        border: `1.5px solid ${BORDER_SUBTLE}`,
        borderRadius: "32px",
        padding: "34px",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <span
          style={{
            fontSize: "24px",
            fontWeight: 700,
            color: ACCENT_INDIGO,
            textTransform: "uppercase",
            letterSpacing: "0.06em",
          }}
        >
          Figuras destacadas
        </span>
        <span style={{ fontSize: "22px", color: TEXT_MUTED }}>
          {section.total} {section.total === 1 ? "persona" : "personas"}
        </span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        {section.items.map((person) => {
          const avatarUrl = person.imageUrl
            ? images[person.imageUrl] ?? null
            : null;
          const imgSize = section.expanded ? 128 : 110;

          return (
            <div
              key={person.id}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "22px",
                backgroundColor: SURFACE_ELEVATED,
                border: `1px solid ${BORDER_SUBTLE}`,
                borderRadius: "22px",
                padding: "18px 22px",
              }}
            >
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={person.name}
                  width={imgSize}
                  height={imgSize}
                  style={{
                    objectFit: "cover",
                    borderRadius: "18px",
                    border: `1px solid ${BORDER_SUBTLE}`,
                  }}
                />
              ) : (
                <div
                  style={{
                    width: `${imgSize}px`,
                    height: `${imgSize}px`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: "18px",
                    backgroundColor: CANVAS_BG,
                    border: `1px solid ${BORDER_SUBTLE}`,
                    fontSize: "36px",
                    fontWeight: 800,
                    color: ACCENT_INDIGO,
                  }}
                >
                  {getInitials(person.name)}
                </div>
              )}

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  flex: 1,
                  gap: "6px",
                }}
              >
                <span
                  style={{
                    fontSize: "30px",
                    fontWeight: 800,
                    color: TEXT_PRIMARY,
                    lineHeight: 1.15,
                  }}
                >
                  {person.name}
                </span>
                <span
                  style={{
                    fontSize: "22px",
                    color: TEXT_MUTED,
                    lineHeight: 1.3,
                  }}
                >
                  {person.description}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function PlacesSectionCard({
  section,
}: {
  section: Extract<StorySection, { kind: "places" }>;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "22px",
        backgroundColor: SURFACE_BG,
        border: `1.5px solid ${BORDER_SUBTLE}`,
        borderRadius: "32px",
        padding: "34px",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <span
          style={{
            fontSize: "24px",
            fontWeight: 700,
            color: ACCENT_CORAL,
            textTransform: "uppercase",
            letterSpacing: "0.06em",
          }}
        >
          Lugares en el mundo
        </span>
        <span style={{ fontSize: "22px", color: TEXT_MUTED }}>
          {section.total} {section.total === 1 ? "lugar" : "lugares"}
        </span>
      </div>

      {section.countries.length > 0 ? (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
          {section.countries.map((country) => (
            <div
              key={country}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "8px 18px",
                borderRadius: "9999px",
                backgroundColor: "rgba(244, 63, 94, 0.12)",
                border: "1px solid rgba(244, 63, 94, 0.3)",
                fontSize: "21px",
                fontWeight: 600,
                color: TEXT_SECONDARY,
              }}
            >
              {country}
            </div>
          ))}
        </div>
      ) : null}

      <div style={{ display: "flex", flexWrap: "wrap", gap: "16px" }}>
        {section.items.map((place) => (
          <div
            key={place.id}
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: "18px",
              backgroundColor: SURFACE_ELEVATED,
              border: `1px solid ${BORDER_SUBTLE}`,
              borderRadius: "22px",
              padding: "22px",
              width: section.items.length === 1 ? "100%" : "426px",
            }}
          >
            <div
              style={{
                width: "56px",
                height: "56px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: "16px",
                backgroundColor: "rgba(244, 63, 94, 0.14)",
                border: "1px solid rgba(244, 63, 94, 0.3)",
              }}
            >
              <PlacePinIcon size={28} />
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                flex: 1,
                gap: "6px",
              }}
            >
              <span
                style={{
                  fontSize: "26px",
                  fontWeight: 800,
                  color: TEXT_PRIMARY,
                  lineHeight: 1.2,
                }}
              >
                {place.name}
              </span>
              {place.category ? (
                <span
                  style={{
                    fontSize: "20px",
                    fontWeight: 600,
                    color: ACCENT_CORAL,
                  }}
                >
                  {place.category}
                </span>
              ) : null}
              <span style={{ fontSize: "20px", color: TEXT_MUTED }}>
                {place.location || place.country}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MusicSectionCard({
  section,
  images,
}: {
  section: Extract<StorySection, { kind: "music" }>;
  images: LoadedStoryImages;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "20px",
        backgroundColor: AUDIO_BG,
        backgroundImage: AUDIO_CARD_GRADIENT,
        border: `1.5px solid rgba(52, 211, 153, 0.25)`,
        borderRadius: "32px",
        padding: "34px",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <span
          style={{
            fontSize: "24px",
            fontWeight: 700,
            color: ACCENT_EMERALD,
            textTransform: "uppercase",
            letterSpacing: "0.06em",
          }}
        >
          Música
        </span>
        <span style={{ fontSize: "22px", color: TEXT_MUTED }}>
          {section.total} {section.total === 1 ? "tema" : "temas"}
        </span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        {section.items.map((track) => {
          const coverUrl = track.coverUrl ? images[track.coverUrl] ?? null : null;
          const imgSize = section.expanded ? 116 : 96;

          return (
            <div
              key={track.trackId}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "22px",
                backgroundColor: "rgba(15, 23, 20, 0.72)",
                border: `1px solid rgba(52, 211, 153, 0.2)`,
                borderRadius: "20px",
                padding: "16px 20px",
              }}
            >
              {coverUrl ? (
                <img
                  src={coverUrl}
                  alt={track.title}
                  width={imgSize}
                  height={imgSize}
                  style={{
                    objectFit: "cover",
                    borderRadius: "14px",
                    border: `1px solid rgba(52, 211, 153, 0.25)`,
                  }}
                />
              ) : (
                <div
                  style={{
                    width: `${imgSize}px`,
                    height: `${imgSize}px`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: "14px",
                    backgroundColor: CANVAS_BG,
                    border: `1px solid rgba(52, 211, 153, 0.25)`,
                  }}
                >
                  <ModuleIconSvg module="music" size={40} />
                </div>
              )}

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  flex: 1,
                  gap: "6px",
                }}
              >
                <span
                  style={{
                    fontSize: section.expanded ? "30px" : "27px",
                    fontWeight: 800,
                    color: TEXT_PRIMARY,
                    lineHeight: 1.18,
                  }}
                >
                  {track.title}
                </span>
                <span style={{ fontSize: "22px", color: TEXT_MUTED }}>
                  {[track.artist, track.album].filter(Boolean).join(" · ")}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function BooksSectionCard({
  section,
  images,
}: {
  section: Extract<StorySection, { kind: "books" }>;
  images: LoadedStoryImages;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "20px",
        backgroundColor: SURFACE_BG,
        border: `1.5px solid ${BORDER_SUBTLE}`,
        borderRadius: "32px",
        padding: "34px",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <span
          style={{
            fontSize: "24px",
            fontWeight: 700,
            color: ACCENT_CYAN,
            textTransform: "uppercase",
            letterSpacing: "0.06em",
          }}
        >
          Libros
        </span>
        <span style={{ fontSize: "22px", color: TEXT_MUTED }}>
          {section.total} {section.total === 1 ? "título" : "títulos"}
        </span>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: section.expanded ? "column" : "row",
          gap: "18px",
        }}
      >
        {section.items.map((book) => {
          const coverDataUrl = book.coverUrl
            ? images[book.coverUrl] ?? null
            : null;
          const imgW = section.expanded ? 112 : 108;
          const imgH = section.expanded ? 164 : 160;

          return (
            <div
              key={book.key}
              style={{
                display: "flex",
                flex: section.expanded ? undefined : 1,
                gap: "18px",
                backgroundColor: SURFACE_ELEVATED,
                border: `1px solid ${BORDER_SUBTLE}`,
                borderRadius: "22px",
                padding: "18px",
              }}
            >
              {coverDataUrl ? (
                <img
                  src={coverDataUrl}
                  alt={book.title}
                  width={imgW}
                  height={imgH}
                  style={{
                    objectFit: "cover",
                    borderRadius: "12px",
                    border: `1px solid ${BORDER_SUBTLE}`,
                  }}
                />
              ) : (
                <div
                  style={{
                    width: `${imgW}px`,
                    height: `${imgH}px`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: "12px",
                    backgroundColor: CANVAS_BG,
                    border: `1px solid ${BORDER_SUBTLE}`,
                    fontSize: "34px",
                    fontWeight: 800,
                    color: ACCENT_CYAN,
                  }}
                >
                  {getInitials(book.title)}
                </div>
              )}

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  flex: 1,
                  justifyContent: "center",
                  gap: "8px",
                }}
              >
                <span
                  style={{
                    fontSize: section.expanded ? "29px" : "25px",
                    fontWeight: 800,
                    color: TEXT_PRIMARY,
                    lineHeight: 1.2,
                  }}
                >
                  {book.title}
                </span>
                <span style={{ fontSize: "21px", color: TEXT_MUTED }}>
                  {book.author}
                </span>
                {book.year ? (
                  <span
                    style={{
                      fontSize: "20px",
                      color: ACCENT_INDIGO,
                      fontWeight: 600,
                    }}
                  >
                    {book.year}
                  </span>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ArtSectionCard({
  section,
  images,
}: {
  section: Extract<StorySection, { kind: "art" }>;
  images: LoadedStoryImages;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "20px",
        backgroundColor: SURFACE_BG,
        border: `1.5px solid ${BORDER_SUBTLE}`,
        borderRadius: "32px",
        padding: "34px",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <span
          style={{
            fontSize: "24px",
            fontWeight: 700,
            color: ACCENT_INDIGO,
            textTransform: "uppercase",
            letterSpacing: "0.06em",
          }}
        >
          Museo & Arte
        </span>
        <span style={{ fontSize: "22px", color: TEXT_MUTED }}>
          {section.total} {section.total === 1 ? "obra" : "obras"}
        </span>
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "18px",
        }}
      >
        {section.items.map((art) => {
          const artDataUrl = art.imageUrl ? images[art.imageUrl] ?? null : null;

          return (
            <div
              key={art.id}
              style={{
                display: "flex",
                flexDirection: "column",
                width: section.items.length === 1 ? "100%" : "426px",
                gap: "14px",
                backgroundColor: SURFACE_ELEVATED,
                border: `1px solid ${BORDER_SUBTLE}`,
                borderRadius: "22px",
                padding: "18px",
              }}
            >
              {artDataUrl ? (
                <img
                  src={artDataUrl}
                  alt={art.title}
                  width={390}
                  height={230}
                  style={{
                    width: "100%",
                    height: section.expanded ? "260px" : "220px",
                    objectFit: "cover",
                    borderRadius: "14px",
                    border: `1px solid ${BORDER_SUBTLE}`,
                  }}
                />
              ) : (
                <div
                  style={{
                    width: "100%",
                    height: "220px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: "14px",
                    backgroundColor: CANVAS_BG,
                    border: `1px solid ${BORDER_SUBTLE}`,
                    fontSize: "48px",
                    fontWeight: 800,
                    color: ACCENT_INDIGO,
                  }}
                >
                  {getInitials(art.title)}
                </div>
              )}

              <div
                style={{ display: "flex", flexDirection: "column", gap: "4px" }}
              >
                <span
                  style={{
                    fontSize: "25px",
                    fontWeight: 800,
                    color: TEXT_PRIMARY,
                    lineHeight: 1.2,
                  }}
                >
                  {art.title}
                </span>
                <span style={{ fontSize: "20px", color: TEXT_MUTED }}>
                  {[art.artist, art.date].filter(Boolean).join(" · ")}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function AsteroidSectionCard({
  section,
}: {
  section: Extract<StorySection, { kind: "asteroid" }>;
}) {
  const asteroid = section.slot.data;
  if (!asteroid) return null;
  const isFallbackAsteroid = section.slot.status === "fallback";

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "18px",
        backgroundColor: SPACE_BG,
        backgroundImage: SPACE_CARD_GRADIENT,
        border: `1.5px solid rgba(56, 189, 248, 0.25)`,
        borderRadius: "32px",
        padding: "36px",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <span
          style={{
            fontSize: "24px",
            fontWeight: 700,
            color: ACCENT_CYAN,
            textTransform: "uppercase",
            letterSpacing: "0.06em",
          }}
        >
          {isFallbackAsteroid ? section.slot.label : "Asteroide"}
        </span>
        <span style={{ fontSize: "22px", color: TEXT_MUTED }}>
          {asteroid.pdes}
        </span>
      </div>

      <div
        style={{
          display: "flex",
          fontSize: "44px",
          fontWeight: 800,
          color: TEXT_PRIMARY,
        }}
      >
        {asteroid.name}
      </div>

      {isFallbackAsteroid && section.slot.note ? (
        <div
          style={{
            display: "flex",
            fontSize: "21px",
            color: TEXT_MUTED,
            backgroundColor: "rgba(56, 189, 248, 0.08)",
            border: "1px solid rgba(56, 189, 248, 0.25)",
            borderRadius: "14px",
            padding: "12px 18px",
          }}
        >
          {section.slot.note}
        </div>
      ) : null}

      <AsteroidOrbitGraphic
        asteroid={asteroid}
        width={870}
        height={section.expanded ? 340 : 210}
      />

      <div style={{ display: "flex", gap: "16px" }}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            flex: 1,
            backgroundColor: SURFACE_ELEVATED,
            border: `1px solid ${BORDER_SUBTLE}`,
            borderRadius: "18px",
            padding: "16px 20px",
          }}
        >
          <span style={{ fontSize: "20px", color: TEXT_MUTED }}>
            Semieje mayor
          </span>
          <span
            style={{ fontSize: "30px", fontWeight: 800, color: ACCENT_CYAN }}
          >
            {asteroid.semiMajorAxisAu.toFixed(2)} UA
          </span>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            flex: 1,
            backgroundColor: SURFACE_ELEVATED,
            border: `1px solid ${BORDER_SUBTLE}`,
            borderRadius: "18px",
            padding: "16px 20px",
          }}
        >
          <span style={{ fontSize: "20px", color: TEXT_MUTED }}>
            Período orbital
          </span>
          <span
            style={{ fontSize: "30px", fontWeight: 800, color: ACCENT_CYAN }}
          >
            {asteroid.periodYears.toFixed(1)} años
          </span>
        </div>

        {asteroid.diameterKm !== null ? (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              backgroundColor: SURFACE_ELEVATED,
              border: `1px solid ${BORDER_SUBTLE}`,
              borderRadius: "18px",
              padding: "16px 20px",
            }}
          >
            <span style={{ fontSize: "20px", color: TEXT_MUTED }}>Diámetro</span>
            <span
              style={{ fontSize: "30px", fontWeight: 800, color: ACCENT_CYAN }}
            >
              {asteroid.diameterKm.toFixed(1)} km
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function ScienceSectionCard({
  section,
}: {
  section: Extract<StorySection, { kind: "science" }>;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "20px",
        backgroundColor: SURFACE_BG,
        border: `1.5px solid ${BORDER_SUBTLE}`,
        borderRadius: "32px",
        padding: "34px",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <span
          style={{
            fontSize: "24px",
            fontWeight: 700,
            color: ACCENT_INDIGO,
            textTransform: "uppercase",
            letterSpacing: "0.06em",
          }}
        >
          Ciencia
        </span>
        <span style={{ fontSize: "22px", color: TEXT_MUTED }}>
          {section.totalPapers} papers
          {section.totalCitations > 0
            ? ` · ${section.totalCitations} citas`
            : ""}
        </span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        {section.items.map((paper) => (
          <div
            key={paper.doi}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "8px",
              backgroundColor: SURFACE_ELEVATED,
              border: `1px solid ${BORDER_SUBTLE}`,
              borderRadius: "20px",
              padding: section.expanded ? "22px 26px" : "18px 22px",
            }}
          >
            <span
              style={{
                fontSize: section.expanded ? "28px" : "25px",
                fontWeight: 700,
                color: TEXT_PRIMARY,
                lineHeight: 1.25,
              }}
            >
              {paper.title}
            </span>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                fontSize: "20px",
                color: TEXT_MUTED,
              }}
            >
              <span>
                {[paper.author, paper.journal, paper.year]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
              {paper.citations > 0 ? (
                <span style={{ color: ACCENT_CYAN, fontWeight: 700 }}>
                  {paper.citations} citas
                </span>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SpeciesSectionCard({
  section,
}: {
  section: Extract<StorySection, { kind: "species" }>;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "18px",
        backgroundColor: SURFACE_BG,
        border: `1.5px solid ${BORDER_SUBTLE}`,
        borderRadius: "32px",
        padding: "34px",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <span
          style={{
            fontSize: "24px",
            fontWeight: 700,
            color: ACCENT_EMERALD,
            textTransform: "uppercase",
            letterSpacing: "0.06em",
          }}
        >
          Biología
        </span>
        <span style={{ fontSize: "22px", color: TEXT_MUTED }}>
          {section.total} {section.total === 1 ? "especie" : "especies"}
        </span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
        {section.items.map((sp) => (
          <div
            key={sp.key}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "6px",
              backgroundColor: SURFACE_ELEVATED,
              border: `1px solid ${BORDER_SUBTLE}`,
              borderRadius: "20px",
              padding: "18px 22px",
            }}
          >
            <span
              style={{
                fontSize: "28px",
                fontWeight: 800,
                fontStyle: "italic",
                color: TEXT_PRIMARY,
              }}
            >
              {sp.scientificName}
            </span>
            <span style={{ fontSize: "21px", color: TEXT_MUTED }}>
              {[sp.kingdomLabel, sp.taxonomy].filter(Boolean).join(" · ")}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function TvSectionCard({
  section,
  images,
}: {
  section: Extract<StorySection, { kind: "tv" }>;
  images: LoadedStoryImages;
}) {
  const entries = [
    ...section.shows.map((s) => ({
      key: `show-${s.url}`,
      title: s.name,
      subtitle: [s.year, s.language].filter(Boolean).join(" · ") || "Serie",
      imageUrl: s.posterUrl,
    })),
    ...section.people.map((p) => ({
      key: `person-${p.url}`,
      title: p.name,
      subtitle: p.country || "TV & Series",
      imageUrl: p.imageUrl,
    })),
  ];

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "18px",
        backgroundColor: SURFACE_BG,
        border: `1.5px solid ${BORDER_SUBTLE}`,
        borderRadius: "32px",
        padding: "34px",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <span
          style={{
            fontSize: "24px",
            fontWeight: 700,
            color: ACCENT_CORAL,
            textTransform: "uppercase",
            letterSpacing: "0.06em",
          }}
        >
          TV & Series
        </span>
        <span style={{ fontSize: "22px", color: TEXT_MUTED }}>
          {section.total} {section.total === 1 ? "registro" : "registros"}
        </span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
        {entries.map((entry) => {
          const img = entry.imageUrl ? images[entry.imageUrl] ?? null : null;
          return (
            <div
              key={entry.key}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "20px",
                backgroundColor: SURFACE_ELEVATED,
                border: `1px solid ${BORDER_SUBTLE}`,
                borderRadius: "20px",
                padding: "16px 20px",
              }}
            >
              {img ? (
                <img
                  src={img}
                  alt={entry.title}
                  width={84}
                  height={112}
                  style={{
                    objectFit: "cover",
                    borderRadius: "12px",
                    border: `1px solid ${BORDER_SUBTLE}`,
                  }}
                />
              ) : (
                <div
                  style={{
                    width: "84px",
                    height: "112px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: "12px",
                    backgroundColor: CANVAS_BG,
                    border: `1px solid ${BORDER_SUBTLE}`,
                    fontSize: "28px",
                    fontWeight: 800,
                    color: ACCENT_CORAL,
                  }}
                >
                  {getInitials(entry.title)}
                </div>
              )}

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  flex: 1,
                  gap: "6px",
                }}
              >
                <span
                  style={{
                    fontSize: "27px",
                    fontWeight: 800,
                    color: TEXT_PRIMARY,
                  }}
                >
                  {entry.title}
                </span>
                <span style={{ fontSize: "21px", color: TEXT_MUTED }}>
                  {entry.subtitle}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function renderStorySection(
  section: StorySection,
  images: LoadedStoryImages
): ReactElement | null {
  switch (section.kind) {
    case "people":
      return <PeopleSectionCard key="people" section={section} images={images} />;
    case "places":
      return <PlacesSectionCard key="places" section={section} />;
    case "music":
      return <MusicSectionCard key="music" section={section} images={images} />;
    case "books":
      return <BooksSectionCard key="books" section={section} images={images} />;
    case "art":
      return <ArtSectionCard key="art" section={section} images={images} />;
    case "asteroid":
      return <AsteroidSectionCard key="asteroid" section={section} />;
    case "science":
      return <ScienceSectionCard key="science" section={section} />;
    case "species":
      return <SpeciesSectionCard key="species" section={section} />;
    case "tv":
      return <TvSectionCard key="tv" section={section} images={images} />;
  }
}

export function renderStorySlideElement(
  plan: StoryPackPlan,
  slideId: StorySlideId,
  images: LoadedStoryImages
): ReactElement | null {
  const descriptor = plan.slides.find((slide) => slide.id === slideId);
  if (!descriptor) return null;

  let body: ReactElement | null = null;

  if (slideId === "cover" && plan.cover) {
    body = <CoverSlideBody displayName={plan.displayName} data={plan.cover} />;
  } else {
    const contentSlide = plan.contentSlides.find((s) => s.id === slideId);
    if (!contentSlide || contentSlide.sections.length === 0) return null;
    body = (
      <div style={{ display: "flex", flexDirection: "column", gap: "26px" }}>
        {contentSlide.sections.map((section) =>
          renderStorySection(section, images)
        )}
      </div>
    );
  }

  return (
    <StoryFrame displayName={plan.displayName} descriptor={descriptor}>
      {body}
    </StoryFrame>
  );
}
