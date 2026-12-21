import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import {
  Badge,
  MetricsBar,
  Navbar,
  PageContainer,
} from "@/components";
import type { MetricBarItem } from "@/components";
import {
  BookOpen,
  FlaskConical,
  Globe,
  Leaf,
  Music,
  Orbit,
  Palette,
  Sparkles,
  Tv,
  Users,
} from "@/components/icons";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  findEnieSuggestion,
  getOrCreateDossier,
  getRelatedIndexableDossiers,
} from "@/lib/dossier";
import type { DossierLinkItem } from "@/lib/dossier";
import {
  distributeLowerModules,
  type LowerModuleKey,
} from "@/lib/rules/masonry";
import {
  buildDossierJsonLd,
  buildDossierMetadata,
  buildDossierSeoDescription,
  getSiteUrl,
} from "@/lib/rules/seo";
import { buildStoryPackPlan } from "@/lib/rules/storyPack";
import { parseSurname, safeDecodeSlugSegment } from "@/lib/rules/surname";
import { ArtModule } from "@/modules/art/main/ArtModule";
import { AsteroidModule } from "@/modules/asteroid/main/AsteroidModule";
import { BooksModule } from "@/modules/books/main/BooksModule";
import { MusicModule } from "@/modules/music/main/MusicModule";
import { PeopleModule } from "@/modules/people/main/PeopleModule";
import { PlacesModule } from "@/modules/places/main/PlacesModule";
import { ScienceModule } from "@/modules/science/main/ScienceModule";
import { SearchForm } from "@/modules/search/components/SearchForm";
import { ShareBar } from "@/modules/share/main/ShareBar";
import { SpeciesModule } from "@/modules/species/main/SpeciesModule";
import { TvModule } from "@/modules/tv/main/TvModule";
import type {
  DossierHighlights,
  DossierPayload,
  ModuleKey,
} from "@/types/dossier";
import DossierLoading from "./loading";

export const revalidate = 86400;

const SITE_URL = getSiteUrl();

const CURATED_FALLBACK_LINKS: DossierLinkItem[] = [
  { slug: "borges", displayName: "Borges" },
  { slug: "garcia", displayName: "García" },
  { slug: "muñoz", displayName: "Muñoz" },
  { slug: "cortazar", displayName: "Cortázar" },
  { slug: "sarmiento", displayName: "Sarmiento" },
  { slug: "curie", displayName: "Curie" },
];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const result = await getOrCreateDossier(slug);
  return buildDossierMetadata(result, SITE_URL);
}

export function generateStaticParams() {
  return [
    { slug: "borges" },
    { slug: "ghelfi" },
    { slug: "perez" },
    { slug: "de-la-cruz" },
    { slug: "curie" },
  ];
}

const MISSION_COPY: Record<ModuleKey, { short: string; quip: string }> = {
  places: {
    short: "Lugar en el mapa",
    quip: "Todavía no hay una calle ni una plaza con tu apellido. Hora de fundar algo.",
  },
  asteroid: {
    short: "Asteroide vacante",
    quip: "La NASA sigue esperando una roca espacial bautizada con tu apellido.",
  },
  people: {
    short: "Entrada en Wikipedia",
    quip: "Sin biografía oficial por ahora. Queda vacante la primera entrada enciclopédica.",
  },
  music: {
    short: "Hit pendiente",
    quip: "Ningún tema en catálogo todavía. El primer disco del linaje sigue en borrador.",
  },
  science: {
    short: "Paper por publicar",
    quip: "Sin citas científicas por ahora. El Nobel familiar viene con demora.",
  },
  species: {
    short: "Especie sin nombrar",
    quip: "Ningún bicho ni planta lleva tu apellido aún. Queda selva por explorar.",
  },
  art: {
    short: "Cuadro en el museo",
    quip: "Las paredes del museo siguen libres: falta la primera obra firmada por el linaje.",
  },
  books: {
    short: "Libro en borrador",
    quip: "Todavía sin ediciones en catálogo. La gran novela familiar espera imprenta.",
  },
  tv: {
    short: "Cameo en TV",
    quip: "Sin créditos en pantalla por ahora. Falta el primer protagónico o cameo.",
  },
};

function buildMetricItems(highlights: DossierHighlights): MetricBarItem[] {
  const items: MetricBarItem[] = [];
  if (highlights.placesCount > 0) {
    items.push({
      id: "places",
      icon: <Globe className="h-3.5 w-3.5" />,
      value: highlights.placesCount,
      label: highlights.placesCount === 1 ? "lugar" : "lugares",
    });
  }
  if (highlights.hasAsteroid) {
    items.push({
      id: "asteroid",
      icon: <Orbit className="h-3.5 w-3.5" />,
      value: 1,
      label: "asteroide",
    });
  }
  if (highlights.peopleCount > 0) {
    items.push({
      id: "people",
      icon: <Users className="h-3.5 w-3.5" />,
      value: highlights.peopleCount,
      label: "personas",
    });
  }
  if (highlights.tracksCount > 0) {
    items.push({
      id: "music",
      icon: <Music className="h-3.5 w-3.5" />,
      value: highlights.tracksCount,
      label: "temas",
    });
  }
  if (highlights.papersCount > 0) {
    items.push({
      id: "science",
      icon: <FlaskConical className="h-3.5 w-3.5" />,
      value: highlights.papersCount,
      label: "papers",
    });
  }
  if (highlights.speciesCount > 0) {
    items.push({
      id: "species",
      icon: <Leaf className="h-3.5 w-3.5" />,
      value: highlights.speciesCount,
      label: "especies",
    });
  }
  if (highlights.artworksCount > 0) {
    items.push({
      id: "art",
      icon: <Palette className="h-3.5 w-3.5" />,
      value: highlights.artworksCount,
      label: "obras",
    });
  }
  if (highlights.booksCount > 0) {
    items.push({
      id: "books",
      icon: <BookOpen className="h-3.5 w-3.5" />,
      value: highlights.booksCount,
      label: "libros",
    });
  }
  if (highlights.tvCount > 0) {
    items.push({
      id: "tv",
      icon: <Tv className="h-3.5 w-3.5" />,
      value: highlights.tvCount,
      label: "TV",
    });
  }
  return items;
}

function renderLowerModule(
  key: LowerModuleKey,
  payload: DossierPayload,
  fullWidth: boolean,
) {
  switch (key) {
    case "music":
      return (
        <MusicModule key="music" tracks={payload.music} fullWidth={fullWidth} />
      );
    case "science":
      return (
        <ScienceModule
          key="science"
          science={payload.science}
          fullWidth={fullWidth}
        />
      );
    case "species":
      return (
        <SpeciesModule
          key="species"
          species={payload.species}
          fullWidth={fullWidth}
        />
      );
    case "art":
      return (
        <ArtModule key="art" artworks={payload.art} fullWidth={fullWidth} />
      );
    case "books":
      return (
        <BooksModule key="books" books={payload.books} fullWidth={fullWidth} />
      );
    case "tv":
      return <TvModule key="tv" tv={payload.tv} fullWidth={fullWidth} />;
  }
}

function PendingMissionsStrip({ missions }: { missions: ModuleKey[] }) {
  if (missions.length === 0) return null;

  return (
    <section
      aria-label="Misiones pendientes"
      className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 rounded-2xl border border-border-subtle/70 bg-surface/40 px-4 py-2.5 text-xs text-text-muted"
    >
      <span className="shrink-0 font-semibold text-text-secondary">
        Aún sin conquistar:
      </span>
      <ul className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {missions.map((key, index) => {
          const item = MISSION_COPY[key];
          return (
            <li key={key} className="inline-flex items-center gap-2">
              {index > 0 ? (
                <span aria-hidden="true" className="text-border-strong">
                  ·
                </span>
              ) : null}
              <span
                tabIndex={0}
                title={item.quip}
                className="group relative cursor-help rounded px-0.5 text-text-muted underline decoration-border-strong/70 decoration-dotted underline-offset-4 transition-colors hover:text-text-primary focus-visible:text-text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent-indigo-bright"
              >
                {item.short}
                <span
                  role="tooltip"
                  className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 hidden w-60 -translate-x-1/2 rounded-xl border border-border-strong bg-surface-elevated px-3 py-2 text-[11px] leading-relaxed text-text-secondary opacity-0 shadow-xl shadow-black/60 transition-opacity duration-150 group-hover:block group-hover:opacity-100 group-focus-visible:block group-focus-visible:opacity-100"
                >
                  {item.quip}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default async function SurnameDossierPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const decodedSlug = safeDecodeSlugSegment(slug).normalize("NFC");
  const parsedRoute = parseSurname(decodedSlug.replace(/-/g, " "));

  if (!parsedRoute) {
    notFound();
  }

  // Único permanentRedirect (308) determinista sin cascadas, preservando la ñ
  if (decodedSlug !== parsedRoute.slug) {
    permanentRedirect(`/${encodeURIComponent(parsedRoute.slug)}`);
  }

  const result = await getOrCreateDossier(parsedRoute.slug);

  if (result.status === "invalid") {
    notFound();
  }

  if (result.status === "blocked") {
    return (
      <div className="flex min-h-screen flex-col">
        <Navbar rightSlot={<SearchForm variant="navbar" />} />
        <PageContainer className="flex flex-1 flex-col items-center justify-center py-20 text-center">
          <h1 className="text-2xl font-extrabold text-text-primary sm:text-3xl">
            No pudimos generar este expediente
          </h1>
          <p className="body-text mt-3 max-w-md">
            Probá buscando otro apellido en el buscador.
          </p>
          <div className="mt-8 flex w-full justify-center">
            <SearchForm variant="footer" />
          </div>
        </PageContainer>
      </div>
    );
  }

  const { displayName, payload, highlights, updatedAt } = result;
  const metricItems = buildMetricItems(highlights);
  const storyPack = buildStoryPackPlan(displayName, payload, highlights);
  const seoDescription = buildDossierSeoDescription(
    displayName,
    payload,
    highlights,
  );
  const [enieSuggestion, relatedFromDb] = await Promise.all([
    findEnieSuggestion(result.slug),
    getRelatedIndexableDossiers(result.slug, 8),
  ]);
  const relatedDossiers =
    relatedFromDb.length > 0
      ? relatedFromDb
      : CURATED_FALLBACK_LINKS.filter((item) => item.slug !== result.slug);

  // Balanceo determinista en 2 columnas independientes para el tramo inferior
  const lowerColumns = distributeLowerModules(payload);

  return (
    <div className="flex min-h-screen flex-col">
      <JsonLd
        data={buildDossierJsonLd({
          slug: result.slug,
          displayName,
          description: seoDescription,
          payload,
          dateModified: updatedAt,
          siteUrl: SITE_URL,
        })}
      />
      <Navbar
        rightSlot={
          <SearchForm
            variant="navbar"
            initialValue={displayName}
            submitLabel="Investigar"
          />
        }
      />

      <main className="flex-1 pt-8 pb-28 sm:pt-12 sm:pb-32">
        <PageContainer className="flex flex-col gap-8">
          {/* Cabecera del expediente */}
          <header className="flex flex-col items-center text-center">
            <Badge variant="accent" className="mb-3 gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Expediente global</span>
            </Badge>

            <h1 className="heading-hero">{displayName}</h1>

            {enieSuggestion ? (
              <p className="meta-text mt-2">
                También existe el expediente de{" "}
                <Link
                  href={`/${encodeURIComponent(enieSuggestion.slug)}`}
                  className="font-semibold text-indigo-bright underline-offset-4 hover:underline"
                >
                  {enieSuggestion.displayName}
                </Link>
              </p>
            ) : null}

            {metricItems.length > 0 ? (
              <div className="mt-5">
                <MetricsBar items={metricItems} />
              </div>
            ) : null}
          </header>

          {highlights.totalHits === 0 ? (
            <section className="rounded-3xl border border-border-subtle bg-surface p-8 text-center">
              <h2 className="text-2xl font-extrabold text-text-primary">
                Territorio virgen...
              </h2>
              <p className="body-text mx-auto mt-2 max-w-lg">
                No encontramos registros públicos de{" "}
                <strong className="text-text-primary">{displayName}</strong> en
                ninguna de las 9 bases globales. Eso significa que todavía estás
                a tiempo de dejar la primera marca.
              </p>
            </section>
          ) : (
            <div className="flex flex-col gap-5 lg:gap-6">
              {/* Tramo superior a ancho completo */}
              <PlacesModule
                places={payload.places}
                countriesCount={highlights.countries.length}
              />
              <AsteroidModule
                nasa={payload.nasa}
                slot={payload.slots?.asteroid}
              />
              <PeopleModule people={payload.people} />

              {/* Tramo inferior en 2 columnas independientes (masonry determinista) */}
              {lowerColumns.total === 1 ? (
                renderLowerModule(lowerColumns.leftCol[0], payload, true)
              ) : lowerColumns.total > 1 ? (
                <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2 lg:gap-6">
                  <div className="flex min-w-0 flex-col gap-5 lg:gap-6">
                    {lowerColumns.leftCol.map((key) =>
                      renderLowerModule(key, payload, false),
                    )}
                  </div>
                  <div className="flex min-w-0 flex-col gap-5 lg:gap-6">
                    {lowerColumns.rightCol.map((key) =>
                      renderLowerModule(key, payload, false),
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          )}

          <PendingMissionsStrip missions={highlights.pendingMissions} />

          {highlights.totalHits > 0 ? (
            <ShareBar
              displayName={displayName}
              slug={result.slug}
              highlights={highlights}
              storySlides={storyPack.slides}
              siteUrl={SITE_URL}
            />
          ) : null}

          {/* Bloque de cierre editorial unificado */}
          <section className="rounded-3xl border border-border-subtle bg-surface/75 p-5 sm:p-7">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
              <div className="min-w-0">
                <h2 className="text-base font-bold text-text-primary sm:text-lg">
                  ¿Querés investigar otro apellido?
                </h2>
                <p className="meta-text mt-1">
                  Probá con el apellido de tu mamá, un amigo o tu familia
                  política.
                </p>
              </div>
              <div className="w-full lg:max-w-md lg:shrink-0">
                <SearchForm variant="footer" className="max-w-none" />
              </div>
            </div>

            {relatedDossiers.length > 0 ? (
              <nav
                aria-label="Otros expedientes para explorar"
                className="mt-5 flex flex-wrap items-center gap-2 border-t border-border-subtle/60 pt-4"
              >
                <span className="meta-text mr-1 shrink-0 font-medium text-text-secondary">
                  Otros expedientes:
                </span>
                {relatedDossiers.map((item) => (
                  <Link
                    key={item.slug}
                    href={`/${encodeURIComponent(item.slug)}`}
                    className="rounded-full border border-border-subtle bg-canvas/50 px-3 py-1 text-xs font-medium text-text-secondary transition hover:border-indigo-bright/60 hover:text-text-primary"
                  >
                    {item.displayName}
                  </Link>
                ))}
              </nav>
            ) : null}
          </section>
        </PageContainer>
      </main>
    </div>
  );
}
