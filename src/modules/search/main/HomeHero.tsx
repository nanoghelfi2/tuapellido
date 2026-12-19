import Link from "next/link";
import { Badge, PageContainer, Wordmark } from "@/components";
import { Sparkles } from "@/components/icons";
import { SearchForm } from "@/modules/search/components/SearchForm";

const EXAMPLE_SURNAMES = [
  { label: "Borges", slug: "borges" },
  { label: "Ghelfi", slug: "ghelfi" },
  { label: "De la Cruz", slug: "de-la-cruz" },
  { label: "Curie", slug: "curie" },
] as const;

export function HomeHero() {
  return (
    <main className="flex min-h-screen flex-col justify-between">
      <PageContainer className="flex flex-1 flex-col items-center justify-center py-16 text-center sm:py-24">
        <div className="mb-6">
          <Wordmark size="lg" asLink={false} />
        </div>

        <Badge variant="accent" className="mb-5 gap-1.5">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Expediente global · 9 fuentes en vivo</span>
        </Badge>

        <h1 className="heading-hero max-w-3xl text-balance">
          Descubrí dónde aparece tu apellido en el universo
        </h1>

        <p className="body-text mt-4 max-w-xl text-balance">
          Cruzamos mapas del mundo, asteroides de la NASA, personas destacadas,
          papers científicos, especies biológicas, museos, libros, series y
          música en segundos.
        </p>

        <div className="mt-8 flex w-full justify-center">
          <SearchForm variant="hero" />
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <span className="meta-text mr-1">Probá con:</span>
          {EXAMPLE_SURNAMES.map((item) => (
            <Link
              key={item.slug}
              href={`/${item.slug}`}
              className="rounded-full border border-border-subtle bg-surface px-3.5 py-1.5 text-xs font-medium text-text-secondary transition hover:border-indigo-bright/60 hover:text-text-primary"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </PageContainer>

      <footer className="border-t border-border-subtle py-5">
        <PageContainer className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted">
          <span>tuapellido.fun — Expediente Curioso de Apellidos</span>
          <span>Datos abiertos globales · Solo por curiosidad</span>
        </PageContainer>
      </footer>
    </main>
  );
}
