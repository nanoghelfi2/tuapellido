"use client";

import { BentoCard, Button } from "@/components";
import { Check, Link2, Share2, WhatsAppIcon } from "@/components/icons";
import { useShareActions } from "@/modules/share/application/useShareActions";
import type { DossierHighlights } from "@/types/dossier";

export interface ShareBarProps {
  displayName: string;
  slug: string;
  highlights: DossierHighlights;
  siteUrl?: string;
}

export function ShareBar({
  displayName,
  slug,
  highlights,
  siteUrl,
}: ShareBarProps) {
  const {
    storyCardUrl,
    whatsappUrl,
    copied,
    isDownloadingStory,
    storyError,
    handleCopyLink,
    handleShareStory,
  } = useShareActions({ displayName, slug, highlights, siteUrl });

  return (
    <BentoCard
      fullWidth
      title="Compartí tu expediente"
      className="border-indigo-bright/25"
    >
      <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12">
        <div className="flex flex-col gap-4 md:col-span-8">
          <p className="body-text">
            Mandá el resumen de{" "}
            <strong className="text-text-primary">{displayName}</strong> al
            grupo familiar de WhatsApp o descargá la tarjeta vertical para
            Stories.
          </p>

          <div className="flex flex-wrap gap-3">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-whatsapp px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-110"
            >
              <WhatsAppIcon className="h-4 w-4" />
              <span>Enviar por WhatsApp</span>
            </a>

            <Button
              type="button"
              variant="secondary"
              onClick={handleShareStory}
              disabled={isDownloadingStory}
            >
              <Share2 className="h-4 w-4" />
              <span>
                {isDownloadingStory ? "Generando Story..." : "Crear Story 9:16"}
              </span>
            </Button>

            <Button
              type="button"
              variant="secondary"
              onClick={handleCopyLink}
            >
              {copied ? (
                <Check className="h-4 w-4 text-emerald-400" />
              ) : (
                <Link2 className="h-4 w-4" />
              )}
              <span>{copied ? "Link copiado" : "Copiar link"}</span>
            </Button>
          </div>

          {storyError ? (
            <p role="alert" className="text-xs text-coral">
              {storyError}
            </p>
          ) : null}
        </div>

        <div className="flex justify-center md:col-span-4 md:justify-end">
          <div className="w-[150px] overflow-hidden rounded-2xl border border-border-subtle bg-canvas shadow-xl">
            <img
              src={storyCardUrl}
              alt={`Vista previa Story de ${displayName}`}
              loading="lazy"
              decoding="async"
              className="aspect-[9/16] w-full object-cover"
            />
          </div>
        </div>
      </div>
    </BentoCard>
  );
}
