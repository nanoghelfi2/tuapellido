"use client";

import { useCallback, useMemo, useState } from "react";
import { buildWhatsAppSummary } from "@/modules/share/application/whatsappSummary";
import type { DossierHighlights } from "@/types/dossier";
import type { StorySlideDescriptor, StorySlideId } from "@/types/story";

export interface UseShareActionsInput {
  displayName: string;
  slug: string;
  highlights: DossierHighlights;
  storySlides?: StorySlideDescriptor[];
  siteUrl?: string;
}

const DEFAULT_STORY_SLIDES: StorySlideDescriptor[] = [
  {
    id: "cover",
    order: 1,
    title: "Resumen",
    subtitle: "Portada y cifras clave",
    badge: "Expediente Global",
  },
];

function triggerBlobDownload(blob: Blob, fileName: string) {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}

function buildSlideFileName(
  slug: string,
  slide: StorySlideDescriptor
): string {
  const order = String(slide.order).padStart(2, "0");
  return `tuapellido-${slug}-${order}-${slide.id}.png`;
}

export function useShareActions({
  displayName,
  slug,
  highlights,
  storySlides,
  siteUrl = "https://tuapellido.fun",
}: UseShareActionsInput) {
  const [copied, setCopied] = useState(false);
  const [isSharingPack, setIsSharingPack] = useState(false);
  const [isDownloadingAll, setIsDownloadingAll] = useState(false);
  const [downloadingSlideId, setDownloadingSlideId] =
    useState<StorySlideId | null>(null);
  const [storyError, setStoryError] = useState<string | null>(null);
  const [storyNotice, setStoryNotice] = useState<string | null>(null);

  const cleanSiteUrl = siteUrl.replace(/\/+$/, "");
  const encodedSlug = encodeURIComponent(slug);
  const dossierUrl = `${cleanSiteUrl}/${encodedSlug}`;

  const activeSlides = useMemo(
    () =>
      storySlides && storySlides.length > 0
        ? storySlides
        : DEFAULT_STORY_SLIDES,
    [storySlides]
  );

  const getSlideImageUrl = useCallback(
    (slideId: StorySlideId) =>
      `/api/card/${encodedSlug}?format=story&slide=${encodeURIComponent(slideId)}`,
    [encodedSlug]
  );

  const whatsappUrl = useMemo(() => {
    const text = buildWhatsAppSummary({
      displayName,
      slug,
      highlights,
      siteUrl: cleanSiteUrl,
    });
    return `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
  }, [cleanSiteUrl, displayName, highlights, slug]);

  const handleCopyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(dossierUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }, [dossierUrl]);

  const fetchSlideBlob = useCallback(
    async (slideId: StorySlideId): Promise<Blob> => {
      const response = await fetch(getSlideImageUrl(slideId));
      if (!response.ok) {
        throw new Error(`No se pudo generar la placa (${slideId}).`);
      }
      return response.blob();
    },
    [getSlideImageUrl]
  );

  const handleDownloadSlide = useCallback(
    async (slide: StorySlideDescriptor) => {
      setDownloadingSlideId(slide.id);
      setStoryError(null);
      setStoryNotice(null);

      try {
        const blob = await fetchSlideBlob(slide.id);
        triggerBlobDownload(blob, buildSlideFileName(slug, slide));
        setStoryNotice(`Placa ${slide.order} descargada.`);
      } catch {
        setStoryError("No pudimos descargar esa placa en este momento.");
      } finally {
        setDownloadingSlideId(null);
      }
    },
    [fetchSlideBlob, slug]
  );

  const handleDownloadAllStories = useCallback(async () => {
    setIsDownloadingAll(true);
    setStoryError(null);
    setStoryNotice(null);

    try {
      const blobs = await Promise.all(
        activeSlides.map((slide) => fetchSlideBlob(slide.id))
      );

      for (let i = 0; i < activeSlides.length; i += 1) {
        triggerBlobDownload(blobs[i], buildSlideFileName(slug, activeSlides[i]));
        if (i < activeSlides.length - 1) {
          await new Promise((resolve) => window.setTimeout(resolve, 220));
        }
      }

      setStoryNotice(
        activeSlides.length === 1
          ? "Placa descargada lista para Stories."
          : `Se descargaron las ${activeSlides.length} placas en orden.`
      );
    } catch {
      setStoryError("No pudimos descargar el pack completo en este momento.");
    } finally {
      setIsDownloadingAll(false);
    }
  }, [activeSlides, fetchSlideBlob, slug]);

  const handleShareStoryPack = useCallback(async () => {
    setIsSharingPack(true);
    setStoryError(null);
    setStoryNotice(null);

    try {
      const blobs = await Promise.all(
        activeSlides.map((slide) => fetchSlideBlob(slide.id))
      );
      const files = blobs.map(
        (blob, index) =>
          new File([blob], buildSlideFileName(slug, activeSlides[index]), {
            type: "image/png",
          })
      );

      if (
        typeof navigator !== "undefined" &&
        typeof navigator.share === "function" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files })
      ) {
        await navigator.share({
          title: `Expediente ${displayName} — tuapellido.fun`,
          text: `Mirá el expediente de ${displayName} en tuapellido.fun`,
          files,
        });
        return;
      }

      // Fallback si el navegador no soporta Web Share multi-archivo
      for (let i = 0; i < activeSlides.length; i += 1) {
        triggerBlobDownload(blobs[i], buildSlideFileName(slug, activeSlides[i]));
        if (i < activeSlides.length - 1) {
          await new Promise((resolve) => window.setTimeout(resolve, 220));
        }
      }
      setStoryNotice(
        "Tu navegador no soporta compartir archivos directo: descargamos las placas en orden."
      );
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }
      setStoryError("No pudimos preparar las placas de Story en este momento.");
    } finally {
      setIsSharingPack(false);
    }
  }, [activeSlides, displayName, fetchSlideBlob, slug]);

  return {
    dossierUrl,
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
  };
}
