"use client";

import { useEffect, useState } from "react";
import { Badge, BentoCard, ExternalLink, SourceTag, SubCard } from "@/components";
import { Palette, X } from "@/components/icons";
import { SOURCE_LABELS } from "@/lib/rules/config";
import type { ArtWork } from "@/types/dossier";

export interface ArtModuleProps {
  artworks: ArtWork[];
  fullWidth?: boolean;
}

export function ArtModule({ artworks, fullWidth = false }: ArtModuleProps) {
  const [selected, setSelected] = useState<ArtWork | null>(null);
  const [failedImages, setFailedImages] = useState<Record<number, true>>({});

  const markImageFailed = (id: number) => {
    setFailedImages((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  };

  const hasValidImage = (work: ArtWork) =>
    Boolean(work.imageUrl) && !failedImages[work.id];

  useEffect(() => {
    if (!selected) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelected(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selected]);

  if (artworks.length === 0) {
    return null;
  }

  return (
    <>
      <BentoCard
        fullWidth={fullWidth}
        title="Museo y Arte"
        badge={
          <Badge variant="neutral">
            <Palette className="h-3.5 w-3.5" />
            <span>
              {artworks.length} {artworks.length === 1 ? "obra" : "obras"}
            </span>
          </Badge>
        }
      >
        {artworks.length === 1 ? (
          <SubCard className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => setSelected(artworks[0])}
              aria-label={`Ampliar ${artworks[0].title}`}
              className="group flex w-full flex-col gap-3.5 text-left sm:flex-row sm:items-center sm:gap-4"
            >
              <div className="flex aspect-[4/3] w-full shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border-subtle bg-[#23262F] p-2 sm:w-44">
                {hasValidImage(artworks[0]) ? (
                  <img
                    src={artworks[0].imageUrl!}
                    alt={artworks[0].title}
                    loading="lazy"
                    decoding="async"
                    onError={() => markImageFailed(artworks[0].id)}
                    className="max-h-full max-w-full rounded object-contain transition duration-300 group-hover:scale-105"
                  />
                ) : (
                  <span className="text-center text-xs text-text-muted">
                    Sin vista previa
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-bold leading-snug text-text-primary sm:text-[15px]">
                  {artworks[0].title}
                </p>
                <p className="meta-text mt-1 truncate">
                  {artworks[0].artist} · {artworks[0].date}
                </p>
                <p className="mt-1 truncate text-xs text-text-muted">
                  {artworks[0].type}
                </p>
              </div>
            </button>

            <div className="flex items-center justify-between gap-2 border-t border-border-subtle/50 pt-2.5">
              <SourceTag label={SOURCE_LABELS[artworks[0].origin]} />
              <ExternalLink
                href={artworks[0].url}
                className="shrink-0 whitespace-nowrap text-xs"
              >
                Museo
              </ExternalLink>
            </div>
          </SubCard>
        ) : (
          <div className="-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 md:grid-cols-1 lg:grid-cols-2">
            {artworks.map((work) => (
              <SubCard
                key={work.id}
                className="flex w-[220px] shrink-0 snap-start flex-col justify-between gap-2.5 sm:w-auto"
              >
                <button
                  type="button"
                  onClick={() => setSelected(work)}
                  aria-label={`Ampliar ${work.title}`}
                  className="group block w-full text-left"
                >
                  <div className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-lg border border-border-subtle bg-[#23262F] p-2">
                    {hasValidImage(work) ? (
                      <img
                        src={work.imageUrl!}
                        alt={work.title}
                        loading="lazy"
                        decoding="async"
                        onError={() => markImageFailed(work.id)}
                        className="max-h-full max-w-full rounded object-contain transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <span className="text-center text-xs text-text-muted">
                        Sin vista previa
                      </span>
                    )}
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm font-bold text-text-primary">
                    {work.title}
                  </p>
                  <p className="meta-text mt-0.5 truncate">
                    {work.artist} · {work.date}
                  </p>
                </button>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="flex min-w-0 flex-col gap-1">
                    <span className="truncate text-[11px] text-text-muted">
                      {work.type}
                    </span>
                    <SourceTag label={SOURCE_LABELS[work.origin]} />
                  </div>
                  <ExternalLink
                    href={work.url}
                    className="shrink-0 whitespace-nowrap text-xs"
                  >
                    Museo
                  </ExternalLink>
                </div>
              </SubCard>
            ))}
          </div>
        )}
      </BentoCard>

      {selected ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selected.title}
          onClick={() => setSelected(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-border-subtle bg-surface p-5 sm:p-6"
          >
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Cerrar vista ampliada"
              className="absolute top-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle bg-surface-elevated text-text-primary transition hover:border-indigo-bright/60"
            >
              <X className="h-4 w-4" />
            </button>

            {hasValidImage(selected) ? (
              <div className="mb-4 flex max-h-[60vh] items-center justify-center overflow-hidden rounded-2xl border border-border-subtle bg-[#23262F] p-3">
                <img
                  src={selected.imageUrl!}
                  alt={selected.title}
                  loading="lazy"
                  decoding="async"
                  onError={() => markImageFailed(selected.id)}
                  className="max-h-[56vh] w-auto object-contain"
                />
              </div>
            ) : null}

            <h3 className="pr-10 text-lg font-bold text-text-primary">
              {selected.title}
            </h3>
            <p className="mt-1 text-sm text-text-secondary">
              {selected.artist} · {selected.date}
            </p>
            <div className="mt-4 flex items-center justify-between">
              <span className="meta-text">{selected.type}</span>
              <ExternalLink href={selected.url}>
                Ver en Art Institute of Chicago
              </ExternalLink>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
