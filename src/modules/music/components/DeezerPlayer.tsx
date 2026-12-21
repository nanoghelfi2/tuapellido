"use client";

import { SourceTag } from "@/components";
import { Pause, Play } from "@/components/icons";
import { SOURCE_LABELS } from "@/lib/rules/config";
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
            {activeTrack.artist}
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

        {!activeTrack.hasPreview && activeTrack.storeUrl ? (
          <a
            href={activeTrack.storeUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Ver ${activeTrack.title} en la tienda`}
            className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-emerald-500 px-4 text-xs font-bold text-canvas transition hover:bg-emerald-400"
          >
            Ver en tienda
          </a>
        ) : (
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
              <Play className="h-5 w-5" />
            )}
          </button>
        )}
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

          if (!track.hasPreview && track.storeUrl) {
            return (
              <li key={track.trackId} className="py-2 first:pt-0 last:pb-0">
                <a
                  href={track.storeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Ver ${track.title} en la tienda`}
                  className="flex w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left transition hover:bg-surface-elevated/70"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-text-primary">
                      {track.title}
                    </span>
                    <span className="block truncate text-xs text-text-muted">
                      {track.artist}
                    </span>
                  </span>
                  <span className="font-mono text-[11px] text-text-muted">
                    Tienda
                  </span>
                </a>
              </li>
            );
          }

          return (
            <li
              key={track.trackId}
              className="flex items-center gap-2 py-2 first:pt-0 last:pb-0"
            >
              <button
                type="button"
                onClick={() => toggleTrack(track)}
                disabled={!track.hasPreview}
                aria-label={
                  isCurrentPlaying
                    ? `Pausar ${track.title}`
                    : `Reproducir ${track.title}`
                }
                className="flex min-w-0 flex-1 items-center gap-3 rounded-xl px-2 py-1.5 text-left transition hover:bg-surface-elevated/70 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border-subtle bg-surface-elevated text-text-primary">
                  {isCurrentPlaying ? (
                    <Pause className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Play className="h-3.5 w-3.5" />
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
              {track.storeUrl ? (
                <a
                  href={track.storeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Ver ${track.title} en la tienda`}
                  className="shrink-0 rounded-lg px-2 py-1 font-mono text-[11px] text-emerald-300 transition hover:bg-surface-elevated/70 hover:text-emerald-200"
                >
                  Tienda ↗
                </a>
              ) : null}
            </li>
          );
        })}
      </ul>

      {/* Micro-ficha sobria de la pista activa */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-t border-emerald-500/15 pt-3 text-xs text-text-muted">
        <p className="min-w-0 flex-1 truncate">
          <span className="text-text-secondary">Álbum:</span>{" "}
          {activeTrack.album}
        </p>
        <div className="flex shrink-0 items-center gap-2.5">
          <SourceTag label={SOURCE_LABELS[activeTrack.origin]} />
          {activeTrack.hasPreview && activeTrack.storeUrl ? (
            <a
              href={activeTrack.storeUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Ver ${activeTrack.title} en la tienda`}
              className="font-medium text-emerald-300 underline-offset-2 transition hover:text-emerald-200 hover:underline"
            >
              Ver en tienda ↗
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}
