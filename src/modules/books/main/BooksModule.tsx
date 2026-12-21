import { Badge, BentoCard } from "@/components";
import { BookOpen } from "@/components/icons";
import { BooksList } from "@/modules/books/components/BooksList";
import type { BookItem } from "@/types/dossier";

export interface BooksModuleProps {
  books: BookItem[];
  fullWidth?: boolean;
}

export function BooksModule({ books, fullWidth = false }: BooksModuleProps) {
  if (books.length === 0) {
    return null;
  }

  return (
    <BentoCard
      fullWidth={fullWidth}
      title="Libros"
      badge={
        <Badge variant="neutral">
          <BookOpen className="h-3.5 w-3.5" />
          <span>{books.length} títulos</span>
        </Badge>
      }
    >
      <BooksList books={books} fullWidth={fullWidth} />
    </BentoCard>
  );
}
