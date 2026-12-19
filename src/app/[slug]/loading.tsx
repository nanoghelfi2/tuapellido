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
        <div className="mb-5 inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-indigo-bright/30 bg-surface text-indigo-bright">
          <Sparkles className="h-7 w-7 animate-pulse" />
        </div>

        <h1 className="text-2xl font-extrabold tracking-tight text-text-primary sm:text-3xl">
          Armando expediente global...
        </h1>
        <p className="body-text mt-2 max-w-md">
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
