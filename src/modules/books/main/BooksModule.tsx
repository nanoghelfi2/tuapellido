import { Badge, BentoCard, SubCard } from "@/components";
import { BookOpen } from "@/components/icons";
import type { BookItem } from "@/types/dossier";

export interface BooksModuleProps {
  books: BookItem[];
}

export function BooksModule({ books }: BooksModuleProps) {
  if (books.length === 0) {
    return null;
  }

  return (
    <BentoCard
      title="Libros"
      badge={
        <Badge variant="neutral">
          <BookOpen className="h-3.5 w-3.5" />
          <span>{books.length} títulos</span>
        </Badge>
      }
    >
      <div className="-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0">
        {books.map((book) => (
          <SubCard
            key={book.key}
            className="flex w-[210px] shrink-0 snap-start gap-3 sm:w-auto"
          >
            {book.coverUrl ? (
              <img
                src={book.coverUrl}
                alt={`Tapa de ${book.title}`}
                loading="lazy"
                decoding="async"
                className="h-24 w-16 shrink-0 rounded-md border border-border-subtle object-cover"
              />
            ) : (
              <div className="flex h-24 w-16 shrink-0 flex-col justify-between rounded-md border border-border-subtle bg-canvas p-2">
                <span className="line-clamp-3 text-[10px] font-bold leading-tight text-indigo-bright">
                  {book.title}
                </span>
                <span className="text-[9px] text-text-muted">{book.year}</span>
              </div>
            )}

            <div className="flex min-w-0 flex-1 flex-col justify-between">
              <div>
                <h3 className="line-clamp-2 text-sm font-bold leading-snug text-text-primary">
                  {book.title}
                </h3>
                <p className="meta-text mt-1 truncate">{book.author}</p>
              </div>
              <p className="meta-text mt-2 text-tabular">
                {book.year} · {book.editions}{" "}
                {book.editions === 1 ? "edición" : "ediciones"}
              </p>
            </div>
          </SubCard>
        ))}
      </div>
    </BentoCard>
  );
}
