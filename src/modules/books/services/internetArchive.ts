import { fetchJson } from "@/lib/http";
import { COMPLEMENT_TIMEOUT_MS } from "@/lib/rules/config";
import { matchesExactSurname } from "@/lib/rules/filters";
import type { BookItem, ParsedSurname } from "@/types/dossier";

interface InternetArchiveDoc {
  identifier?: string;
  title?: string;
  creator?: string | string[];
  year?: string | number;
  downloads?: number;
}

interface InternetArchiveResponse {
  response?: { docs?: InternetArchiveDoc[] };
}

const MAX_RESULTS = 5;

function toCreators(creator: InternetArchiveDoc["creator"]): string[] {
  if (!creator) return [];
  return Array.isArray(creator) ? creator : [creator];
}

/**
 * Complemento de Libros (D-036). Consulta en paralelo con Open Library.
 * No requiere API key. Solo se aceptan títulos o creadores que matcheen el apellido.
 */
export async function searchInternetArchiveBooks(
  surname: ParsedSurname
): Promise<BookItem[]> {
  const term = surname.isCompound
    ? `"${surname.queryPlain}"`
    : surname.queryPlain;
  const q = `(title:(${term}) OR creator:(${term})) AND mediatype:(texts)`;

  const url = `https://archive.org/advancedsearch.php?q=${encodeURIComponent(q)}&fl[]=identifier&fl[]=title&fl[]=creator&fl[]=year&fl[]=downloads&rows=25&page=1&output=json`;
  const res = await fetchJson<InternetArchiveResponse>(url, {
    timeoutMs: COMPLEMENT_TIMEOUT_MS,
  });
  if (!res.ok) {
    throw new Error(`Internet Archive API failed with HTTP ${res.status}`);
  }

  const docs = res.data?.response?.docs ?? [];

  return docs
    .filter((doc) => Boolean(doc.identifier))
    .filter((doc) => {
      const creators = toCreators(doc.creator);
      return (
        matchesExactSurname(doc.title, surname.exactRegex) ||
        creators.some((creator) =>
          matchesExactSurname(creator, surname.exactRegex)
        )
      );
    })
    .sort((a, b) => (b.downloads ?? 0) - (a.downloads ?? 0))
    .slice(0, MAX_RESULTS)
    .map((doc) => {
      const creators = toCreators(doc.creator);
      return {
        key: `ia:${doc.identifier}`,
        title: doc.title || "Sin título",
        author: creators.slice(0, 2).join(", ") || "Autor desconocido",
        year: doc.year ?? "s/f",
        editions: 1,
        coverUrl: `https://archive.org/services/img/${doc.identifier}`,
        origin: "internet-archive" as const,
      };
    });
}
