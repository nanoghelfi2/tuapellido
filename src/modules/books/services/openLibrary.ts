import { fetchJson } from "@/lib/http";
import {
  applyAuthorDiversity,
  matchesExactSurname,
} from "@/lib/rules/filters";
import type { BookItem, ParsedSurname } from "@/types/dossier";

interface OpenLibraryDoc {
  key: string;
  title?: string;
  author_name?: string[];
  first_publish_year?: number;
  cover_i?: number;
  edition_count?: number;
}

interface OpenLibraryResponse {
  docs?: OpenLibraryDoc[];
}

export async function searchOpenLibraryBooks(
  surname: ParsedSurname
): Promise<BookItem[]> {
  const query = surname.isCompound
    ? surname.queryExactPhrase
    : surname.queryPlain;

  const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&fields=key,title,author_name,first_publish_year,cover_i,edition_count&limit=25`;
  const res = await fetchJson<OpenLibraryResponse>(url);
  if (!res.ok) {
    throw new Error(`Open Library API failed with HTTP ${res.status}`);
  }

  const docs = res.data?.docs ?? [];

  const sorted = docs
    .filter((book) => {
      const inTitle = matchesExactSurname(book.title, surname.exactRegex);
      const inAuthor = (book.author_name ?? []).some((author) =>
        matchesExactSurname(author, surname.exactRegex)
      );
      return inTitle || inAuthor;
    })
    .sort((a, b) => {
      const scoreA = (a.cover_i ? 1000 : 0) + (a.edition_count ?? 0);
      const scoreB = (b.cover_i ? 1000 : 0) + (b.edition_count ?? 0);
      return scoreB - scoreA;
    });

  const diversified = applyAuthorDiversity(
    sorted,
    (book) => book.author_name?.[0] || "desconocido",
    2,
    5
  );

  return diversified.map((book) => ({
    key: book.key,
    title: book.title || "Sin título",
    author: (book.author_name ?? ["Autor desconocido"]).slice(0, 2).join(", "),
    year: book.first_publish_year ?? "s/f",
    editions: book.edition_count ?? 1,
    coverUrl: book.cover_i
      ? `https://covers.openlibrary.org/b/id/${book.cover_i}-M.jpg`
      : null,
    origin: "openlibrary" as const,
  }));
}
