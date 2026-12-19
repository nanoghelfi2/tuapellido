import { Badge, BentoCard, ExternalLink, MetricChip, SubCard } from "@/components";
import { Orbit } from "@/components/icons";
import { AsteroidOrbitSvg } from "@/modules/asteroid/components/AsteroidOrbitSvg";
import type { DossierPayload } from "@/types/dossier";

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
}

export function AsteroidModule({ nasa }: AsteroidModuleProps) {
  if (!nasa.featured) {
    return null;
  }

  const asteroid = nasa.featured;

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
                {nasa.others.map((other) => (
                  <Badge key={other.pdes} variant="neutral">
                    {other.name}
                  </Badge>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </BentoCard>
  );
}
