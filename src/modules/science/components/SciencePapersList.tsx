"use client";

import { useState } from "react";
import { ExternalLink, SubCard } from "@/components";
import type { SciencePaper } from "@/types/dossier";

const INITIAL_VISIBLE_PAPERS = 3;

export interface SciencePapersListProps {
  papers: SciencePaper[];
}

export function SciencePapersList({ papers }: SciencePapersListProps) {
  const [expanded, setExpanded] = useState(false);

  const hasMore = papers.length > INITIAL_VISIBLE_PAPERS;
  const visiblePapers = expanded
    ? papers
    : papers.slice(0, INITIAL_VISIBLE_PAPERS);
  const hiddenCount = papers.length - INITIAL_VISIBLE_PAPERS;

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-2.5">
        {visiblePapers.map((paper) => (
          <li key={paper.doi}>
            <SubCard padding="sm" className="flex flex-col gap-2 sm:p-3.5">
              <div className="min-w-0">
                <p
                  title={paper.title}
                  className="line-clamp-3 text-sm font-semibold leading-relaxed text-text-primary break-words"
                >
                  {paper.title}
                </p>
                {paper.titleOriginal && paper.titleOriginal !== paper.title ? (
                  <p
                    title={paper.titleOriginal}
                    className="mt-1 line-clamp-1 text-[11px] italic leading-snug text-text-muted/80"
                  >
                    {paper.titleOriginal}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-xs text-text-muted">
                <span className="min-w-0 truncate">
                  <span className="text-text-secondary">{paper.author}</span>
                  {" · "}
                  <span className="text-tabular">{paper.year}</span>
                  {paper.journal ? ` · ${paper.journal}` : ""}
                </span>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="font-mono font-semibold text-indigo-bright text-tabular">
                    {paper.citations.toLocaleString("es-AR")} citas
                  </span>
                  <ExternalLink href={paper.url} className="text-xs">
                    DOI
                  </ExternalLink>
                </div>
              </div>
            </SubCard>
          </li>
        ))}
      </ul>

      {hasMore ? (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="inline-flex w-full items-center justify-center rounded-xl border border-border-subtle/80 bg-surface-elevated/50 px-3.5 py-2 text-xs font-semibold text-text-secondary transition-colors hover:border-border-strong hover:bg-surface-elevated hover:text-text-primary"
        >
          {expanded
            ? "Ver menos"
            : `Ver más (${hiddenCount} ${hiddenCount === 1 ? "paper" : "papers"})`}
        </button>
      ) : null}
    </div>
  );
}
