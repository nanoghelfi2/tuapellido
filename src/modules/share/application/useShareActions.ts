"use client";

import { useCallback, useMemo, useState } from "react";
import { buildWhatsAppSummary } from "@/modules/share/application/whatsappSummary";
import type { DossierHighlights } from "@/types/dossier";

export interface UseShareActionsInput {
  displayName: string;
  slug: string;
  highlights: DossierHighlights;
  siteUrl?: string;
}

export function useShareActions({
  displayName,
  slug,
  highlights,
  siteUrl = "https://tuapellido.fun",
}: UseShareActionsInput) {
  const [copied, setCopied] = useState(false);
  const [isDownloadingStory, setIsDownloadingStory] = useState(false);
  const [storyError, setStoryError] = useState<string | null>(null);

  const cleanSiteUrl = siteUrl.replace(/\/+$/, "");
  const dossierUrl = `${cleanSiteUrl}/${slug}`;
  const storyCardUrl = `/api/card/${slug}?format=story`;

  const whatsappUrl = useMemo(() => {
    const text = buildWhatsAppSummary({
      displayName,
      slug,
      highlights,
      siteUrl: cleanSiteUrl,
    });
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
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

  const handleShareStory = useCallback(async () => {
    setIsDownloadingStory(true);
    setStoryError(null);

    try {
      const response = await fetch(storyCardUrl);
      if (!response.ok) {
        throw new Error("No se pudo generar la tarjeta.");
      }

      const blob = await response.blob();
      const fileName = `tuapellido-${slug}-story.png`;
      const file = new File([blob], fileName, { type: "image/png" });

      if (
        typeof navigator !== "undefined" &&
        typeof navigator.share === "function" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title: `Expediente ${displayName} — tuapellido.fun`,
          text: `Mirá el expediente de ${displayName} en tuapellido.fun`,
          files: [file],
        });
        return;
      }

      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
    } catch {
      setStoryError("No pudimos generar la imagen Story en este momento.");
    } finally {
      setIsDownloadingStory(false);
    }
  }, [displayName, slug, storyCardUrl]);

  return {
    dossierUrl,
    storyCardUrl,
    whatsappUrl,
    copied,
    isDownloadingStory,
    storyError,
    handleCopyLink,
    handleShareStory,
  };
}
