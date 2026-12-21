"use client";

import { useState } from "react";
import { Badge, BentoCard, ExternalLink, MetricChip, SubCard } from "@/components";
import { Orbit } from "@/components/icons";
import { AsteroidOrbitSvg } from "@/modules/asteroid/components/AsteroidOrbitSvg";
import type { DossierPayload, NasaAsteroid, SlotStatus } from "@/types/dossier";

function describeEccentricity(e: number): string {
  if (e < 0.08) return "Casi circular";
  if (e < 0.25) return "Ligeramente ovalada";
  if (e < 0.55) return "Bastante estirada";
  return "Elipse extrema";
}

function formatSizeFact(diameterKm: number): string {
  const fields = Math.max(1, Math.round(diameterKm * 10));
  return `Mide aprox. ${diameterKm.toFixed(1).replace(".", ",")} km de ancho: equivale a unas ${fields} canchas de fútbol en fila flotando en el espacio.`;
}

export interface AsteroidModuleProps {
  nasa: DossierPayload["nasa"];
  slot?: SlotStatus<NasaAsteroid>;
}

export function AsteroidModule({ nasa, slot }: AsteroidModuleProps) {
  const featured = nasa.featured;
  const [cache, setCache] = useState<Record<string, NasaAsteroid>>(() =>
    featured ? { [featured.pdes]: featured } : {}
  );
  const [activePdes, setActivePdes] = useState<string>(featured?.pdes ?? "");
  const [loadingPdes, setLoadingPdes] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!featured) {
    return null;
  }

  const asteroid = cache[activePdes] ?? featured;
  const allCandidates = [
    { name: featured.name, pdes: featured.pdes },
    ...nasa.others,
  ];

  async function handleSelectAsteroid(pdes: string) {
    if (pdes === activePdes || loadingPdes === pdes) return;
    setErrorMessage(null);

    if (cache[pdes]) {
      setActivePdes(pdes);
      return;
    }

    setLoadingPdes(pdes);
    try {
      const res = await fetch(`/api/asteroid/${encodeURIComponent(pdes)}`);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as NasaAsteroid;
      setCache((prev) => ({ ...prev, [pdes]: data }));
      setActivePdes(pdes);
    } catch {
      setErrorMessage(
        "No pudimos cargar los datos orbitales de ese asteroide. Probá de nuevo."
      );
    } finally {
      setLoadingPdes(null);
    }
  }

  return (
    <BentoCard
      variant="space"
      fullWidth
      title="Espacio y Asteroides"
      badge={
        <Badge variant="role" tone="cyan" className="gap-1.5">
          <Orbit className="h-3.5 w-3.5" />
          <span>NASA JPL SBDB</span>
        </Badge>
      }
      headerRight={
        <ExternalLink href={asteroid.jplUrl}>Ver ficha JPL</ExternalLink>
      }
    >
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <AsteroidOrbitSvg asteroid={asteroid} />
        </div>

        <div className="flex flex-col gap-4 lg:col-span-6">
          <div>
            <h3 className="text-2xl font-extrabold tracking-tight text-text-primary">
              {asteroid.name}
            </h3>
            <p className="mt-1 text-sm text-text-secondary">
              Órbita real calculada con los parámetros de la base de cuerpos
              menores de la NASA.
            </p>
            {slot?.status === "fallback" && slot.note ? (
              <p className="mt-2 rounded-lg border border-border-subtle bg-surface-elevated/60 px-3 py-1.5 text-xs text-text-secondary">
                {slot.note}
              </p>
            ) : null}
          </div>

          {asteroid.diameterKm !== null ? (
            <SubCard className="border-cyan/25 bg-surface-elevated/70">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-cyan">
                Escala estimada
              </p>
              <p className="mt-1 text-sm leading-relaxed text-text-secondary">
                {formatSizeFact(asteroid.diameterKm)}
              </p>
            </SubCard>
          ) : null}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2">
            <MetricChip
              label="Semieje mayor (a)"
              value={`${asteroid.semiMajorAxisAu.toFixed(2)} UA`}
            />
            <MetricChip
              label={`Excentricidad · ${describeEccentricity(asteroid.eccentricity)}`}
              value={asteroid.eccentricity.toFixed(3)}
            />
            <MetricChip
              label="Vuelta al Sol"
              value={`${asteroid.periodYears.toFixed(2)} años`}
            />
            <MetricChip
              label="Diámetro"
              value={
                asteroid.diameterKm !== null
                  ? `${asteroid.diameterKm.toFixed(1)} km`
                  : "Sin medir"
              }
            />
          </div>

          {nasa.others.length > 0 ? (
            <div className="pt-1">
              <p className="meta-text mb-2">
                Otros asteroides encontrados ({nasa.total} en total):
              </p>
              <div className="flex flex-wrap gap-2">
                {allCandidates.map((item) => {
                  const isActive = item.pdes === asteroid.pdes;
                  const isLoading = loadingPdes === item.pdes;
                  return (
                    <button
                      key={item.pdes}
                      type="button"
                      onClick={() => handleSelectAsteroid(item.pdes)}
                      aria-pressed={isActive}
                      disabled={isLoading}
                      className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition ${
                        isActive
                          ? "border-accent-cyan/70 bg-accent-cyan/15 text-text-primary"
                          : "border-border-subtle bg-surface-elevated text-text-secondary hover:border-accent-cyan/50 hover:text-text-primary"
                      } disabled:opacity-60`}
                    >
                      {isLoading ? "Cargando..." : item.name}
                    </button>
                  );
                })}
              </div>
              {errorMessage ? (
                <p role="alert" className="mt-2 text-xs text-accent-coral">
                  {errorMessage}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </BentoCard>
  );
}
