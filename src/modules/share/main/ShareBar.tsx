"use client";

import { useEffect, useState } from "react";
import {
  Check,
  Link2,
  Share,
  Share2,
  WhatsAppIcon,
  X,
} from "@/components/icons";
import { useShareActions } from "@/modules/share/application/useShareActions";
import { StoryPackModal } from "@/modules/share/components/StoryPackModal";
import type { DossierHighlights } from "@/types/dossier";
import type { StorySlideDescriptor } from "@/types/story";

export interface ShareBarProps {
  displayName: string;
  slug: string;
  highlights: DossierHighlights;
  storySlides?: StorySlideDescriptor[];
  siteUrl?: string;
}

export function ShareBar({
  displayName,
  slug,
  highlights,
  storySlides,
  siteUrl,
}: ShareBarProps) {
  const {
    activeSlides,
    getSlideImageUrl,
    whatsappUrl,
    copied,
    isSharingPack,
    isDownloadingAll,
    downloadingSlideId,
    storyError,
    storyNotice,
    handleCopyLink,
    handleShareStoryPack,
    handleDownloadAllStories,
    handleDownloadSlide,
  } = useShareActions({ displayName, slug, highlights, storySlides, siteUrl });

  const [isAtBottom, setIsAtBottom] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isStoryModalOpen, setIsStoryModalOpen] = useState(false);

  useEffect(() => {
    const checkBottom = () => {
      const remaining =
        document.documentElement.scrollHeight -
        (window.scrollY + window.innerHeight);
      setIsAtBottom(remaining <= 120);
    };

    checkBottom();
    window.addEventListener("scroll", checkBottom, { passive: true });
    window.addEventListener("resize", checkBottom, { passive: true });
    return () => {
      window.removeEventListener("scroll", checkBottom);
      window.removeEventListener("resize", checkBottom);
    };
  }, []);

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMobileMenuOpen]);

  const desktopButtonSize = isAtBottom
    ? "px-5 py-2.5 text-sm gap-2"
    : "px-3.5 py-1.5 text-xs gap-1.5";
  const desktopIconSize = isAtBottom ? "h-4 w-4" : "h-3.5 w-3.5";

  const storyButtonLabel =
    activeSlides.length > 1
      ? `Stories (${activeSlides.length})`
      : "Crear Story";

  const openStoryModal = () => {
    setIsMobileMenuOpen(false);
    setIsStoryModalOpen(true);
  };

  return (
    <>
      {isMobileMenuOpen ? (
        <div
          aria-hidden="true"
          onClick={() => setIsMobileMenuOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 backdrop-blur-[1px] sm:hidden"
        />
      ) : null}

      <div
        aria-label="Compartir expediente"
        className={`pointer-events-none fixed inset-x-0 bottom-0 z-40 transition-all duration-300 ease-out sm:bg-gradient-to-t sm:from-canvas sm:via-canvas/80 sm:to-transparent ${
          isAtBottom
            ? "px-4 pb-5 sm:pt-6 sm:pb-20"
            : "px-4 pb-4 sm:pt-3 sm:pb-3"
        }`}
      >
        <div className="mx-auto flex max-w-6xl flex-col items-end gap-2 sm:items-center">
          {storyError && !isStoryModalOpen ? (
            <p
              role="alert"
              className="pointer-events-auto rounded-full border border-accent-coral/40 bg-surface/95 px-3.5 py-1 text-xs text-accent-coral shadow-lg backdrop-blur-md"
            >
              {storyError}
            </p>
          ) : null}

          {/* Barra fija en desktop: compacta durante scroll y expandida al llegar al final */}
          <div className="pointer-events-auto hidden flex-wrap items-center justify-center gap-2.5 sm:flex sm:gap-3">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center justify-center rounded-full bg-accent-whatsapp font-semibold text-white shadow-lg shadow-black/40 transition-all duration-300 ease-out hover:bg-accent-whatsapp-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-whatsapp focus-visible:ring-offset-2 focus-visible:ring-offset-canvas ${desktopButtonSize}`}
            >
              <WhatsAppIcon
                className={`shrink-0 transition-all duration-300 ${desktopIconSize}`}
              />
              <span>Compartir en WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={openStoryModal}
              className={`bg-story-gradient inline-flex cursor-pointer items-center justify-center rounded-full font-semibold text-white shadow-lg shadow-black/40 transition-all duration-300 ease-out hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-indigo-bright focus-visible:ring-offset-2 focus-visible:ring-offset-canvas ${desktopButtonSize}`}
            >
              <Share
                className={`shrink-0 transition-all duration-300 ${desktopIconSize}`}
              />
              <span>{storyButtonLabel}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyLink}
              className={`inline-flex cursor-pointer items-center justify-center rounded-full border border-border-subtle bg-surface/95 font-semibold text-text-primary shadow-lg shadow-black/40 backdrop-blur-md transition-all duration-300 ease-out hover:border-border-strong hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-indigo-bright focus-visible:ring-offset-2 focus-visible:ring-offset-canvas ${desktopButtonSize}`}
            >
              {copied ? (
                <Check
                  className={`shrink-0 text-emerald-400 transition-all duration-300 ${desktopIconSize}`}
                />
              ) : (
                <Link2
                  className={`shrink-0 transition-all duration-300 ${desktopIconSize}`}
                />
              )}
              <span>{copied ? "Link copiado" : "Copiar link"}</span>
            </button>
          </div>

          {/* Botón flotante + menú desplegable en mobile */}
          <div className="pointer-events-auto relative flex flex-col items-end gap-2.5 sm:hidden">
            {isMobileMenuOpen ? (
              <div
                role="menu"
                aria-label="Opciones para compartir"
                className="flex w-60 flex-col gap-2 rounded-2xl border border-border-subtle bg-surface/95 p-2.5 shadow-2xl shadow-black/70 backdrop-blur-md"
              >
                <a
                  role="menuitem"
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-accent-whatsapp px-4 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-accent-whatsapp-hover"
                >
                  <WhatsAppIcon className="h-4 w-4 shrink-0" />
                  <span>Compartir en WhatsApp</span>
                </a>

                <button
                  role="menuitem"
                  type="button"
                  onClick={openStoryModal}
                  className="bg-story-gradient inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-white shadow-md transition hover:brightness-110"
                >
                  <Share className="h-4 w-4 shrink-0" />
                  <span>{storyButtonLabel}</span>
                </button>

                <button
                  role="menuitem"
                  type="button"
                  onClick={() => {
                    void handleCopyLink();
                  }}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-border-subtle bg-surface-elevated px-4 py-2.5 text-sm font-semibold text-text-primary transition hover:border-border-strong"
                >
                  {copied ? (
                    <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                  ) : (
                    <Link2 className="h-4 w-4 shrink-0" />
                  )}
                  <span>{copied ? "Link copiado" : "Copiar link"}</span>
                </button>
              </div>
            ) : null}

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              aria-expanded={isMobileMenuOpen}
              aria-haspopup="menu"
              aria-label={
                isMobileMenuOpen
                  ? "Cerrar menú de compartir"
                  : "Compartir expediente"
              }
              className="bg-story-gradient inline-flex h-13 w-13 cursor-pointer items-center justify-center rounded-full text-white shadow-xl shadow-accent-indigo/35 ring-2 ring-white/15 transition hover:brightness-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-indigo-bright focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
            >
              {isMobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Share2 className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>
      </div>

      <StoryPackModal
        open={isStoryModalOpen}
        onClose={() => setIsStoryModalOpen(false)}
        displayName={displayName}
        slides={activeSlides}
        getSlideImageUrl={getSlideImageUrl}
        copied={copied}
        isSharingPack={isSharingPack}
        isDownloadingAll={isDownloadingAll}
        downloadingSlideId={downloadingSlideId}
        storyError={storyError}
        storyNotice={storyNotice}
        onSharePack={() => {
          void handleShareStoryPack();
        }}
        onDownloadAll={() => {
          void handleDownloadAllStories();
        }}
        onDownloadSlide={(slide) => {
          void handleDownloadSlide(slide);
        }}
        onCopyLink={() => {
          void handleCopyLink();
        }}
      />
    </>
  );
}
