import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  Badge,
  BentoGrid,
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
import { getOrCreateDossier } from "@/lib/dossier";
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
import type { DossierHighlights, ModuleKey } from "@/types/dossier";

export const revalidate = 86400;

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://tuapellido.fun"
).replace(/\/+$/, "");

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const result = await getOrCreateDossier(slug);

  if (result.status === "invalid") {
    return {
      title: "Apellido no encontrado — tuapellido.fun",
      robots: { index: false, follow: true },
    };
  }

  if (result.status === "blocked") {
    return {
      title: "Expediente no disponible — tuapellido.fun",
      robots: { index: false, follow: true },
    };
  }

  const { displayName, highlights } = result;
  const title = `${displayName} — Expediente Curioso | tuapellido.fun`;
  const description =
    highlights.headlineFact ??
    `Descubrí lugares, asteroides, personas, ciencia, arte, libros y música con el apellido ${displayName}.`;

  if (highlights.totalHits === 0) {
    return {
      title,
      description,
      robots: { index: false, follow: true },
    };
  }

  const canonical = `${SITE_URL}/${result.slug}`;
  const ogImage = `/api/card/${result.slug}?format=og`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "tuapellido.fun",
      type: "website",
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: `Expediente de ${displayName} en tuapellido.fun`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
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

const MISSION_LABELS: Record<ModuleKey, string> = {
  places: "Fundar un pueblo o calle con tu apellido",
  asteroid: "Descubrir y bautizar un asteroide en la NASA",
  people: "Entrar en Wikipedia / Wikidata",
  music: "Publicar un tema en Deezer con tu apellido",
  science: "Publicar un paper científico con DOI",
  species: "Describir una especie biológica nueva",
  art: "Colgar una obra en el Art Institute of Chicago",
  books: "Publicar un libro en Open Library",
  tv: "Aparecer en los créditos de una serie de TV",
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

function PendingMissionsBox({ missions }: { missions: ModuleKey[] }) {
  if (missions.length === 0) return null;

  return (
    <section className="rounded-3xl border border-dashed border-border-subtle bg-surface/50 p-5 sm:p-6">
      <h2 className="text-base font-bold text-text-primary">
        Misiones pendientes para tu linaje
      </h2>
      <p className="meta-text mt-1">
        Todavía no encontramos registros en estas áreas. Quedan abiertas para
        la próxima generación:
      </p>
      <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {missions.map((key) => (
          <li
            key={key}
            className="rounded-xl border border-border-subtle/70 bg-canvas/60 px-3.5 py-2.5 text-xs text-text-secondary"
          >
            {MISSION_LABELS[key]}
          </li>
        ))}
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
  const result = await getOrCreateDossier(slug);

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

  const { displayName, payload, highlights } = result;
  const metricItems = buildMetricItems(highlights);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        rightSlot={
          <SearchForm
            variant="navbar"
            initialValue={displayName}
            submitLabel="Investigar"
          />
        }
      />

      <main className="flex-1 py-8 sm:py-12">
        <PageContainer className="flex flex-col gap-8">
          {/* Cabecera del expediente */}
          <header className="flex flex-col items-center text-center">
            <Badge variant="accent" className="mb-3 gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Expediente global</span>
            </Badge>

            <h1 className="heading-hero">{displayName}</h1>

            {highlights.headlineFact ? (
              <p className="body-text mt-3 max-w-2xl text-balance">
                {highlights.headlineFact}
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
            <BentoGrid>
              <PlacesModule
                places={payload.places}
                countriesCount={highlights.countries.length}
              />
              <AsteroidModule nasa={payload.nasa} />
              <PeopleModule people={payload.people} />
              <MusicModule tracks={payload.music} />
              <ScienceModule science={payload.science} />
              <SpeciesModule species={payload.species} />
              <ArtModule artworks={payload.art} />
              <BooksModule books={payload.books} />
              <TvModule tv={payload.tv} />
            </BentoGrid>
          )}

          <PendingMissionsBox missions={highlights.pendingMissions} />

          {highlights.totalHits > 0 ? (
            <ShareBar
              displayName={displayName}
              slug={result.slug}
              highlights={highlights}
              siteUrl={SITE_URL}
            />
          ) : null}

          {/* Buscador repetido al pie */}
          <section className="flex flex-col items-center rounded-3xl border border-border-subtle bg-surface p-6 text-center sm:p-8">
            <h2 className="text-lg font-bold text-text-primary">
              ¿Querés investigar otro apellido?
            </h2>
            <p className="meta-text mt-1">
              Probá con el apellido de tu mamá, un amigo o tu familia política.
            </p>
            <div className="mt-5 flex w-full justify-center">
              <SearchForm variant="footer" />
            </div>
          </section>
        </PageContainer>
      </main>
    </div>
  );
}
