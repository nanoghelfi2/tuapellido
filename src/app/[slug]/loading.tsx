import { Navbar, PageContainer } from "@/components";
import { Sparkles } from "@/components/icons";

const SOURCES = [
  "Mapas del mundo",
  "Asteroides NASA",
  "Wikidata",
  "Deezer",
  "Crossref",
  "GBIF",
  "Art Institute",
  "Open Library",
  "TVMaze",
];

export default function DossierLoading() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <PageContainer className="flex flex-1 flex-col items-center justify-center py-20 text-center">
        <div
          className="relative mb-5 inline-flex h-16 w-16 items-center justify-center rounded-full  text-indigo-bright"
          role="status"
          aria-label="Cargando expediente"
        >
          <span
            aria-hidden="true"
            className="absolute inset-0 animate-spin rounded-full border-3 border-indigo-bright/20 border-t-transparent"
          />
          <Sparkles className="h-7 w-7 animate-pulse" aria-hidden="true" />
        </div>

        <h1 className="text-2xl font-extrabold tracking-tight text-text-primary sm:text-3xl animate-pulse">
          Armando expediente global...
        </h1>
        <p className="body-text mt-2 max-w-md animate-pulse  ">
          Consultando 9 fuentes abiertas en paralelo para reunir lugares,
          ciencia, arte, música y espacio.
        </p>

        <div className="mt-8 flex max-w-lg flex-wrap justify-center gap-2">
          {SOURCES.map((source) => (
            <span
              key={source}
              className="animate-pulse rounded-full border border-border-subtle bg-surface px-3 py-1 text-xs text-text-muted"
            >
              {source}
            </span>
          ))}
        </div>
      </PageContainer>
    </div>
  );
}
