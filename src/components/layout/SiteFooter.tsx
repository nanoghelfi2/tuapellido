import Link from "next/link";
import { PageContainer } from "@/components";

export function SiteFooter() {
  return (
    <footer className="border-t border-border-subtle py-5">
      <PageContainer className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted">
        <span>tuapellido.fun — Expediente Curioso de Apellidos</span>
        <span>
          Desarrollado por{" "}
          <a
            href="https://www.linkedin.com/in/luciano-ghelfi/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-text-primary underline-offset-4 hover:underline"
          >
            Luciano Ghelfi
          </a>
        </span>
        <nav aria-label="Pie de página" className="flex items-center gap-4">
          <Link
            href="/apellidos"
            className="transition hover:text-text-primary"
          >
            Todos los apellidos
          </Link>
          <span>Datos abiertos globales · Solo por curiosidad</span>
        </nav>
      </PageContainer>
    </footer>
  );
}
