"use client";

import { useEffect, useRef } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Link2,
  Share,
  X,
} from "@/components/icons";
import type { StorySlideDescriptor, StorySlideId } from "@/types/story";

export interface StoryPackModalProps {
  open: boolean;
  onClose: () => void;
  displayName: string;
  slides: StorySlideDescriptor[];
  getSlideImageUrl: (slideId: StorySlideId) => string;
  copied: boolean;
  isSharingPack: boolean;
  isDownloadingAll: boolean;
  downloadingSlideId: StorySlideId | null;
  storyError: string | null;
  storyNotice: string | null;
  onSharePack: () => void;
  onDownloadAll: () => void;
  onDownloadSlide: (slide: StorySlideDescriptor) => void;
  onCopyLink: () => void;
}

export function StoryPackModal({
  open,
  onClose,
  displayName,
  slides,
  getSlideImageUrl,
  copied,
  isSharingPack,
  isDownloadingAll,
  downloadingSlideId,
  storyError,
  storyNotice,
  onSharePack,
  onDownloadAll,
  onDownloadSlide,
  onCopyLink,
}: StoryPackModalProps) {
  const carouselRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const scrollCarousel = (direction: "prev" | "next") => {
    const container = carouselRef.current;
    if (!container) return;
    const offset = direction === "next" ? 260 : -260;
    container.scrollBy({ left: offset, behavior: "smooth" });
  };

  const isBusy = isSharingPack || isDownloadingAll;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="story-pack-title"
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-border-subtle bg-surface shadow-2xl shadow-black/80 sm:rounded-3xl"
      >
        {/* Cabecera */}
        <div className="flex items-start justify-between gap-4 border-b border-border-subtle px-5 py-4 sm:px-6">
          <div>
            <p className="text-xs font-semibold tracking-wider text-accent-indigo-bright uppercase">
              Pack para Stories · {slides.length}{" "}
              {slides.length === 1 ? "placa" : "placas"} 9:16
            </p>
            <h2
              id="story-pack-title"
              className="mt-0.5 text-lg font-extrabold text-text-primary sm:text-xl"
            >
              Expediente {displayName}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar pack de Stories"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border-subtle bg-surface-elevated text-text-secondary transition hover:border-border-strong hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-indigo-bright"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Carrusel de vista previa */}
        <div className="relative flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {slides.length > 1 ? (
            <div className="mb-3 hidden items-center justify-end gap-1.5 sm:flex">
              <button
                type="button"
                onClick={() => scrollCarousel("prev")}
                aria-label="Placa anterior"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-border-subtle bg-surface-elevated text-text-secondary transition hover:border-border-strong hover:text-text-primary"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollCarousel("next")}
                aria-label="Placa siguiente"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-border-subtle bg-surface-elevated text-text-secondary transition hover:border-border-strong hover:text-text-primary"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          ) : null}

          <div
            ref={carouselRef}
            className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2"
          >
            {slides.map((slide) => {
              const isDownloadingThis = downloadingSlideId === slide.id;
              return (
                <article
                  key={slide.id}
                  className="flex w-[210px] shrink-0 snap-start flex-col gap-2.5 sm:w-[230px]"
                >
                  <div className="relative aspect-[9/16] w-full overflow-hidden rounded-2xl border border-border-subtle bg-canvas">
                    <img
                      src={getSlideImageUrl(slide.id)}
                      alt={`Placa ${slide.order} de ${displayName}: ${slide.title}`}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute top-2.5 left-2.5 rounded-full border border-white/15 bg-black/70 px-2.5 py-0.5 text-[11px] font-bold text-white backdrop-blur-sm">
                      {slide.order}/{slides.length}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 px-0.5">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-text-primary">
                        {slide.title}
                      </p>
                      <p className="truncate text-[11px] text-text-muted">
                        {slide.subtitle}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onDownloadSlide(slide)}
                      disabled={isDownloadingThis}
                      aria-label={`Descargar placa ${slide.order}: ${slide.title}`}
                      className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border-subtle bg-surface-elevated text-text-secondary transition hover:border-border-strong hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {storyError ? (
            <p
              role="alert"
              className="mt-4 rounded-xl border border-accent-coral/40 bg-accent-coral/10 px-3.5 py-2 text-xs text-accent-coral"
            >
              {storyError}
            </p>
          ) : null}

          {storyNotice ? (
            <p
              role="status"
              className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-300"
            >
              {storyNotice}
            </p>
          ) : null}
        </div>

        {/* Acciones del pack */}
        <div className="flex flex-col gap-2.5 border-t border-border-subtle bg-surface px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <button
            type="button"
            onClick={onSharePack}
            disabled={isBusy}
            className="bg-story-gradient inline-flex cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-black/40 transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-indigo-bright disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Share className="h-4 w-4 shrink-0" />
            <span>
              {isSharingPack
                ? "Preparando pack..."
                : slides.length > 1
                  ? `Compartir pack (${slides.length})`
                  : "Compartir Story"}
            </span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onDownloadAll}
              disabled={isBusy}
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full border border-border-subtle bg-surface-elevated px-4 py-2.5 text-sm font-semibold text-text-primary transition hover:border-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-indigo-bright disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none"
            >
              <Download className="h-4 w-4 shrink-0" />
              <span>
                {isDownloadingAll
                  ? "Descargando..."
                  : slides.length > 1
                    ? "Descargar todas"
                    : "Descargar PNG"}
              </span>
            </button>

            <button
              type="button"
              onClick={onCopyLink}
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full border border-border-subtle bg-surface-elevated px-4 py-2.5 text-sm font-semibold text-text-primary transition hover:border-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-indigo-bright sm:flex-none"
            >
              {copied ? (
                <Check className="h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <Link2 className="h-4 w-4 shrink-0" />
              )}
              <span>{copied ? "Enlace copiado" : "Copiar enlace"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
