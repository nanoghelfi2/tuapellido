import Link from "next/link";
import { Navbar, PageContainer } from "@/components";
import { SearchForm } from "@/modules/search/components/SearchForm";

const CURATED_SURNAMES = [
  { label: "Borges", slug: "borges" },
  { label: "García", slug: "garcia" },
  { label: "Muñoz", slug: "muñoz" },
  { label: "Cortázar", slug: "cortazar" },
  { label: "Sarmiento", slug: "sarmiento" },
] as const;

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex flex-1 flex-col justify-center">
        <PageContainer className="flex flex-col items-center py-20 text-center">
          <p className="font-mono text-xs uppercase tracking-widest text-indigo-bright">
            404 · Expediente no encontrado
          </p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-text-primary sm:text-4xl">
            Ese apellido no parece válido
          </h1>
          <p className="body-text mt-3 max-w-md text-balance">
            Probá escribiendo otro apellido (2 a 30 letras, hasta 3 palabras) o
            explorá alguno de estos expedientes:
          </p>

          <div className="mt-8 flex w-full justify-center">
            <SearchForm variant="hero" />
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            {CURATED_SURNAMES.map((item) => (
              <Link
                key={item.slug}
                href={`/${encodeURIComponent(item.slug)}`}
                className="rounded-full border border-border-subtle bg-surface px-3.5 py-1.5 text-xs font-medium text-text-secondary transition hover:border-indigo-bright/60 hover:text-text-primary"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </PageContainer>
      </main>
    </div>
  );
}
