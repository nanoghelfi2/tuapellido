import type { Metadata } from "next";
import Link from "next/link";
import { Navbar, PageContainer } from "@/components";
import { getIndexableDossiers } from "@/lib/dossier";
import { getSiteUrl, SITE_NAME } from "@/lib/rules/seo";
import { SearchForm } from "@/modules/search/components/SearchForm";

export const revalidate = 3600;

const SITE_URL = getSiteUrl();
const PAGE_TITLE = "Todos los apellidos investigados";
const PAGE_DESCRIPTION =
  "Listado de expedientes de apellidos con hallazgos reales en fuentes abiertas globales: lugares, personas, libros, arte, ciencia y más.";

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: { canonical: "/apellidos" },
  robots: { index: true, follow: true },
  openGraph: {
    title: `${PAGE_TITLE} | ${SITE_NAME}`,
    description: PAGE_DESCRIPTION,
    url: `${SITE_URL}/apellidos`,
    siteName: SITE_NAME,
    locale: "es_AR",
    alternateLocale: ["es_ES", "es_MX"],
    type: "website",
  },
};

export default async function SurnamesIndexPage() {
  const items = await getIndexableDossiers();

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar rightSlot={<SearchForm variant="navbar" />} />

      <main className="flex-1 pt-8 pb-16 sm:pt-12">
        <PageContainer className="flex flex-col gap-8">
          <header className="flex flex-col items-center text-center">
            <h1 className="text-3xl font-extrabold tracking-tight text-text-primary sm:text-4xl">
              Apellidos investigados
            </h1>
            <p className="meta-text mt-2">
              {items.length === 1
                ? "1 expediente con hallazgos verificados."
                : `${items.length} expedientes con hallazgos verificados.`}
            </p>
          </header>

          {items.length === 0 ? (
            <section className="rounded-3xl border border-border-subtle bg-surface p-8 text-center">
              <p className="body-text">
                Todavía no hay expedientes con hallazgos. Buscá un apellido
                para empezar.
              </p>
            </section>
          ) : (
            <nav aria-label="Listado de apellidos">
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                {items.map((item) => (
                  <li key={item.slug}>
                    <Link
                      href={`/${encodeURIComponent(item.slug)}`}
                      className="block rounded-xl border border-border-subtle bg-surface px-4 py-2.5 text-sm font-medium text-text-secondary transition hover:border-indigo-bright/60 hover:text-text-primary"
                    >
                      {item.displayName}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </PageContainer>
      </main>
    </div>
  );
}
