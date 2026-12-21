"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { MusicTrack } from "@/types/dossier";

export function useDeezerPlayer(tracks: MusicTrack[]) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [activeTrackId, setActiveTrackId] = useState<number | null>(
    tracks[0]?.trackId ?? null
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const stopAudio = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
    setIsPlaying(false);
    setProgress(0);
  }, []);

  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, [stopAudio]);

  const toggleTrack = useCallback(
    async (track: MusicTrack) => {
      if (!track.hasPreview) {
        setError("Esta pista no tiene vista previa disponible.");
        return;
      }

      const audio = audioRef.current ?? new Audio();
      if (!audioRef.current) {
        audioRef.current = audio;
      }

      // Si es la misma pista y está sonando, pausar
      if (activeTrackId === track.trackId && isPlaying) {
        audio.pause();
        setIsPlaying(false);
        return;
      }

      // Si es la misma pista pausada con src ya cargado, reanudar
      if (activeTrackId === track.trackId && audio.src && !isLoading) {
        try {
          await audio.play();
          setIsPlaying(true);
          setError(null);
          return;
        } catch {
          // Si expiró la URL temporal, pedimos una fresca abajo
        }
      }

      // Cambiar de pista: detener la anterior para asegurar un solo audio a la vez
      audio.pause();
      setActiveTrackId(track.trackId);
      setIsPlaying(false);
      setProgress(0);
      setIsLoading(true);
      setError(null);

      try {
        const previewEndpoint =
          track.origin === "itunes" && track.itunesTrackId
            ? `/api/preview/itunes/${track.itunesTrackId}`
            : `/api/preview/${track.trackId}`;
        const res = await fetch(previewEndpoint);
        if (!res.ok) {
          throw new Error("No se pudo obtener el audio.");
        }
        const data = (await res.json()) as { previewUrl?: string };
        if (!data.previewUrl) {
          throw new Error("Vista previa no disponible.");
        }

        const nextAudio = new Audio(data.previewUrl);
        nextAudio.ontimeupdate = () => {
          if (nextAudio.duration > 0) {
            setProgress(
              Math.min(100, (nextAudio.currentTime / nextAudio.duration) * 100)
            );
          }
        };
        nextAudio.onended = () => {
          setIsPlaying(false);
          setProgress(0);
        };
        nextAudio.onerror = () => {
          setIsPlaying(false);
          setError("Error al reproducir la vista previa.");
        };

        audioRef.current = nextAudio;
        await nextAudio.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
        setError("No pudimos reproducir esta pista en este momento.");
      } finally {
        setIsLoading(false);
      }
    },
    [activeTrackId, isLoading, isPlaying]
  );

  const activeTrack =
    tracks.find((t) => t.trackId === activeTrackId) ?? tracks[0] ?? null;

  return {
    activeTrack,
    activeTrackId,
    isPlaying,
    isLoading,
    progress,
    error,
    toggleTrack,
  };
}
