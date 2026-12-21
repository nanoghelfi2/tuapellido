import { fetchJson } from "@/lib/http";
import { isTopScienceJournal, matchesExactSurname } from "@/lib/rules/filters";
import type { ParsedSurname, SciencePaper } from "@/types/dossier";

interface CrossrefAuthor {
  given?: string;
  family?: string;
}

interface CrossrefWork {
  DOI: string;
  title?: string[];
  author?: CrossrefAuthor[];
  published?: { "date-parts"?: number[][] };
  "is-referenced-by-count"?: number;
  "container-title"?: string[];
}

interface CrossrefResponse {
  message?: {
    items?: CrossrefWork[];
  };
}

export interface CrossrefServiceResult {
  totalCitations: number;
  topJournals: string[];
  papers: SciencePaper[];
}

export async function searchCrossrefPapers(
  surname: ParsedSurname
): Promise<CrossrefServiceResult> {
  const mailto = process.env.CROSSREF_MAILTO || "contacto@tuapellido.fun";
  const query = surname.isCompound
    ? surname.queryExactPhrase
    : surname.queryPlain;

  const url = `https://api.crossref.org/works?query.author=${encodeURIComponent(query)}&sort=is-referenced-by-count&order=desc&rows=20&select=DOI,title,author,published,is-referenced-by-count,container-title&mailto=${encodeURIComponent(mailto)}`;
  const res = await fetchJson<CrossrefResponse>(url);
  if (!res.ok) {
    throw new Error(`Crossref API failed with HTTP ${res.status}`);
  }

  const items = res.data?.message?.items ?? [];

  const matched = items.filter((work) =>
    (work.author ?? []).some((author) =>
      matchesExactSurname(author.family, surname.exactRegex)
    )
  );

  const papers: SciencePaper[] = matched.slice(0, 5).map((work) => {
    const matchedAuthor = (work.author ?? []).find((author) =>
      matchesExactSurname(author.family, surname.exactRegex)
    );
    const authorName = [matchedAuthor?.given, matchedAuthor?.family]
      .filter(Boolean)
      .join(" ");
    const year = work.published?.["date-parts"]?.[0]?.[0] ?? "s/f";
    const journal = work["container-title"]?.[0] || "Publicación académica";

    const originalTitle = (work.title?.[0] || "Sin título")
      .replace(/\s+/g, " ")
      .trim();

    return {
      doi: work.DOI,
      // El orquestador reemplaza `title` por la traducción cuando corresponde (D-034).
      title: originalTitle,
      titleOriginal: originalTitle,
      author: authorName || surname.displayName,
      year,
      journal,
      citations: work["is-referenced-by-count"] ?? 0,
      url: `https://doi.org/${work.DOI}`,
    };
  });

  const totalCitations = papers.reduce((sum, p) => sum + p.citations, 0);
  const topJournals = Array.from(
    new Set(
      papers.map((p) => p.journal).filter((journal) => isTopScienceJournal(journal))
    )
  );

  return {
    totalCitations,
    topJournals,
    papers,
  };
}
