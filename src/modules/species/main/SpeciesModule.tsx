import { Badge, BentoCard, ExternalLink, SourceTag, SubCard } from "@/components";
import { Leaf } from "@/components/icons";
import { SOURCE_LABELS } from "@/lib/rules/config";
import type { GbifSpecies } from "@/types/dossier";

export interface SpeciesModuleProps {
  species: GbifSpecies[];
  fullWidth?: boolean;
}

export function SpeciesModule({
  species,
  fullWidth = false,
}: SpeciesModuleProps) {
  if (species.length === 0) {
    return null;
  }

  return (
    <BentoCard
      fullWidth={fullWidth}
      title="Biología y Especies"
      className="border-emerald-900/50 bg-[#0D1614]"
      badge={
        <Badge variant="neutral">
          <Leaf className="h-3.5 w-3.5 text-emerald-400" />
          <span>
            {species.length} {species.length === 1 ? "especie" : "especies"}
          </span>
        </Badge>
      }
      headerRight={<SourceTag label={SOURCE_LABELS.gbif} />}
    >
      <ul className="flex flex-col gap-2">
        {species.map((item) => {
          const metaParts = [
            item.kingdomLabel,
            item.taxonomy,
            item.matchedVariant ? `variante: ${item.matchedVariant}` : "",
          ].filter(Boolean);

          return (
            <li key={item.key}>
              <SubCard
                padding="sm"
                className="flex items-start justify-between gap-3 sm:px-3.5 sm:py-2.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold italic text-text-primary">
                    {item.scientificName}
                    {item.commonNameEs ? (
                      <span className="font-normal not-italic text-text-secondary">
                        {" "}
                        · {item.commonNameEs}
                      </span>
                    ) : null}
                  </p>
                  {metaParts.length > 0 ? (
                    <p
                      title={metaParts.join(" · ")}
                      className="meta-text mt-1 truncate"
                    >
                      {metaParts.join(" · ")}
                    </p>
                  ) : null}
                </div>
                <ExternalLink
                  href={item.url}
                  className="shrink-0 whitespace-nowrap text-xs"
                >
                  GBIF
                </ExternalLink>
              </SubCard>
            </li>
          );
        })}
      </ul>
    </BentoCard>
  );
}
