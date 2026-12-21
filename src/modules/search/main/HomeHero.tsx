import Link from "next/link";
import { Badge, Navbar, PageContainer } from "@/components";
import { Sparkles } from "@/components/icons";
import type { DossierLinkItem } from "@/lib/dossier";
import { SearchForm } from "@/modules/search/components/SearchForm";
import { SurpriseMeChip } from "@/modules/search/components/SurpriseMeChip";

const CURATED_SURNAMES = [
  { label: "Borges", slug: "borges" },
  { label: "García", slug: "garcia" },
  { label: "Muñoz", slug: "muñoz" },
  { label: "Cortázar", slug: "cortazar" },
  { label: "Barañao", slug: "barañao" },
  { label: "Sarmiento", slug: "sarmiento" },
] as const;

export interface HomeHeroProps {
  recentlyIndexed?: DossierLinkItem[];
}

export function HomeHero({ recentlyIndexed = [] }: HomeHeroProps) {
  const curatedSlugs = new Set<string>(CURATED_SURNAMES.map((item) => item.slug));
  const recentFiltered = recentlyIndexed.filter(
    (item) => !curatedSlugs.has(item.slug)
  );

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="flex flex-1 flex-col">
        <PageContainer className="flex flex-1 flex-col items-center text-center py-14 sm:py-30">
          <Badge variant="accent" className="mb-5 gap-1.5">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Archivo abierto de apellidos</span>
          </Badge>

          <h1 className="heading-hero max-w-3xl text-balance">
            Descubrí dónde aparece tu apellido en el universo
          </h1>

          <p className="body-text mt-4 max-w-2xl text-balance">
            Expedientes de apellidos cruzando biografías, libros, arte, ciencia,
            tv y series, mapas y asteroides catalogados.
          </p>

          <div className="mt-8 flex w-full justify-center">
            <SearchForm variant="hero" />
          </div>

          <div className="mt-7 flex flex-col items-center gap-3">
            <p className="meta-text">O explorá algunos expedientes curados:</p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {CURATED_SURNAMES.map((item) => (
                <Link
                  key={item.slug}
                  href={`/${encodeURIComponent(item.slug)}`}
                  className="rounded-full border border-border-subtle bg-surface px-3.5 py-1.5 text-xs font-medium text-text-secondary transition hover:border-indigo-bright/60 hover:text-text-primary"
                >
                  {item.label}
                </Link>
              ))}
              <SurpriseMeChip />
            </div>
          </div>

          {recentFiltered.length > 0 ? (
            <nav
              aria-label="Recientemente indexados"
              className="mt-8 flex flex-col items-center gap-2.5"
            >
              <p className="meta-text">Recientemente indexados:</p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {recentFiltered.map((item) => (
                  <Link
                    key={item.slug}
                    href={`/${encodeURIComponent(item.slug)}`}
                    className="rounded-full border border-border-subtle/70 bg-surface/60 px-3 py-1 text-xs text-text-secondary transition hover:border-indigo-bright/50 hover:text-text-primary"
                  >
                    {item.displayName}
                  </Link>
                ))}
              </div>
            </nav>
          ) : null}
        </PageContainer>      </main>
    </div>
  );
}
