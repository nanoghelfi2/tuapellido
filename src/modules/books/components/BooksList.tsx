"use client";

import { useMemo, useState } from "react";
import { SourceTag, SubCard } from "@/components";
import { SOURCE_LABELS } from "@/lib/rules/config";
import type { BookItem } from "@/types/dossier";

export const INITIAL_VISIBLE_BOOKS = 3;

export interface BooksListProps {
  books: BookItem[];
  fullWidth?: boolean;
}

function sortBooksByRelevance(books: BookItem[]): BookItem[] {
  return books
    .map((book, index) => ({ book, index }))
    .sort((a, b) => {
      const aHasCover = a.book.coverUrl ? 1 : 0;
      const bHasCover = b.book.coverUrl ? 1 : 0;
      if (bHasCover !== aHasCover) return bHasCover - aHasCover;

      const aEditions = a.book.editions || 0;
      const bEditions = b.book.editions || 0;
      if (bEditions !== aEditions) return bEditions - aEditions;

      return a.index - b.index;
    })
    .map(({ book }) => book);
}

export function BooksList({ books, fullWidth = false }: BooksListProps) {
  const [expanded, setExpanded] = useState(false);

  const orderedBooks = useMemo(() => sortBooksByRelevance(books), [books]);
  const hasMore = orderedBooks.length > INITIAL_VISIBLE_BOOKS;
  const hiddenCount = orderedBooks.length - INITIAL_VISIBLE_BOOKS;

  return (
    <div className="flex flex-col gap-3">
      <div
        className={`-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-2 sm:mx-0 sm:grid sm:overflow-visible sm:px-0 sm:pb-0 ${
          fullWidth ? "sm:grid-cols-2 sm:gap-3" : "sm:grid-cols-1 sm:gap-2.5"
        }`}
      >
        {orderedBooks.map((book, index) => {
          const isCollapsedOnDesktop =
            !expanded && index >= INITIAL_VISIBLE_BOOKS;

          return (
            <SubCard
              key={book.key}
              padding="sm"
              data-desktop-collapsed={isCollapsedOnDesktop ? "true" : undefined}
              className={`flex w-[264px] shrink-0 snap-start items-center gap-3 sm:w-auto sm:px-3.5 sm:py-2.5 ${
                isCollapsedOnDesktop ? "sm:hidden" : ""
              }`}
            >
            {book.coverUrl ? (
              <img
                src={book.coverUrl}
                alt={`Tapa de ${book.title}`}
                loading="lazy"
                decoding="async"
                className="h-[72px] w-[50px] shrink-0 rounded-md border border-border-subtle object-cover"
              />
            ) : (
              <div className="flex h-[72px] w-[50px] shrink-0 flex-col justify-between rounded-md border border-border-subtle bg-canvas p-1.5">
                <span className="line-clamp-3 text-[9px] font-bold leading-tight text-indigo-bright break-words">
                  {book.title}
                </span>
                <span className="font-mono text-[9px] text-text-muted text-tabular">
                  {book.year}
                </span>
              </div>
            )}

            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <h3
                title={book.title}
                className="line-clamp-2 text-[13px] font-bold leading-snug text-text-primary break-words sm:text-sm"
              >
                {book.title}
              </h3>

              <p
                title={book.author}
                className="truncate text-xs text-text-secondary"
              >
                {book.author}
              </p>

              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-text-muted">
                <span className="text-tabular">
                  {book.year}
                  {book.origin === "openlibrary" && book.editions > 0
                    ? ` · ${book.editions} ${book.editions === 1 ? "ed." : "eds."}`
                    : ""}
                </span>
                <SourceTag label={SOURCE_LABELS[book.origin]} />
              </div>
            </div>
          </SubCard>
          );
        })}
      </div>

      {hasMore ? (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="hidden w-full items-center justify-center rounded-xl border border-border-subtle/80 bg-surface-elevated/50 px-3.5 py-2 text-xs font-semibold text-text-secondary transition-colors hover:border-border-strong hover:bg-surface-elevated hover:text-text-primary sm:inline-flex"
        >
          {expanded
            ? "Ver menos"
            : `Ver más (${hiddenCount} ${hiddenCount === 1 ? "libro" : "libros"})`}
        </button>
      ) : null}
    </div>
  );
}
