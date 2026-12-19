"use client";

import { Pause, Play } from "@/components/icons";
import { useDeezerPlayer } from "@/modules/music/application/useDeezerPlayer";
import type { MusicTrack } from "@/types/dossier";

export interface DeezerPlayerProps {
  tracks: MusicTrack[];
}

export function DeezerPlayer({ tracks }: DeezerPlayerProps) {
  const {
    activeTrack,
    activeTrackId,
    isPlaying,
    isLoading,
    progress,
    error,
    toggleTrack,
  } = useDeezerPlayer(tracks);

  if (!activeTrack) {
    return null;
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Pista activa */}
      <div className="flex items-center gap-3.5 rounded-2xl border border-emerald-500/20 bg-canvas/55 p-3.5">
        {activeTrack.coverUrl ? (
          <img
            src={activeTrack.coverUrl}
            alt={`Portada de ${activeTrack.album}`}
            loading="lazy"
            decoding="async"
            className="h-14 w-14 shrink-0 rounded-xl object-cover"
          />
        ) : (
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-surface-elevated text-sm font-bold text-text-muted">
            ♪
          </div>
        )}

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-text-primary">
            {activeTrack.title}
          </p>
          <p className="truncate text-xs text-text-secondary">
            {activeTrack.artist} · {activeTrack.album}
          </p>

          <div
            role="progressbar"
            aria-label="Progreso de reproducción"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress)}
            className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-elevated"
          >
            <div
              className="h-full rounded-full bg-emerald-400 transition-[width] duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => toggleTrack(activeTrack)}
          disabled={!activeTrack.hasPreview || isLoading}
          aria-label={
            isPlaying
              ? `Pausar ${activeTrack.title}`
              : `Reproducir ${activeTrack.title}`
          }
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-canvas transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPlaying ? (
            <Pause className="h-5 w-5" />
          ) : (
            <Play className="h-5 w-5 translate-x-0.5" />
          )}
        </button>
      </div>

      {error ? (
        <p role="alert" className="text-xs text-coral">
          {error}
        </p>
      ) : null}

      {/* Cola de temas */}
      <ul className="divide-y divide-border-subtle/70">
        {tracks.slice(0, 5).map((track) => {
          const isCurrent = track.trackId === activeTrackId;
          const isCurrentPlaying = isCurrent && isPlaying;

          return (
            <li key={track.trackId} className="py-2 first:pt-0 last:pb-0">
              <button
                type="button"
                onClick={() => toggleTrack(track)}
                disabled={!track.hasPreview}
                aria-label={
                  isCurrentPlaying
                    ? `Pausar ${track.title}`
                    : `Reproducir ${track.title}`
                }
                className="flex w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left transition hover:bg-surface-elevated/70 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border-subtle bg-surface-elevated text-text-primary">
                  {isCurrentPlaying ? (
                    <Pause className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Play className="h-3.5 w-3.5 translate-x-0.5" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className={`block truncate text-sm font-semibold ${
                      isCurrent ? "text-emerald-300" : "text-text-primary"
                    }`}
                  >
                    {track.title}
                  </span>
                  <span className="block truncate text-xs text-text-muted">
                    {track.artist}
                  </span>
                </span>
                <span className="font-mono text-[11px] text-text-muted">
                  30s
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
