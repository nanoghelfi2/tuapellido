import type { Metadata } from "next";
import { isIndexableSlug } from "@/lib/rules/slugPolicy";
import { resolveDossierSlots } from "@/lib/rules/slots";
import type {
  DossierHighlights,
  DossierPayload,
  DossierSlots,
  SlotStatus,
} from "@/types/dossier";

export const SITE_NAME = "tuapellido.fun";

/** Módulos no vacíos que necesita un expediente para indexarse (D-043). */
export const MIN_INDEXABLE_SECTIONS = 2;

export function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "https://tuapellido.fun").replace(
    /\/+$/,
    ""
  );
}

/**
 * Construye la URL canónica codificando de forma segura segmentos Unicode (ej. ñ).
 */
export function buildCanonicalUrl(slug: string, siteUrl = getSiteUrl()): string {
  const cleanSlug = slug.replace(/^\/+|\/+$/g, "");
  if (!cleanSlug) return siteUrl;
  return `${siteUrl}/${encodeURIComponent(cleanSlug)}`;
}

function getSlotsArray(payload: DossierPayload): Array<SlotStatus<unknown>> {
  const slots: DossierSlots = payload.slots ?? resolveDossierSlots(payload);
  return Object.values(slots);
}

/**
 * Densidad mínima del contenido (anti thin-content y anti 100% fallback, D-043).
 *
 * Exige:
 * - totalHits > 0
 * - al menos `MIN_INDEXABLE_SECTIONS` módulos no vacíos
 * - al menos un módulo con `status === "exact"` (nunca 100% fallback)
 */
export function isIndexableDossier(
  payload: DossierPayload | null | undefined,
  highlights: DossierHighlights | null | undefined
): boolean {
  if (!payload || !highlights) {
    return false;
  }

  if (highlights.totalHits <= 0) {
    return false;
  }

  const filled = getSlotsArray(payload).filter((s) => s.status !== "empty");
  return (
    filled.length >= MIN_INDEXABLE_SECTIONS &&
    filled.some((s) => s.status === "exact")
  );
}

export interface IndexableDossierEntry {
  slug: string;
  payload: DossierPayload | null | undefined;
  highlights: DossierHighlights | null | undefined;
}

/**
 * Regla compartida por la metadata de `[slug]`, `/apellidos`, los enlaces internos
 * y el sitemap: slug con forma de apellido + densidad mínima.
 */
export function isIndexableDossierEntry(entry: IndexableDossierEntry): boolean {
  return (
    isIndexableSlug(entry.slug) &&
    isIndexableDossier(entry.payload, entry.highlights)
  );
}

export interface SitemapDossierRow extends IndexableDossierEntry {
  totalHits: number;
  expiresAt: Date;
}

/**
 * Elegibilidad para el sitemap: regla compartida + fila con resultados y vigente.
 * No afecta el render: un expediente no elegible se sigue mostrando con `noindex`.
 */
export function isSitemapEligibleDossier(
  row: SitemapDossierRow,
  now: Date = new Date()
): boolean {
  return (
    row.totalHits > 0 &&
    row.expiresAt.getTime() > now.getTime() &&
    isIndexableDossierEntry(row)
  );
}

/**
 * Genera el <title> SEO del expediente (sin sufijo de marca, que aplica el template del layout)
 * manteniendo intención de búsqueda clara y longitud acotada (~60 chars).
 */
export function buildDossierSeoTitle(
  displayName: string,
  highlights: DossierHighlights
): string {
  const parts: string[] = [];
  if (highlights.placesCount > 0) parts.push("lugares");
  if (highlights.peopleCount > 0) parts.push("famosos");
  if (highlights.hasAsteroid) parts.push("asteroide");
  if (highlights.booksCount > 0) parts.push("libros");
  if (highlights.papersCount > 0) parts.push("ciencia");
  if (highlights.artworksCount > 0) parts.push("arte");
  if (highlights.tracksCount > 0) parts.push("música");

  const base = `Apellido ${displayName}`;
  if (parts.length === 0) {
    return `${base}: expediente y curiosidades`;
  }

  const topTopics = parts.slice(0, 3).join(", ");
  const candidate = `${base}: ${topTopics} y curiosidades`;
  if (candidate.length <= 62) {
    return candidate;
  }

  return `${base}: ${parts.slice(0, 2).join(", ")} y curiosidades`;
}

/**
 * Genera la meta description dinámica (135–155 caracteres aprox.) basada
 * únicamente en hallazgos reales del expediente.
 */
export function buildDossierSeoDescription(
  displayName: string,
  payload: DossierPayload,
  highlights: DossierHighlights
): string {
  const slots = payload.slots ?? resolveDossierSlots(payload);
  const fragments: string[] = [];

  if (slots.places.status === "exact" && highlights.placesCount > 0) {
    fragments.push(
      highlights.placesCount === 1
        ? "1 lugar en el mapa"
        : `${highlights.placesCount} lugares en el mundo`
    );
  }
  if (slots.people.status === "exact" && highlights.peopleCount > 0) {
    fragments.push(
      highlights.peopleCount === 1
        ? "1 personaje histórico"
        : `${highlights.peopleCount} personajes destacados`
    );
  }
  if (slots.asteroid.status === "exact" && highlights.asteroidName) {
    fragments.push(`el asteroide ${highlights.asteroidName}`);
  }
  if (slots.books.status === "exact" && highlights.booksCount > 0) {
    fragments.push(
      highlights.booksCount === 1 ? "1 libro" : `${highlights.booksCount} libros`
    );
  }
  if (slots.science.status === "exact" && highlights.papersCount > 0) {
    fragments.push(
      highlights.papersCount === 1
        ? "1 paper científico"
        : `${highlights.papersCount} papers científicos`
    );
  }
  if (slots.art.status === "exact" && highlights.artworksCount > 0) {
    fragments.push(
      highlights.artworksCount === 1
        ? "1 obra de arte"
        : `${highlights.artworksCount} obras de arte`
    );
  }

  if (fragments.length === 0) {
    return `Expediente curioso del apellido ${displayName}: explorá lugares, personas, ciencia, arte, libros y asteroides en fuentes abiertas globales.`;
  }

  const summary = fragments.slice(0, 3).join(", ");
  const text = `Expediente del apellido ${displayName}: descubrí ${summary} y más curiosidades verificadas en fuentes abiertas globales.`;
  return text.length > 160 ? `${text.slice(0, 157).trimEnd()}...` : text;
}

export function buildHomeJsonLd(siteUrl = getSiteUrl()) {
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: SITE_NAME,
      url: siteUrl,
      inLanguage: "es",
      description:
        "Expediente curioso de apellidos cruzando biografías, lugares, asteroides, libros, ciencia, arte, TV y música.",
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: `${siteUrl}/{search_term_string}`,
        },
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: SITE_NAME,
      url: siteUrl,
      logo: `${siteUrl}/icon.png`,
    },
  ];
}

export function buildDossierJsonLd(params: {
  slug: string;
  displayName: string;
  description: string;
  payload: DossierPayload;
  dateModified: string;
  siteUrl?: string;
}) {
  const siteUrl = params.siteUrl ?? getSiteUrl();
  const canonicalUrl = buildCanonicalUrl(params.slug, siteUrl);
  const slots = params.payload.slots ?? resolveDossierSlots(params.payload);

  const itemListElements: Array<{
    "@type": "ListItem";
    position: number;
    name: string;
    url?: string;
  }> = [];

  let pos = 1;
  if (slots.asteroid.status === "exact" && params.payload.nasa.featured) {
    itemListElements.push({
      "@type": "ListItem",
      position: pos++,
      name: `Asteroide ${params.payload.nasa.featured.name}`,
      url: params.payload.nasa.featured.jplUrl,
    });
  }
  if (slots.people.status === "exact") {
    for (const person of params.payload.people.slice(0, 3)) {
      itemListElements.push({
        "@type": "ListItem",
        position: pos++,
        name: person.name,
        url: person.url,
      });
    }
  }
  if (slots.places.status === "exact") {
    for (const place of params.payload.places.slice(0, 3)) {
      itemListElements.push({
        "@type": "ListItem",
        position: pos++,
        name: `${place.name} (${place.country || place.location})`,
      });
    }
  }

  return [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Inicio",
          item: siteUrl,
        },
        {
          "@type": "ListItem",
          position: 2,
          name: `Apellido ${params.displayName}`,
          item: canonicalUrl,
        },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: `Expediente del apellido ${params.displayName}`,
      description: params.description,
      url: canonicalUrl,
      inLanguage: "es",
      dateModified: params.dateModified,
      about: {
        "@type": "Thing",
        name: `Apellido ${params.displayName}`,
      },
      ...(itemListElements.length > 0
        ? {
            mainEntity: {
              "@type": "ItemList",
              itemListElement: itemListElements,
            },
          }
        : {}),
    },
  ];
}

export type DossierMetadataSource =
  | { status: "invalid" }
  | { status: "blocked" }
  | {
      status: "ok";
      slug: string;
      displayName: string;
      payload: DossierPayload;
      highlights: DossierHighlights;
    };

/**
 * Construye la metadata SEO de un expediente sin consultar DB ni APIs.
 * Devuelve robots.index === false para invalid, blocked y expedientes no indexables
 * (slug en blocklist, totalHits === 0, menos de 2 módulos o 100% fallbacks).
 */
export function buildDossierMetadata(
  source: DossierMetadataSource,
  siteUrl = getSiteUrl()
): Metadata {
  if (source.status === "invalid") {
    return {
      title: "Apellido no encontrado",
      robots: { index: false, follow: true },
    };
  }

  if (source.status === "blocked") {
    return {
      title: "Expediente no disponible",
      robots: { index: false, follow: true },
    };
  }

  const { slug, displayName, payload, highlights } = source;
  const title = buildDossierSeoTitle(displayName, highlights);
  const description = buildDossierSeoDescription(
    displayName,
    payload,
    highlights
  );
  const canonical = buildCanonicalUrl(slug, siteUrl);

  const cleanSiteUrl = siteUrl.replace(/\/+$/, "");
  const ogImage = `${cleanSiteUrl}/api/card/${encodeURIComponent(slug)}?format=og`;
  const indexable = isIndexableDossierEntry({ slug, payload, highlights });

  return {
    title,
    description,
    alternates: { canonical },
    ...(indexable ? {} : { robots: { index: false, follow: true } }),
    openGraph: {
      title: `${title} | ${SITE_NAME}`,
      description,
      url: canonical,
      siteName: SITE_NAME,
      locale: "es_AR",
      alternateLocale: ["es_ES", "es_MX"],
      type: "website",
      images: [
        {
          url: ogImage,
          secureUrl: ogImage,
          type: "image/png",
          width: 1200,
          height: 630,
          alt: `Expediente del apellido ${displayName} en ${SITE_NAME}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${SITE_NAME}`,
      description,
      images: [ogImage],
    },
  };
}
